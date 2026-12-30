const ALLOWED_SPIN_REWARDS = new Set([0.2, 0.25, 0.5, 1, 2, 3]);
const SPIN_COOLDOWN_MS = 2000;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const corsHeaders = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, x-admin-key"
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders });
    }

    const jsonResponse = (data, status = 200) =>
      new Response(JSON.stringify(data), {
        status,
        headers: { ...corsHeaders, "Content-Type": "application/json" }
      });

    const isAdmin = () => !env.ADMIN_KEY || request.headers.get("x-admin-key") === env.ADMIN_KEY;
    const deny = () => jsonResponse({ ok: false, error: "Unauthorized" }, 401);
    const saveState = (state) => env.TASKFLEX_KV.put("taskflex_state", JSON.stringify(state));

    const roundMoney = (val) => {
      const n = Number(val);
      return Number.isFinite(n) ? Number(n.toFixed(2)) : 0;
    };

    const getState = async () => {
      const raw = await env.TASKFLEX_KV.get("taskflex_state");
      let state = { users: [], withdrawals: [], dailyTasks: [], settings: {}, messages: [] };
      if (raw) {
        try { state = { ...state, ...JSON.parse(raw) }; } catch (_) {}
      }
      state.users = Array.isArray(state.users) ? state.users : [];
      state.withdrawals = Array.isArray(state.withdrawals) ? state.withdrawals : [];
      state.dailyTasks = Array.isArray(state.dailyTasks) ? state.dailyTasks : [];
      state.messages = Array.isArray(state.messages) ? state.messages : [];
      state.settings = state.settings && typeof state.settings === "object" ? state.settings : {};
      if (typeof state.settings.referBonus !== "number") state.settings.referBonus = 3;
      if (typeof state.settings.withdrawCommissionPct !== "number") state.settings.withdrawCommissionPct = 5;
      return state;
    };

    const normalizeUser = (existing, incoming, { allowIncomingBalance = false } = {}) => {
      const base = existing || {};
      const u = incoming || {};
      const id = String(u.id || base.id || "");
      const name =
        u.name ||
        [u.first_name, u.last_name].filter(Boolean).join(" ") ||
        u.username ||
        base.name ||
        `User ${id}`;
      const referralsCount =
        typeof base.referralsCount === "number" ? base.referralsCount
        : Array.isArray(base.referrals) ? base.referrals.length
        : typeof u.referralsCount === "number" ? u.referralsCount
        : 0;

      const hasServerBalance = typeof base.balance === "number" && !Number.isNaN(base.balance);
      const balance = hasServerBalance
        ? roundMoney(base.balance)
        : (allowIncomingBalance ? roundMoney(u.balance ?? 0) : 0);

      const baseBalances = base.balances && typeof base.balances === "object" ? base.balances : {};
      const incomingBalances = u.balances && typeof u.balances === "object" ? u.balances : {};

      const mergedBalances = {
        ...baseBalances,
        main: balance,
        refer: roundMoney(baseBalances.refer ?? incomingBalances.refer ?? 0),
        totalIncome: roundMoney(baseBalances.totalIncome ?? incomingBalances.totalIncome ?? 0),
        totalWithdraw: roundMoney(baseBalances.totalWithdraw ?? incomingBalances.totalWithdraw ?? 0)
      };

      return {
        ...base,
        ...u,
        id,
        name,
        username: u.username ?? base.username ?? "",
        referredBy: String(base.referredBy || u.referredBy || "").trim(),
        referBonusClaimed: Boolean(base.referBonusClaimed ?? false),
        referMembers: Array.isArray(base.referMembers) ? base.referMembers : [],
        balance,
        balances: mergedBalances,
        banned: Boolean(base.banned ?? u.banned ?? false),
        bannedAds: Boolean(base.bannedAds ?? u.bannedAds ?? false),
        referralsCount,
        inbox: Array.isArray(base.inbox) ? base.inbox : (Array.isArray(u.inbox) ? u.inbox : [])
      };
    };

    const applyReferralRegister = (state, uid, referredByRaw, userMeta = {}) => {
      const refBy = String(referredByRaw || "").trim();
      if (!refBy || refBy === uid) return { credited: false };

      let userIdx = state.users.findIndex((u) => String(u.id) === uid);
      let user = userIdx >= 0
        ? normalizeUser(state.users[userIdx], userMeta)
        : normalizeUser(null, { id: uid, ...userMeta }, { allowIncomingBalance: false });

      if (user.referredBy || user.referBonusClaimed) {
        if (userIdx >= 0) state.users[userIdx] = user;
        return { credited: false };
      }

      let refIdx = state.users.findIndex((u) => String(u.id) === refBy);
      let referrer = refIdx >= 0
        ? normalizeUser(state.users[refIdx], { id: refBy })
        : normalizeUser(null, { id: refBy, name: `User ${refBy}` });

      const bonus = roundMoney(state.settings?.referBonus ?? 3);
      referrer.balance = roundMoney(Number(referrer.balance || 0) + bonus);
      referrer.balances = {
        ...(referrer.balances || {}),
        main: referrer.balance,
        refer: roundMoney(Number(referrer.balances?.refer ?? 0) + bonus),
        totalIncome: roundMoney(Number(referrer.balances?.totalIncome ?? 0) + bonus)
      };
      referrer.referralsCount = Number(referrer.referralsCount || 0) + 1;
      referrer.referMembers = [
        { id: uid, name: user.name, username: user.username || "", bonus, joinedAt: new Date().toISOString() },
        ...(referrer.referMembers || []).filter((m) => String(m.id) !== uid)
      ].slice(0, 100);
      referrer.updatedAt = Date.now();

      user.referredBy = refBy;
      user.referBonusClaimed = true;
      user.updatedAt = Date.now();

      if (refIdx >= 0) state.users[refIdx] = referrer;
      else state.users.push(referrer);

      userIdx = state.users.findIndex((u) => String(u.id) === uid);
      if (userIdx >= 0) state.users[userIdx] = user;
      else state.users.push(user);

      return { credited: true, bonus, referrerId: refBy };
    };

    if (!env.TASKFLEX_KV && url.pathname.startsWith("/api/") && url.pathname !== "/api/verify-join") {
      return jsonResponse({ ok: false, error: "TASKFLEX_KV missing" }, 500);
    }

    if (url.pathname === "/api/state" && request.method === "GET") {
      const state = await getState();
      const userId = url.searchParams.get("userId");
      if (userId) {
        const uid = String(userId);
        const user = state.users.find((u) => String(u.id) === uid) || null;
        const inbox = user ? (user.inbox || []) : [];
        return jsonResponse({
          ok: true,
          user,
          inbox,
          unreadCount: inbox.filter((m) => !m.read).length,
          settings: state.settings,
          dailyTasks: state.dailyTasks
        });
      }
      if (!isAdmin()) return deny();
      return jsonResponse(state);
    }

    if (url.pathname === "/api/refer/register" && request.method === "POST") {
      try {
        const body = await request.json();
        const uid = String(body.userId || "").trim();
        const referredBy = String(body.referredBy || "").trim();
        if (!uid) return jsonResponse({ ok: false, error: "userId required" }, 400);

        const state = await getState();
        const result = applyReferralRegister(state, uid, referredBy, {
          name: body.name,
          username: body.username,
          avatarText: body.avatarText
        });
        await saveState(state);
        return jsonResponse({ ok: true, ...result });
      } catch (err) {
        return jsonResponse({ ok: false, error: "Refer register failed", detail: String(err?.message || err) }, 400);
      }
    }

    if (url.pathname === "/api/withdraw" && request.method === "POST") {
      try {
        const body = await request.json();
        const uid = String(body.userId || "").trim();
        const amount = roundMoney(body.amount);
        const method = String(body.method || "bKash").trim();
        const account = String(body.account || "").trim();

        if (!uid || amount <= 0 || !account) {
          return jsonResponse({ ok: false, error: "Invalid withdraw payload" }, 400);
        }

        const state = await getState();
        const idx = state.users.findIndex((u) => String(u.id) === uid);
        if (idx < 0) return jsonResponse({ ok: false, error: "User not found" }, 404);

        const user = normalizeUser(state.users[idx], { id: uid });
        if (user.banned) return jsonResponse({ ok: false, error: "Account banned" }, 403);
        if (Number(user.balance || 0) < amount) {
          return jsonResponse({ ok: false, error: "Insufficient balance" }, 400);
        }

        const nextUserBal = roundMoney(Number(user.balance) - amount);
        user.balance = nextUserBal;
        user.balances = {
          ...(user.balances || {}),
          main: nextUserBal,
          totalWithdraw: roundMoney(Number(user.balances?.totalWithdraw ?? 0) + amount)
        };
        user.updatedAt = Date.now();
        state.users[idx] = user;

        const pct = Number(state.settings?.withdrawCommissionPct ?? 5);
        const commission = roundMoney((amount * (Number.isFinite(pct) ? pct : 5)) / 100);
        let commissionCredited = 0;

        if (user.referredBy && commission > 0) {
          const refIdx = state.users.findIndex((u) => String(u.id) === String(user.referredBy));
          if (refIdx >= 0) {
            const refUser = normalizeUser(state.users[refIdx], { id: user.referredBy });
            const nextRefBal = roundMoney(Number(refUser.balance || 0) + commission);
            refUser.balance = nextRefBal;
            refUser.balances = {
              ...(refUser.balances || {}),
              main: nextRefBal,
              refer: roundMoney(Number(refUser.balances?.refer ?? 0) + commission),
              totalIncome: roundMoney(Number(refUser.balances?.totalIncome ?? 0) + commission)
            };
            refUser.updatedAt = Date.now();
            state.users[refIdx] = refUser;
            commissionCredited = commission;
          }
        }

        const record = {
          id: "wd_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6),
          userId: uid,
          userName: user.name,
          method,
          account,
          amount,
          referredBy: user.referredBy || null,
          commission: commissionCredited,
          status: "pending",
          createdAt: new Date().toISOString()
        };
        state.withdrawals.unshift(record);

        await saveState(state);
        return jsonResponse({ ok: true, balance: nextUserBal, commission: commissionCredited, withdrawal: record });
      } catch (err) {
        return jsonResponse({ ok: false, error: "Withdraw failed", detail: String(err?.message || err) }, 400);
      }
    }

    if (url.pathname === "/api/spin" && request.method === "GET") {
      return jsonResponse({ ok: true, message: "Use POST /api/spin" });
    }

    if (url.pathname === "/api/spin" && request.method === "POST") {
      try {
        const body = await request.json();
        const uid = String(body.userId || "").trim();
        if (!uid) return jsonResponse({ ok: false, error: "userId required" }, 400);

        const current = await getState();
        const idx = current.users.findIndex((u) => String(u.id) === uid);
        const existing = idx >= 0 ? current.users[idx] : null;

        if (existing && existing.banned) {
          return jsonResponse({ ok: false, error: "Account banned" }, 403);
        }

        const now = Date.now();
        const lastSpinAt = Number(existing?.lastSpinAt || 0);
        if (lastSpinAt && now - lastSpinAt < SPIN_COOLDOWN_MS) {
          return jsonResponse({ ok: false, error: "Too many spin requests" }, 429);
        }

        const rawReward = Number(body.reward);
        const safeReward = ALLOWED_SPIN_REWARDS.has(rawReward) ? roundMoney(rawReward) : 0.2;

        const user = normalizeUser(existing, {
          id: uid,
          name: body.name,
          username: body.username,
          avatarText: body.avatarText
        });

        const nextBal = roundMoney(Number(user.balance || 0) + safeReward);
        const prevBalances = user.balances && typeof user.balances === "object" ? user.balances : {};

        user.balance = nextBal;
        user.balances = {
          ...prevBalances,
          main: nextBal,
          totalIncome: roundMoney(Number(prevBalances.totalIncome ?? 0) + safeReward)
        };
        user.lastSpinAt = now;
        user.updatedAt = now;

        if (idx >= 0) current.users[idx] = user;
        else current.users.push(user);

        await saveState(current);
        return jsonResponse({ ok: true, reward: safeReward, balance: nextBal, user });
      } catch (err) {
        return jsonResponse({ ok: false, error: "Spin failed", detail: String(err?.message || err) }, 400);
      }
    }

    if (url.pathname === "/api/sync" && request.method === "POST") {
      try {
        const incoming = await request.json();
        const current = await getState();

        if (incoming?.user && incoming.user.id) {
          const uid = String(incoming.user.id);
          const idx = current.users.findIndex((u) => String(u.id) === uid);
          const safeIncomingUser = { ...incoming.user };
          delete safeIncomingUser.balance;
          delete safeIncomingUser.balances;

          if (idx >= 0) {
            current.users[idx] = normalizeUser(current.users[idx], safeIncomingUser);
          } else {
            current.users.push(normalizeUser(null, { ...safeIncomingUser, balance: 0 }, { allowIncomingBalance: true }));
          }

          if (safeIncomingUser.referredBy) {
            applyReferralRegister(current, uid, safeIncomingUser.referredBy, safeIncomingUser);
          }
        }

        if (incoming?.withdrawal) {
          current.withdrawals.unshift(incoming.withdrawal);
        }

        await saveState(current);
        return jsonResponse({ ok: true });
      } catch (err) {
        return jsonResponse({ ok: false, error: "Sync failed", detail: String(err?.message || err) }, 400);
      }
    }

    if (url.pathname.startsWith("/api/admin/") && !isAdmin()) return deny();

    if (url.pathname === "/api/admin/sync" && request.method === "POST") {
      try {
        const parsed = JSON.parse(await request.text());
        const current = await getState();
        const merged = { ...current };
        if (parsed.settings && typeof parsed.settings === "object") {
          merged.settings = { ...current.settings, ...parsed.settings };
        }
        if (Array.isArray(parsed.dailyTasks)) merged.dailyTasks = parsed.dailyTasks;
        if (Array.isArray(parsed.withdrawals)) merged.withdrawals = parsed.withdrawals;
        await saveState(merged);
        return jsonResponse({ ok: true });
      } catch (_) {
        return jsonResponse({ ok: false, error: "Invalid admin sync payload" }, 400);
      }
    }

    if (url.pathname === "/api/admin/user-action" && request.method === "POST") {
      try {
        const body = await request.json();
        const uid = String(body.userId || "").trim();
        const action = String(body.action || "").trim();
        const amount = Number(body.amount ?? 0);

        const current = await getState();
        const idx = current.users.findIndex((u) => String(u.id) === uid);
        if (idx < 0) return jsonResponse({ ok: false, error: "User not found" }, 404);

        if (action === "delete") {
          current.users.splice(idx, 1);
          await saveState(current);
          return jsonResponse({ ok: true, deleted: uid });
        }

        const user = { ...current.users[idx], balance: roundMoney(current.users[idx].balance ?? 0) };
        if (action === "ban") user.banned = true;
        if (action === "unban") user.banned = false;
        if (action === "ban_ads") user.bannedAds = true;
        if (action === "unban_ads") user.bannedAds = false;
        if (action === "adjust_balance" && Number.isFinite(amount)) user.balance = roundMoney(user.balance + amount);
        if (action === "set_balance" && Number.isFinite(amount)) user.balance = roundMoney(amount);

        const prevBalances = user.balances && typeof user.balances === "object" ? user.balances : {};
        user.balances = { ...prevBalances, main: user.balance };

        current.users[idx] = user;
        await saveState(current);
        return jsonResponse({ ok: true, user });
      } catch (_) {
        return jsonResponse({ ok: false, error: "Action failed" }, 400);
      }
    }

    if (url.pathname === "/api/admin/send-message" && request.method === "POST") {
      try {
        const body = await request.json();
        const target = String(body.target || "single").trim();
        const userId = String(body.userId || "").trim();
        const title = String(body.title || "অ্যাডমিন সতর্কবার্তা").trim();
        const text = String(body.text || "").trim();
        const type = String(body.type || "warning").trim();

        if (!text) return jsonResponse({ ok: false, error: "Message text required" }, 400);

        const msg = {
          id: "msg_" + Date.now() + "_" + Math.random().toString(36).slice(2, 7),
          title, text, type, read: false,
          createdAt: new Date().toISOString()
        };

        const current = await getState();
        current.users = current.users.map((u) => {
          const inbox = Array.isArray(u.inbox) ? u.inbox : [];
          if (target === "all" || String(u.id) === userId) return { ...u, inbox: [msg, ...inbox] };
          return { ...u, inbox };
        });

        current.messages.unshift({ ...msg, target, userId: target === "all" ? null : userId });
        await saveState(current);
        return jsonResponse({ ok: true, message: msg });
      } catch (_) {
        return jsonResponse({ ok: false, error: "Send message failed" }, 400);
      }
    }

    if (url.pathname === "/api/inbox/read" && request.method === "POST") {
      try {
        const body = await request.json();
        const uid = String(body.userId || "").trim();
        const messageId = body.messageId ? String(body.messageId) : null;

        const current = await getState();
        const idx = current.users.findIndex((u) => String(u.id) === uid);
        if (idx < 0) return jsonResponse({ ok: false, error: "User not found" }, 404);

        const user = { ...current.users[idx] };
        user.inbox = (user.inbox || []).map((m) => (!messageId || String(m.id) === messageId ? { ...m, read: true } : m));
        current.users[idx] = user;

        await saveState(current);
        return jsonResponse({ ok: true, inbox: user.inbox, unreadCount: user.inbox.filter((m) => !m.read).length });
      } catch (_) {
        return jsonResponse({ ok: false, error: "Read update failed" }, 400);
      }
    }

    if (url.pathname === "/api/verify-join") {
      if (request.method !== "POST") return jsonResponse({ ok: false, error: "Method not allowed" }, 405);
      try {
        const body = await request.json();
        const initData = String(body.initData || "").trim();
        let userId = String(body.userId || "").trim();
        let userSource = "body";
        const chatIds = Array.isArray(body.chatIds) ? body.chatIds : [];

        if (initData) {
          const params = new URLSearchParams(initData);
          const userRaw = params.get("user");
          if (userRaw) {
            try {
              const tgUser = JSON.parse(userRaw);
              if (tgUser?.id) { userId = String(tgUser.id); userSource = "initData"; }
            } catch (_) {}
          }
        }

        if (!env.BOT_TOKEN) return jsonResponse({ ok: false, error: "BOT_TOKEN missing" }, 500);
        if (!userId || chatIds.length === 0) return jsonResponse({ ok: false, error: "Missing userId or chatIds" }, 400);

        const results = [];
        for (const rawId of chatIds) {
          const cleanId = String(rawId || "").trim();
          if (!cleanId) continue;
          const chatId = cleanId.startsWith("@") ? cleanId.toLowerCase() : cleanId;
          const res = await fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/getChatMember?chat_id=${encodeURIComponent(chatId)}&user_id=${encodeURIComponent(userId)}`);
          const data = await res.json();
          const status = data?.ok ? data.result?.status : "error";
          results.push({
            chatId: cleanId,
            status,
            joined: ["member", "administrator", "creator"].includes(status),
            error_code: data?.error_code || null,
            description: data?.ok ? null : (data?.description || "Telegram API error")
          });
        }

        const allJoined = results.length > 0 && results.every((r) => r.joined);
        return jsonResponse({ ok: allJoined, userId, userSource, results });
      } catch (err) {
        return jsonResponse({ ok: false, error: "Verify failed", detail: String(err?.message || err) }, 500);
      }
    }

    if (env.ASSETS) return env.ASSETS.fetch(request);
    return new Response("Not found", { status: 404 });
  }
};
