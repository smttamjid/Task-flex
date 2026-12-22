const WITHDRAW_TIERS = [
  { amount: 30, fee: 5, group: "tier30_50", limit: 15 },
  { amount: 50, fee: 5, group: "tier30_50", limit: 15 },
  { amount: 70, fee: 5, limit: 10 },
  { amount: 100, fee: 5, limit: 10 },
  { amount: 120, fee: 5, limit: 15 },
  { amount: 150, fee: 5, limit: 20 },
  { amount: 200, fee: 10, limit: 50 },
  { amount: 300, fee: 15, limit: Infinity },
  { amount: 350, fee: 15, limit: Infinity },
  { amount: 400, fee: 20, limit: Infinity },
  { amount: 500, fee: 25, limit: Infinity },
  { amount: 700, fee: 35, limit: Infinity },
  { amount: 800, fee: 40, limit: Infinity },
  { amount: 1000, fee: 50, limit: Infinity }
];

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
      return state;
    };

    const normalizeUser = (existing, incoming) => {
      const base = existing || {};
      const u = incoming || {};
      const id = String(u.id || base.id || "");
      const name =
        u.name ||
        [u.first_name, u.last_name].filter(Boolean).join(" ") ||
        u.username ||
        base.name ||
        `User ${id}`;
      const referrals = Array.isArray(base.referrals) ? base.referrals : (Array.isArray(u.referrals) ? u.referrals : []);
      const referralsCount = referrals.length;

      const hasServerBalance = typeof base.balance === "number" && !Number.isNaN(base.balance);
      const balance = hasServerBalance ? Number(base.balance) : Number(u.balance ?? 0);

      const baseBalances = base.balances && typeof base.balances === "object" ? base.balances : {};
      const incomingBalances = u.balances && typeof u.balances === "object" ? u.balances : {};

      const referredBy = String(base.referredBy || u.referredBy || "").trim();
      const tasksCompleted = Math.max(Number(base.tasksCompleted || 0), Number(u.tasksCompleted || 0));

      return {
        ...base,
        ...u,
        id,
        name,
        username: u.username ?? base.username ?? "",
        balance,
        balances: { ...incomingBalances, ...baseBalances, main: balance },
        banned: Boolean(base.banned ?? u.banned ?? false),
        referredBy: referredBy && referredBy !== id ? referredBy : "",
        referralBonusClaimed: Boolean(base.referralBonusClaimed ?? u.referralBonusClaimed ?? false),
        tasksCompleted,
        referrals,
        referralsCount,
        withdrawTierCounts:
          base.withdrawTierCounts && typeof base.withdrawTierCounts === "object"
            ? base.withdrawTierCounts
            : (u.withdrawTierCounts && typeof u.withdrawTierCounts === "object" ? u.withdrawTierCounts : {}),
        inbox: Array.isArray(base.inbox) ? base.inbox : (Array.isArray(u.inbox) ? u.inbox : [])
      };
    };

    const getReferralStats = (user, users) => {
      if (!user) return { totalReferrals: 0, validReferrals: 0, referralList: [] };
      const uid = String(user.id);
      const byId = new Map(users.map((x) => [String(x.id), x]));
      const ids = new Set(Array.isArray(user.referrals) ? user.referrals.map(String) : []);
      for (const x of users) {
        if (x.referredBy && String(x.referredBy) === uid && String(x.id) !== uid) {
          ids.add(String(x.id));
        }
      }
      const referralList = Array.from(ids).map((rid) => {
        const refUser = byId.get(rid);
        const tasksCompleted = Number(refUser?.tasksCompleted || 0);
        return {
          id: rid,
          name: refUser?.name || `User ${rid}`,
          username: refUser?.username || "",
          tasksCompleted,
          isValid: tasksCompleted >= 5
        };
      });
      return {
        totalReferrals: referralList.length,
        validReferrals: referralList.filter((r) => r.isValid).length,
        referralList
      };
    };

    const applyReferralBonusIfNeeded = (state, uid) => {
      const idx = state.users.findIndex((u) => String(u.id) === String(uid));
      if (idx < 0) return;
      const user = state.users[idx];
      if (!user.referredBy || user.referralBonusClaimed) return;
      const refIdx = state.users.findIndex((u) => String(u.id) === String(user.referredBy));
      if (refIdx < 0 || String(state.users[refIdx].id) === String(uid)) return;

      const refUser = normalizeUser(state.users[refIdx], {});
      const refSet = new Set((refUser.referrals || []).map(String));
      refSet.add(String(uid));
      refUser.referrals = Array.from(refSet);
      refUser.referralsCount = refUser.referrals.length;
      refUser.balance = Number((Number(refUser.balance || 0) + 3).toFixed(2));
      refUser.balances = {
        ...(refUser.balances || {}),
        main: refUser.balance,
        refer: Number((Number(refUser.balances?.refer || 0) + 3).toFixed(2)),
        totalIncome: Number((Number(refUser.balances?.totalIncome || 0) + 3).toFixed(2))
      };

      state.users[refIdx] = refUser;
      state.users[idx] = { ...user, referralBonusClaimed: true };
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
          referralStats: getReferralStats(user, state.users),
          inbox,
          unreadCount: inbox.filter((m) => !m.read).length,
          settings: state.settings,
          dailyTasks: state.dailyTasks
        });
      }
      if (!isAdmin()) return deny();
      return jsonResponse(state);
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

        const cfg = Number(current.settings?.spinReward ?? 1);
        const safeReward = Number.isFinite(cfg) && cfg > 0 && cfg <= 1000 ? Number(cfg.toFixed(2)) : 1;

        const user = normalizeUser(existing, {
          id: uid,
          name: body.name,
          username: body.username,
          avatarText: body.avatarText,
          referredBy: body.referredBy,
          balance: 0
        });

        const nextBal = Number((Number(user.balance || 0) + safeReward).toFixed(2));
        const prevBalances = user.balances && typeof user.balances === "object" ? user.balances : {};

        user.balance = nextBal;
        user.balances = {
          ...prevBalances,
          main: nextBal,
          totalIncome: Number((Number(prevBalances.totalIncome ?? 0) + safeReward).toFixed(2))
        };
        user.updatedAt = Date.now();

        if (idx >= 0) current.users[idx] = user;
        else current.users.push(user);

        applyReferralBonusIfNeeded(current, uid);

        await saveState(current);
        const updatedUser = current.users.find((u) => String(u.id) === uid);
        return jsonResponse({
          ok: true,
          reward: safeReward,
          balance: updatedUser.balance,
          user: updatedUser,
          referralStats: getReferralStats(updatedUser, current.users)
        });
      } catch (err) {
        return jsonResponse({ ok: false, error: "Spin failed", detail: String(err?.message || err) }, 400);
      }
    }

    if (url.pathname === "/api/sync" && request.method === "POST") {
      try {
        const incoming = await request.json();
        const current = await getState();
        let activeUser = null;

        if (incoming?.user && incoming.user.id) {
          const uid = String(incoming.user.id);
          const idx = current.users.findIndex((u) => String(u.id) === uid);
          if (idx >= 0) {
            current.users[idx] = normalizeUser(current.users[idx], incoming.user);
          } else {
            current.users.push(normalizeUser(null, { ...incoming.user, balance: 0 }));
          }
          applyReferralBonusIfNeeded(current, uid);
          activeUser = current.users.find((u) => String(u.id) === uid) || null;
        }

        if (incoming?.withdrawal) {
          current.withdrawals.unshift(incoming.withdrawal);
        }

        await saveState(current);
        return jsonResponse({
          ok: true,
          user: activeUser,
          referralStats: getReferralStats(activeUser, current.users)
        });
      } catch (err) {
        return jsonResponse({ ok: false, error: "Sync failed", detail: String(err?.message || err) }, 400);
      }
    }

    if (url.pathname === "/api/withdraw" && request.method === "POST") {
      try {
        const body = await request.json();
        const uid = String(body.userId || "").trim();
        const amount = Number(body.amount || 0);
        const method = String(body.method || "bKash").trim();
        const account = String(body.account || "").trim();

        const current = await getState();
        const idx = current.users.findIndex((u) => String(u.id) === uid);
        if (idx < 0) return jsonResponse({ ok: false, error: "User not found" }, 404);

        const user = normalizeUser(current.users[idx], {});
        if (user.banned) return jsonResponse({ ok: false, error: "Account banned" }, 403);

        const stats = getReferralStats(user, current.users);
        if (stats.validReferrals < 1) {
          return jsonResponse({ ok: false, error: "অন্তত ১টি বৈধ রেফার (৫ টাস্ক সম্পন্ন) প্রয়োজন" }, 400);
        }

        const tier = WITHDRAW_TIERS.find((t) => t.amount === amount);
        if (!tier) return jsonResponse({ ok: false, error: "Invalid withdraw tier" }, 400);

        const counterKey = tier.group || String(amount);
        const usedCount = Number(user.withdrawTierCounts?.[counterKey] || 0);
        if (Number.isFinite(tier.limit) && usedCount >= tier.limit) {
          return jsonResponse({ ok: false, error: "Withdraw limit reached for this tier" }, 400);
        }

        if (Number(user.balance || 0) < amount) {
          return jsonResponse({ ok: false, error: "Insufficient balance" }, 400);
        }

        const fee = Number(tier.fee || 0);
        const receivable = Math.max(0, amount - fee);

        user.balance = Number((Number(user.balance || 0) - amount).toFixed(2));
        user.balances = {
          ...(user.balances || {}),
          main: user.balance,
          totalWithdraw: Number((Number(user.balances?.totalWithdraw || 0) + amount).toFixed(2))
        };
        user.withdrawTierCounts[counterKey] = usedCount + 1;
        current.users[idx] = user;

        if (user.referredBy) {
          const refIdx = current.users.findIndex((u) => String(u.id) === String(user.referredBy));
          if (refIdx >= 0) {
            const commission = Number((amount * 0.05).toFixed(2));
            const refUser = normalizeUser(current.users[refIdx], {});
            refUser.balance = Number((Number(refUser.balance || 0) + commission).toFixed(2));
            refUser.balances = {
              ...(refUser.balances || {}),
              main: refUser.balance,
              refer: Number((Number(refUser.balances?.refer || 0) + commission).toFixed(2)),
              totalIncome: Number((Number(refUser.balances?.totalIncome || 0) + commission).toFixed(2))
            };
            current.users[refIdx] = refUser;
          }
        }

        const withdrawal = {
          id: Date.now(),
          userId: uid,
          userName: user.name,
          amount,
          fee,
          receivable,
          method,
          account,
          status: "pending",
          createdAt: new Date().toISOString()
        };
        current.withdrawals.unshift(withdrawal);

        await saveState(current);
        return jsonResponse({ ok: true, withdrawal, user });
      } catch (err) {
        return jsonResponse({ ok: false, error: "Withdraw failed", detail: String(err?.message || err) }, 400);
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

        const user = { ...current.users[idx], balance: Number(current.users[idx].balance ?? 0) };
        if (action === "ban") user.banned = true;
        if (action === "unban") user.banned = false;
        if (action === "adjust_balance" && Number.isFinite(amount)) user.balance = Number((user.balance + amount).toFixed(2));
        if (action === "set_balance" && Number.isFinite(amount)) user.balance = Number(amount.toFixed(2));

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
