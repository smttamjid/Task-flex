export default {
  async fetch(request, env) {
    const url = new URL(request.url);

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
