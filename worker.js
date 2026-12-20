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
        const userId = String(body.userId || "").trim();
        const chatIds = Array.isArray(body.chatIds) ? body.chatIds : [];

        if (!env.BOT_TOKEN) {
          return new Response(JSON.stringify({ ok: false, error: "BOT_TOKEN missing" }), {
            status: 500,
            headers: { "Content-Type": "application/json" }
          });
        }
        if (!userId || chatIds.length === 0) {
          return new Response(JSON.stringify({ ok: false, error: "Missing userId or chatIds" }), {
            status: 400,
            headers: { "Content-Type": "application/json" }
          });
        }

        const results = [];
        for (const rawId of chatIds) {
          const chatId = String(rawId || "").trim();
          if (!chatId) continue;

          const apiUrl = `https://api.telegram.org/bot${env.BOT_TOKEN}/getChatMember?chat_id=${encodeURIComponent(chatId)}&user_id=${encodeURIComponent(userId)}`;
          const res = await fetch(apiUrl);
          const data = await res.json();

          const status = data?.ok ? data.result?.status : "error";
          const joined = ["member", "administrator", "creator"].includes(status);
          results.push({ chatId, status, joined });
        }

        const allJoined = results.length > 0 && results.every((r) => r.joined);
        return new Response(JSON.stringify({ ok: allJoined, results }), {
          status: 200,
          headers: { "Content-Type": "application/json" }
        });
      } catch (err) {
        return new Response(JSON.stringify({ ok: false, error: "Verify failed" }), {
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
