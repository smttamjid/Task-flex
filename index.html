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

    // KV থেকে ডেটা পড়া
    if (url.pathname === "/api/state" && request.method === "GET") {
      if (!env.TASKFLEX_KV) {
        return new Response(JSON.stringify({ ok: false, error: "TASKFLEX_KV missing" }), {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" }
        });
      }
      const raw = await env.TASKFLEX_KV.get("taskflex_state");
      return new Response(
        raw || JSON.stringify({ users: [], withdrawals: [], dailyTasks: [], settings: {} }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // অ্যাপ থেকে ইউজার/ব্যালেন্স KV-তে সেভ করা (নতুন রুট)
    if (url.pathname === "/api/sync" && request.method === "POST") {
      if (!env.TASKFLEX_KV) {
        return new Response(JSON.stringify({ ok: false, error: "TASKFLEX_KV missing" }), {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" }
        });
      }

      try {
        const incoming = await request.json();
        const raw = await env.TASKFLEX_KV.get("taskflex_state");
        const current = raw
          ? JSON.parse(raw)
          : { users: [], withdrawals: [], dailyTasks: [], settings: {} };

        current.users = Array.isArray(current.users) ? current.users : [];
        current.withdrawals = Array.isArray(current.withdrawals) ? current.withdrawals : [];
        current.dailyTasks = Array.isArray(current.dailyTasks) ? current.dailyTasks : [];
        current.settings = current.settings && typeof current.settings === "object" ? current.settings : {};

        if (incoming?.user && incoming.user.id) {
          const uid = String(incoming.user.id);
          const idx = current.users.findIndex((u) => String(u.id) === uid);
          if (idx >= 0) {
            current.users[idx] = { ...current.users[idx], ...incoming.user };
          } else {
            current.users.push(incoming.user);
          }
        }

        if (Array.isArray(incoming?.users)) {
          for (const u of incoming.users) {
            if (!u || !u.id) continue;
            const uid = String(u.id);
            const idx = current.users.findIndex((x) => String(x.id) === uid);
            if (idx >= 0) {
              current.users[idx] = { ...current.users[idx], ...u };
            } else {
              current.users.push(u);
            }
          }
        }

        if (incoming?.withdrawal) {
          current.withdrawals.unshift(incoming.withdrawal);
        }

        await env.TASKFLEX_KV.put("taskflex_state", JSON.stringify(current));
        return new Response(JSON.stringify({ ok: true, state: current }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" }
        });
      } catch (err) {
        return new Response(JSON.stringify({ ok: false, error: "Sync failed", detail: String(err?.message || err) }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" }
        });
      }
    }

    // অ্যাডমিন থেকে KV-তে ডেটা সেভ করা
    if (url.pathname === "/api/admin/sync" && request.method === "POST") {
      if (!env.TASKFLEX_KV) {
        return new Response(JSON.stringify({ ok: false, error: "TASKFLEX_KV missing" }), {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" }
        });
      }
      const body = await request.text();
      await env.TASKFLEX_KV.put("taskflex_state", body);
      return new Response(JSON.stringify({ ok: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" }
      });
    }

    if (url.pathname === "/api/verify-join") {
      if (request.method !== "POST") {
        return new Response(JSON.stringify({ ok: false, error: "Method not allowed" }), {
          status: 405,
          headers: { "Content-Type": "application/json" }
        });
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
          return new Response(JSON.stringify({ ok: false, error: "BOT_TOKEN missing" }), {
            status: 500,
            headers: { "Content-Type": "application/json" }
          });
        }
        if (!userId || chatIds.length === 0) {
          return new Response(JSON.stringify({ ok: false, error: "Missing userId or chatIds", userId, chatIds }), {
            status: 400,
            headers: { "Content-Type": "application/json" }
          });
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
        return new Response(JSON.stringify({ ok: allJoined, userId, userSource, results }), {
          status: 200,
          headers: { "Content-Type": "application/json" }
        });
      } catch (err) {
        return new Response(JSON.stringify({ ok: false, error: "Verify failed", detail: String(err?.message || err) }), {
          status: 500,
          headers: { "Content-Type": "application/json" }
        });
      }
    }

    if (env.ASSETS) {
      return env.ASSETS.fetch(request);
    }
    return new Response("Not found", { status: 404 });
  }
};
