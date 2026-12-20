export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const corsHeaders = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders });
    }

    const jsonResponse = (data, status = 200) =>
      new Response(JSON.stringify(data), {
        status,
        headers: { ...corsHeaders, "Content-Type": "application/json" }
      });

    const getState = async () => {
      const raw = await env.TASKFLEX_KV.get("taskflex_state");
      let state = {
        users: [],
        withdrawals: [],
        dailyTasks: [],
        settings: {},
        messages: []
      };
      if (raw) {
        try {
          const parsed = JSON.parse(raw);
          state = { ...state, ...parsed };
        } catch (_) {}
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
      const referralsCount =
        typeof u.referralsCount === "number"
          ? u.referralsCount
          : Array.isArray(u.referrals)
            ? u.referrals.length
            : typeof base.referralsCount === "number"
              ? base.referralsCount
              : 0;

      return {
        ...base,
        ...u,
        id,
        name,
        username: u.username ?? base.username ?? "",
        balance: Number(u.balance ?? base.balance ?? 0),
        banned: Boolean(u.banned ?? base.banned ?? false),
        referralsCount,
        inbox: Array.isArray(u.inbox) ? u.inbox : (Array.isArray(base.inbox) ? base.inbox : [])
      };
    };

    if (!env.TASKFLEX_KV && url.pathname.startsWith("/api/") && url.pathname !== "/api/verify-join") {
      return jsonResponse({ ok: false, error: "TASKFLEX_KV missing" }, 500);
    }

    // KV থেকে ডেটা পড়া
    if (url.pathname === "/api/state" && request.method === "GET") {
      const state = await getState();
      const userId = url.searchParams.get("userId");
      if (userId) {
        const uid = String(userId);
        const user = state.users.find((u) => String(u.id) === uid) || null;
        const inbox = user ? (user.inbox || []) : [];
        const unreadCount = inbox.filter((m) => !m.read).length;
        return jsonResponse({
          ok: true,
          user,
          inbox,
          unreadCount,
          settings: state.settings,
          dailyTasks: state.dailyTasks
        });
      }
      return jsonResponse(state);
    }

    // অ্যাপ থেকে ইউজার/ব্যালেন্স/রেফার KV-তে সেভ করা
    if (url.pathname === "/api/sync" && request.method === "POST") {
      try {
        const incoming = await request.json();
        const current = await getState();

        if (incoming?.user && incoming.user.id) {
          const uid = String(incoming.user.id);
          const idx = current.users.findIndex((u) => String(u.id) === uid);
          if (idx >= 0) {
            current.users[idx] = normalizeUser(current.users[idx], incoming.user);
          } else {
            const newUser = normalizeUser(null, incoming.user);
            current.users.push(newUser);

            // রেফার কাউন্ট আপডেট (যদি referredBy থাকে)
            const refBy = String(incoming.user.referredBy || incoming.user.referrerId || "").trim();
            if (refBy && refBy !== uid) {
              const refIdx = current.users.findIndex((u) => String(u.id) === refBy);
              if (refIdx >= 0) {
                const refUser = current.users[refIdx];
                const list = Array.isArray(refUser.referrals) ? refUser.referrals : [];
                if (!list.includes(uid)) list.push(uid);
                current.users[refIdx] = {
                  ...refUser,
                  referrals: list,
                  referralsCount: list.length
                };
              }
            }
          }
        }

        if (Array.isArray(incoming?.users)) {
          for (const u of incoming.users) {
            if (!u || !u.id) continue;
            const uid = String(u.id);
            const idx = current.users.findIndex((x) => String(x.id) === uid);
            if (idx >= 0) {
              current.users[idx] = normalizeUser(current.users[idx], u);
            } else {
              current.users.push(normalizeUser(null, u));
            }
          }
        }

        if (incoming?.withdrawal) {
          current.withdrawals.unshift(incoming.withdrawal);
        }

        await env.TASKFLEX_KV.put("taskflex_state", JSON.stringify(current));
        return jsonResponse({ ok: true, state: current });
      } catch (err) {
        return jsonResponse({ ok: false, error: "Sync failed", detail: String(err?.message || err) }, 400);
      }
    }

    // অ্যাডমিন থেকে পুরো স্টেট সেভ করা
    if (url.pathname === "/api/admin/sync" && request.method === "POST") {
      try {
        const bodyText = await request.text();
        const parsed = JSON.parse(bodyText);
        const current = await getState();
        const merged = {
          ...current,
          ...parsed,
          users: Array.isArray(parsed.users)
            ? parsed.users.map((u) => normalizeUser(null, u))
            : current.users
        };
        await env.TASKFLEX_KV.put("taskflex_state", JSON.stringify(merged));
        return jsonResponse({ ok: true, state: merged });
      } catch (err) {
        return jsonResponse({ ok: false, error: "Invalid admin sync payload" }, 400);
      }
    }

    // অ্যাডমিন থেকে ইউজার Ban / Unban ও ব্যালেন্স কমানো/বাড়ানো
    if (url.pathname === "/api/admin/user-action" && request.method === "POST") {
      try {
        const body = await request.json();
        const uid = String(body.userId || "").trim();
        const action = String(body.action || "").trim(); // "ban" | "unban" | "adjust_balance" | "set_balance"
        const amount = Number(body.amount ?? 0);

        const current = await getState();
        const idx = current.users.findIndex((u) => String(u.id) === uid);
        if (idx < 0) {
          return jsonResponse({ ok: false, error: "User not found" }, 404);
        }

        const user = normalizeUser(current.users[idx], {});
        if (action === "ban") user.banned = true;
        if (action === "unban") user.banned = false;
        if (action === "adjust_balance") user.balance = Number((user.balance + amount).toFixed(2));
        if (action === "set_balance") user.balance = Number(amount.toFixed(2));

        current.users[idx] = user;
        await env.TASKFLEX_KV.put("taskflex_state", JSON.stringify(current));
        return jsonResponse({ ok: true, user });
      } catch (err) {
        return jsonResponse({ ok: false, error: "Action failed" }, 400);
      }
    }

    // অ্যাডমিন থেকে ইউজার বা সবাইকে Inbox মেসেজ / সতর্কবার্তা পাঠানো
    if (url.pathname === "/api/admin/send-message" && request.method === "POST") {
      try {
        const body = await request.json();
        const target = String(body.target || "single").trim(); // "single" | "all"
        const userId = String(body.userId || "").trim();
        const title = String(body.title || "অ্যাডমিন সতর্কবার্তা").trim();
        const text = String(body.text || "").trim();
        const type = String(body.type || "warning").trim(); // "warning" | "info"

        if (!text) {
          return jsonResponse({ ok: false, error: "Message text required" }, 400);
        }

        const msg = {
          id: "msg_" + Date.now() + "_" + Math.random().toString(36).slice(2, 7),
          title,
          text,
          type,
          read: false,
          createdAt: new Date().toISOString()
        };

        const current = await getState();
        current.users = current.users.map((rawUser) => {
          const u = normalizeUser(rawUser, {});
          if (target === "all" || String(u.id) === userId) {
            u.inbox = [msg, ...(u.inbox || [])];
          }
          return u;
        });

        current.messages.unshift({ ...msg, target, userId: target === "all" ? null : userId });
        await env.TASKFLEX_KV.put("taskflex_state", JSON.stringify(current));
        return jsonResponse({ ok: true, message: msg });
      } catch (err) {
        return jsonResponse({ ok: false, error: "Send message failed" }, 400);
      }
    }

    // অ্যাপে ইউজার Inbox মেসেজ দেখলে read: true করা (লাল চিহ্ন চলে যাবে)
    if (url.pathname === "/api/inbox/read" && request.method === "POST") {
      try {
        const body = await request.json();
        const uid = String(body.userId || "").trim();
        const messageId = body.messageId ? String(body.messageId) : null;

        const current = await getState();
        const idx = current.users.findIndex((u) => String(u.id) === uid);
        if (idx < 0) {
          return jsonResponse({ ok: false, error: "User not found" }, 404);
        }

        const user = normalizeUser(current.users[idx], {});
        user.inbox = (user.inbox || []).map((m) => {
          if (!messageId || String(m.id) === messageId) {
            return { ...m, read: true };
          }
          return m;
        });

        current.users[idx] = user;
        await env.TASKFLEX_KV.put("taskflex_state", JSON.stringify(current));
        return jsonResponse({ ok: true, inbox: user.inbox, unreadCount: user.inbox.filter((m) => !m.read).length });
      } catch (err) {
        return jsonResponse({ ok: false, error: "Read update failed" }, 400);
      }
    }

    // Telegram চ্যানেল/গ্রুপ জয়েন যাচাই
    if (url.pathname === "/api/verify-join") {
      if (request.method !== "POST") {
        return jsonResponse({ ok: false, error: "Method not allowed" }, 405);
      }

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
              if (tgUser && tgUser.id) {
                userId = String(tgUser.id);
                userSource = "initData";
              }
            } catch (_) {}
          }
        }

        if (!env.BOT_TOKEN) {
          return jsonResponse({ ok: false, error: "BOT_TOKEN missing" }, 500);
        }
        if (!userId || chatIds.length === 0) {
          return jsonResponse({ ok: false, error: "Missing userId or chatIds", userId, chatIds }, 400);
        }

        const results = [];
        for (const rawId of chatIds) {
          const cleanId = String(rawId || "").trim();
          if (!cleanId) continue;

          const chatId = cleanId.startsWith("@") ? cleanId.toLowerCase() : cleanId;
          const apiUrl = `https://api.telegram.org/bot${env.BOT_TOKEN}/getChatMember?chat_id=${encodeURIComponent(chatId)}&user_id=${encodeURIComponent(userId)}`;
          const res = await fetch(apiUrl);
          const data = await res.json();

          const status = data?.ok ? data.result?.status : "error";
          const joined = ["member", "administrator", "creator"].includes(status);
          results.push({
            chatId: cleanId,
            status,
            joined,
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

    if (env.ASSETS) {
      return env.ASSETS.fetch(request);
    }
    return new Response("Not found", { status: 404 });
  }
};
