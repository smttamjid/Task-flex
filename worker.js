const TIERS = {30:5,50:5,70:5,100:5,120:5,150:5,200:10,300:15,350:15,400:20,500:25,700:35,800:40,1000:50};
const LIMITS = { 30: 15, 50: 15 };
const REF_BONUS = 3, COMMISSION = 0.05, TASKS_NEEDED = 5, MIN_VALID_REFS = 1;
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, x-admin-key"
};
const reply = (d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });
const fail = (error, s = 400) => reply({ ok: false, error }, s);
const money = (n) => Number(Number(n || 0).toFixed(2));

async function hmac(key, msg) {
  const k = await crypto.subtle.importKey("raw", key, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(msg)));
}
async function verifyTg(initData, token) {
  const p = new URLSearchParams(initData || "");
  const hash = p.get("hash");
  if (!hash || !token) return null;
  p.delete("hash");
  const check = [...p].map(([k, v]) => `${k}=${v}`).sort().join("\n");
  const secret = await hmac(new TextEncoder().encode("WebAppData"), token);
  const sig = [...await hmac(secret, check)].map(b => b.toString(16).padStart(2, "0")).join("");
  if (sig !== hash || Date.now() / 1000 - Number(p.get("auth_date")) > 86400) return null;
  return { user: JSON.parse(p.get("user") || "null"), ref: p.get("start_param") || "" };
}

async function getState(env) {
  let s = {};
  try { s = JSON.parse(await env.TASKFLEX_KV.get("taskflex_state")) || {}; } catch (_) {}
  for (const k of ["users", "withdrawals", "dailyTasks", "messages"]) if (!Array.isArray(s[k])) s[k] = [];
  s.settings ||= {};
  return s;
}
const saveState = (env, s) => env.TASKFLEX_KV.put("taskflex_state", JSON.stringify(s));
const findUser = (s, id) => s.users.find(u => String(u.id) === String(id));

function newUser(id, info = {}) {
  return { id, tgId: id, name: info.name || `User ${id}`, username: info.username || "", avatarText: info.avatarText || "TF",
    balance: 0, balances: { main: 0 }, referrals: [], tasksCompleted: 0, inbox: [], withdrawTierCounts: {}, joinedAt: Date.now() };
}
function touchUser(s, id, info) {
  let u = findUser(s, id);
  if (!u) { u = newUser(id, info); s.users.push(u); }
  for (const k of ["name", "username", "avatarText"]) if (info[k]) u[k] = info[k];
  return u;
}
function credit(u, amt, isRefer) {
  u.balance = money(Number(u.balance || 0) + amt);
  const b = u.balances || {};
  u.balances = { ...b, main: u.balance, totalIncome: money(Number(b.totalIncome || 0) + amt) };
  if (isRefer) u.balances.refer = money(Number(b.refer || 0) + amt);
}
function teamOf(s, uid) {
  const mine = (findUser(s, uid)?.referrals || []).map(String);
  const list = s.users
    .filter(u => String(u.id) !== uid && (String(u.referredBy) === uid || mine.includes(String(u.id))))
    .map(u => ({ id: u.id, name: u.name, tasks: Number(u.tasksCompleted || 0) }));
  return { list, total: list.length, valid: list.filter(r => r.tasks >= TASKS_NEEDED).length };
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url), path = url.pathname, post = request.method === "POST";
    if (request.method === "OPTIONS") return new Response(null, { headers: CORS });
    const isAdmin = !env.ADMIN_KEY || request.headers.get("x-admin-key") === env.ADMIN_KEY;

    try {
      if (path === "/api/verify-join") {
        if (!post) return fail("Method not allowed", 405);
        const body = await request.json();
        let userId = String(body.userId || "");
        try { userId = String(JSON.parse(new URLSearchParams(body.initData || "").get("user")).id); } catch (_) {}
        const chatIds = Array.isArray(body.chatIds) ? body.chatIds : [];
        if (!env.BOT_TOKEN) return fail("BOT_TOKEN missing", 500);
        if (!userId || !chatIds.length) return fail("Missing userId or chatIds");
        const results = [];
        for (const raw of chatIds) {
          const id = String(raw || "").trim();
          if (!id) continue;
          const res = await fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/getChatMember?chat_id=${encodeURIComponent(id)}&user_id=${encodeURIComponent(userId)}`);
          const d = await res.json();
          const status = d.ok ? d.result?.status : "error";
          results.push({ chatId: id, status, joined: ["member", "administrator", "creator"].includes(status), description: d.ok ? null : d.description });
        }
        return reply({ ok: results.length > 0 && results.every(r => r.joined), userId, results });
      }

      if (!path.startsWith("/api/")) return env.ASSETS ? env.ASSETS.fetch(request) : new Response("Not found", { status: 404 });
      if (!env.TASKFLEX_KV) return fail("TASKFLEX_KV missing", 500);
      if (path.startsWith("/api/admin/") && !isAdmin) return fail("Unauthorized", 401);
      const s = await getState(env);

      if (path === "/api/state" && !post) {
        const uid = url.searchParams.get("userId");
        if (!uid) return isAdmin ? r
