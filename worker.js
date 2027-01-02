const ALLOWED_SPIN_REWARDS = new Set([0.2, 0.25, 0.5, 1, 2, 3]);
const SPIN_COOLDOWN_MS = 2000;

const DEFAULT_REQUIRED_VALID_REFERRALS = 7;
const DEFAULT_VALID_REF_TASK_THRESHOLD = 5;
const ALLOWED_METHODS = new Set(["bKash", "Nagad", "Mobile Recharge"]);

const DEFAULT_JOIN_CHANNELS = [
  { id: "ch_1", title: "অফিশিয়াল চ্যানেল ১", chatId: "", url: "" },
  { id: "ch_2", title: "অফিশিয়াল গ্রুপ ২", chatId: "", url: "" }
];

const DEFAULT_BANNERS = [
  { title: "Task Flex-এ স্বাগতম", tag: "ফ্রি", image: "" },
  { title: "প্রতি রেফারে ইনস্ট্যান্ট বোনাস", tag: "রেফার", image: "" },
  { title: "মিশন, জব ও ডেইলি টাস্ক", tag: "আয়", image: "" }
];

const DEFAULT_TASK_RATES = {
  tasks: 1,
  microJobs: 2,
  ads: 0.5,
  leaderboard: 10,
  targetBonus: 5,
  dailyMission: 2,
  game: 1,
  sponsorAds: 1,
  gmailSell: 15,
  facebookSell: 20,
  instagramSell: 20
};

const WITHDRAW_TIERS = {
  30:   { fee: 5,  maxCount: 3 },
  50:   { fee: 5,  maxCount: 3 },
  100:  { fee: 5,  maxCount: 5 },
  150:  { fee: 10, maxCount: null },
  200:  { fee: 10, maxCount: null },
  250:  { fee: 15, maxCount: null },
  300:  { fee: 15, maxCount: null },
  400:  { fee: 20, maxCount: null },
  500:  { fee: 25, maxCount: null },
  700:  { fee: 35, maxCount: null },
  800:  { fee: 40, maxCount: null },
  1000: { fee: 50, maxCount: null }
};

function normalizeJoinChannels(rawList) {
  const list = Array.isArray(rawList) ? rawList : [];
  const cleaned = [];
  for (let i = 0; i < list.length; i++) {
    const item = list[i];
    if (!item || typeof item !== "object") continue;
    const chatId = String(item.chatId || "").trim();
    const url = String(item.url || "").trim();
    const title = String(item.title || `চ্যানেল ${i + 1}`).trim();
    const id = String(item.id || `ch_${i + 1}_${Date.now().toString(36)}`).trim();
    if (!chatId && !url && list.length > 2) continue;
    cleaned.push({ id, title, chatId, url });
  }
  return cleaned;
}

function normalizeBanners(rawList) {
  const list = Array.isArray(rawList) ? rawList : [];
  const cleaned = [];
  for (let i = 0; i < list.length; i++) {
    const item = list[i];
    if (typeof item === "string") {
      const image = item.trim();
      if (image) cleaned.push({ title: `ব্যানার ${i + 1}`, tag: "LIVE", image });
      continue;
    }
    if (!item || typeof item !== "object") continue;
    const image = String(item.image || item.url || "").trim();
    const title = String(item.title || `ব্যানার ${i + 1}`).trim();
    const tag = String(item.tag || "OFFER").trim();
    if (!image && !title) continue;
    cleaned.push({ title, tag, image });
  }
  return cleaned;
}

async function loadAdminAsset(request, url, env) {
  if (!env.ASSETS) return null;
  if (request.method !== "GET" && request.method !== "HEAD") return null;

  const candidates = ["/admin", "/admin.html"];
  for (const path of candidates) {
    let target = new URL(path, url.origin);
    const seen = new Set();

    for (let hop = 0; hop < 4; hop++) {
      if (seen.has(target.pathname)) break;
      seen.add(target.pathname);

      const res = await env.ASSETS.fetch(new Request(target.toString(), { method: "GET" }));

      if (res.status >= 300 && res.status < 400) {
        const loc = res.headers.get("Location");
        if (!loc) break;
        target = new URL(loc, target);
        continue;
      }

      if (res.status === 200) {
        const headers = new Headers(res.headers);
        headers.set("Cache-Control", "no-store");
        return new Response(res.body, { status: 200, headers });
      }

      break;
    }
  }
  return null;
}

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
      let state = { users: [], withdrawals: [], dailyTasks: [], settings: {}, messages: [], giftCodes: {}, banners: [] };
      if (raw) {
        try { state = { ...state, ...JSON.parse(raw) }; } catch (_) {}
      }
      state.users = Array.isArray(state.users) ? state.users : [];
      state.withdrawals = Array.isArray(state.withdrawals) ? state.withdrawals : [];
      state.dailyTasks = Array.isArray(state.dailyTasks) ? state.dailyTasks : [];
      state.messages = Array.isArray(state.messages) ? state.messages : [];
      state.giftCodes = state.giftCodes && typeof state.giftCodes === "object" ? state.giftCodes : {};
      state.settings = state.settings && typeof state.settings === "object" ? state.settings : {};
      if (typeof state.settings.referBonus !== "number") state.settings.referBonus = 3;
      if (typeof state.settings.withdrawCommissionPct !== "number") state.settings.withdrawCommissionPct = 5;
      if (typeof state.settings.requiredValidReferrals !== "number") state.settings.requiredValidReferrals = DEFAULT_REQUIRED_VALID_REFERRALS;
      if (typeof state.settings.validRefTaskThreshold !== "number") state.settings.validRefTaskThreshold = DEFAULT_VALID_REF_TASK_THRESHOLD;
      if (typeof state.settings.joinGateEnabled !== "boolean") state.settings.joinGateEnabled = true;
      state.settings.joinChannels = Array.isArray(state.settings.joinChannels)
        ? normalizeJoinChannels(state.settings.joinChannels)
        : DEFAULT_JOIN_CHANNELS.map((c) => ({ ...c }));
      state.settings.taskRates = {
        ...DEFAULT_TASK_RATES,
        ...(state.settings.taskRates && typeof state.settings.taskRates === "object" ? state.settings.taskRates : {})
      };

      const rawBanners = Array.isArray(state.banners) && state.banners.length
        ? state.banners
        : (Array.isArray(state.settings.banners) ? state.settings.banners : []);
      const normalizedBanners = normalizeBanners(rawBanners);
      state.banners = normalizedBanners.length ? normalizedBanners : DEFAULT_BANNERS.map((b) => ({ ...b }));
      state.settings.banners = state.banners;

      return state;
    };

    const recomputeValidReferrals = (state, threshold) => {
      const reqTasks = Math.max(1, Number(threshold || DEFAULT_VALID_REF_TASK_THRESHOLD));
      const userMap = new Map(state.users.map((u) => [String(u.id), u]));

      for (const user of state.users) {
        const members = Array.isArray(user.referMembers) ? user.referMembers : [];
        let validCount = 0;
        user.referMembers = members.map((m) => {
          const child = userMap.get(String(m.id));
          const tasks = Math.max(Number(m.completedTasks || 0), Number(child?.completedTasksCount || 0));
          const valid = tasks >= reqTasks;
          if (valid) validCount++;
          return { ...m, completedTasks: tasks, valid };
        });
        user.validReferralsCount = validCount;
        user.referralsCount = Math.max(user.referMembers.length, Number(user.referralsCount || 0));
      }
    };

    const normalizeUser = (existing, incoming, { allowIncomingBalance = false, threshold = DEFAULT_VALID_REF_TASK_THRESHOLD } = {}) => {
      const base = existing || {};
      const u = incoming || {};
      const id = String(u.id || base.id || "");
      const name =
        u.name ||
        [u.first_name, u.last_name].filter(Boolean).join(" ") ||
        u.username ||
        base.name ||
        `User ${id}`;

      const referMembers = Array.isArray(base.referMembers) ? base.referMembers : [];
      const referralsCount = Math.max(referMembers.length, Number(base.referralsCount ?? u.referralsCount ?? 0));
      const validReferralsCount = referMembers.length > 0
        ? referMembers.filter((m) => Number(m.completedTasks || 0) >= threshold).length
        : Number(base.validReferralsCount ?? 0);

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

      const nowIso = new Date().toISOString();
      return {
        ...base,
        ...u,
        id,
        name,
        username: u.username ?? base.username ?? "",
        createdAt: base.createdAt || nowIso,
        referredBy: String(base.referredBy || u.referredBy || "").trim(),
        referBonusClaimed: Boolean(base.referBonusClaimed ?? false),
        referMembers,
        completedTasksCount: Number(base.completedTasksCount ?? 0),
        withdrawTierCounts: base.withdrawTierCounts && typeof base.withdrawTierCounts === "object" ? base.withdrawTierCounts : {},
        claimedGiftCodes: Array.isArray(base.claimedGiftCodes) ? base.claimedGiftCodes : [],
        balance,
        balances: mergedBalances,
        banned: Boolean(base.banned ?? u.banned ?? false),
        bannedAds: Boolean(base.bannedAds ?? u.bannedAds ?? false),
        referralsCount,
        validReferralsCount,
        inbox: Array.isArray(base.inbox) ? base.inbox : (Array.isArray(u.inbox) ? u.inbox : [])
      };
    };

    const syncReferrerValidCount = (state, referrerId, childId, childTasksCount) => {
      if (!referrerId) return;
      const refIdx = state.users.findIndex((u) => String(u.id) === String(referrerId));
      if (refIdx < 0) return;
      const threshold = Number(state.settings?.validRefTaskThreshold ?? DEFAULT_VALID_REF_TASK_THRESHOLD);
      const refUser = normalizeUser(state.users[refIdx], { id: referrerId }, { threshold });

      refUser.referMembers = (refUser.referMembers || []).map((m) => {
        if (String(m.id) !== String(childId)) return m;
        const tasks = Math.max(Number(m.completedTasks || 0), Number(childTasksCount || 0));
        return { ...m, completedTasks: tasks, valid: tasks >= threshold };
      });
      refUser.validReferralsCount = refUser.referMembers.filter((m) => Number(m.completedTasks || 0) >= threshold).length;
      refUser.referralsCount = Math.max(refUser.referMembers.length, Number(refUser.referralsCount || 0));
      state.users[refIdx] = refUser;
    };

    const applyReferralRegister = (state, uid, referredByRaw, userMeta = {}) => {
      const refBy = String(referredByRaw || "").trim();
      if (!refBy || refBy === uid) return { credited: false };
      const threshold = Number(state.settings?.validRefTaskThreshold ?? DEFAULT_VALID_REF_TASK_THRESHOLD);

      let userIdx = state.users.findIndex((u) => String(u.id) === uid);
      let user = userIdx >= 0
        ? normalizeUser(state.users[userIdx], userMeta, { threshold })
        : normalizeUser(null, { id: uid, ...userMeta }, { allowIncomingBalance: false, threshold });

      if (user.referredBy || user.referBonusClaimed) {
        if (userIdx >= 0) state.users[userIdx] = user;
        return { credited: false };
      }

      let refIdx = state.users.findIndex((u) => String(u.id) === refBy);
      let referrer = refIdx >= 0
        ? normalizeUser(state.users[refIdx], { id: refBy }, { threshold })
        : normalizeUser(null, { id: refBy, name: `User ${refBy}` }, { threshold });

      const bonus = roundMoney(state.settings?.referBonus ?? 3);

      referrer.balance = roundMoney(Number(referrer.balance || 0) + bonus);
      referrer.balances = {
        ...(referrer.balances || {}),
        main: referrer.balance,
        refer: roundMoney(Number(referrer.balances?.refer ?? 0) + bonus),
        totalIncome: roundMoney(Number(referrer.balances?.totalIncome ?? 0) + bonus)
      };

      const filteredMembers = (referrer.referMembers || []).filter((m) => String(m.id) !== uid);
      referrer.referMembers = [
        {
          id: uid,
          name: user.name,
          username: user.username || "",
          bonus,
          completedTasks: Number(user.completedTasksCount || 0),
          valid: Number(user.completedTasksCount || 0) >= threshold,
          joinedAt: new Date().toISOString()
        },
        ...filteredMembers
      ].slice(0, 200);
      referrer.referralsCount = referrer.referMembers.length;
      referrer.validReferralsCount = referrer.referMembers.filter((m) => Number(m.completedTasks || 0) >= threshold).length;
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

    const normalizedPath = url.pathname.replace(/\/+$/, "") || "/";
    if (normalizedPath === "/admin" || normalizedPath === "/admin.html") {
      const adminAsset = await loadAdminAsset(request, url, env);
      if (adminAsset) return adminAsset;
    }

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
        const myWithdrawals = state.withdrawals.filter((w) => String(w.userId) === uid).slice(0, 25);
        return jsonResponse({
          ok: true,
          user,
          inbox,
          withdrawals: myWithdrawals,
          unreadCount: inbox.filter((m) => !m.read).length,
          settings: state.settings,
          banners: state.banners,
          dailyTasks: state.dailyTasks
        });
      }
      if (!isAdmin()) return deny();
      return jsonResponse(state);
    }

    if (url.pathname === "/api/gift/redeem" && request.method === "POST") {
      try {
        const body = await request.json();
        const uid = String(body.userId || "").trim();
        const code = String(body.code || "").trim().toUpperCase();
        if (!uid || !code) return jsonResponse({ ok: false, error: "userId ও code প্রয়োজন" }, 400);

        const state = await getState();
        const idx = state.users.findIndex((u) => String(u.id) === uid);
        const user = idx >= 0
          ? normalizeUser(state.users[idx], { id: uid })
          : normalizeUser(null, { id: uid, name: `User ${uid}` });

        if (user.claimedGiftCodes.includes(code)) {
          return jsonResponse({ ok: false, error: "এই কোডটি আপনি ইতিমধ্যে ক্লেইম করেছেন!" }, 400);
        }

        const existingCode = state.giftCodes[code];
        if (!existingCode) {
          return jsonResponse({ ok: false, error: "ভুল গিফট কোড!" }, 400);
        }
        if (existingCode.claimedBy.length >= (existingCode.maxClaims || 10)) {
          return jsonResponse({ ok: false, error: "এই গিফট কোডের লিমিট শেষ হয়ে গেছে!" }, 400);
        }

        const reward = roundMoney(existingCode.reward || 5);
        existingCode.claimedBy.push(uid);
        state.giftCodes[code] = existingCode;

        user.claimedGiftCodes.push(code);
        user.balance = roundMoney(Number(user.balance || 0) + reward);
        user.balances = {
          ...(user.balances || {}),
          main: user.balance,
          totalIncome: roundMoney(Number(user.balances?.totalIncome ?? 0) + reward)
        };
        user.updatedAt = Date.now();
        if (idx >= 0) state.users[idx] = user;
        else state.users.push(user);

        await saveState(state);
        return jsonResponse({ ok: true, reward, balance: user.balance, claims: existingCode.claimedBy.length });
      } catch (err) {
        return jsonResponse({ ok: false, error: "Gift redeem failed" }, 400);
      }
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

    if (url.pathname === "/api/task/complete" && request.method === "POST") {
      try {
        const body = await request.json();
        const uid = String(body.userId || "").trim();
        if (!uid) return jsonResponse({ ok: false, error: "userId required" }, 400);

        const state = await getState();
        const idx = state.users.findIndex((u) => String(u.id) === uid);
        const user = idx >= 0
          ? normalizeUser(state.users[idx], { id: uid })
          : normalizeUser(null, { id: uid, name: body.name || `User ${uid}` });

        const rateKey = String(body.type || "tasks");
        const rateReward = body.creditRate === true
          ? roundMoney(state.settings?.taskRates?.[rateKey] ?? 0)
          : 0;

        user.completedTasksCount = Number(user.completedTasksCount || 0) + 1;
        if (rateReward > 0) {
          user.balance = roundMoney(Number(user.balance || 0) + rateReward);
          user.balances = {
            ...(user.balances || {}),
            main: user.balance,
            totalIncome: roundMoney(Number(user.balances?.totalIncome ?? 0) + rateReward)
          };
        }
        user.updatedAt = Date.now();
        if (idx >= 0) state.users[idx] = user;
        else state.users.push(user);

        if (user.referredBy) {
          syncReferrerValidCount(state, user.referredBy, uid, user.completedTasksCount);
        }

        await saveState(state);
        return jsonResponse({ ok: true, completedTasksCount: user.completedTasksCount, reward: rateReward, balance: user.balance });
      } catch (err) {
        return jsonResponse({ ok: false, error: "Task count failed" }, 400);
      }
    }

    if (url.pathname === "/api/withdraw" && request.method === "POST") {
      try {
        const body = await request.json();
        const uid = String(body.userId || "").trim();
        const amount = Number(body.amount);
        const method = String(body.method || "bKash").trim();
        const account = String(body.account || "").trim();

        if (!uid || !account || !ALLOWED_METHODS.has(method) || !Object.prototype.hasOwnProperty.call(WITHDRAW_TIERS, amount)) {
          return jsonResponse({ ok: false, error: "অবৈধ উইথড্র পরিমাণ, মেথড বা নম্বর!" }, 400);
        }

        const tier = WITHDRAW_TIERS[amount];
        const state = await getState();
        const idx = state.users.findIndex((u) => String(u.id) === uid);
        if (idx < 0) return jsonResponse({ ok: false, error: "User not found" }, 404);

        const user = normalizeUser(state.users[idx], { id: uid });
        if (user.banned) return jsonResponse({ ok: false, error: "Account banned" }, 403);

        const reqValidRefs = Number(state.settings?.requiredValidReferrals ?? DEFAULT_REQUIRED_VALID_REFERRALS);
        const validRefs = Number(user.validReferralsCount || 0);
        if (validRefs < reqValidRefs) {
          const shortRefs = reqValidRefs - validRefs;
          return jsonResponse({
            ok: false,
            error: `আপনার বৈধ রেফার প্রয়োজন ${reqValidRefs}টি, বর্তমানে আছে ${validRefs}টি, আরও ${shortRefs}টি প্রয়োজন।`
          }, 400);
        }

        const tierKey = String(amount);
        const usedCount = Number(user.withdrawTierCounts?.[tierKey] || 0);
        if (tier.maxCount !== null && usedCount >= tier.maxCount) {
          return jsonResponse({
            ok: false,
            error: `৳${amount} সর্বোচ্চ ${tier.maxCount} বার করা যাবে।`
          }, 400);
        }

        const fee = roundMoney(tier.fee);
        const totalDeduct = roundMoney(amount + fee);
        if (Number(user.balance || 0) < totalDeduct) {
          return jsonResponse({
            ok: false,
            error: `ব্যালেন্স অপর্যাপ্ত! মোট ৳${totalDeduct} লাগবে।`
          }, 400);
        }

        const nextUserBal = roundMoney(Number(user.balance) - totalDeduct);
        user.balance = nextUserBal;
        user.balances = {
          ...(user.balances || {}),
          main: nextUserBal,
          totalWithdraw: roundMoney(Number(user.balances?.totalWithdraw ?? 0) + amount)
        };
        user.withdrawTierCounts = {
          ...(user.withdrawTierCounts || {}),
          [tierKey]: usedCount + 1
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
          fee,
          totalDeduct,
          referredBy: user.referredBy || null,
          commission: commissionCredited,
          status: "pending",
          createdAt: new Date().toISOString()
        };
        state.withdrawals.unshift(record);

        await saveState(state);
        return jsonResponse({ ok: true, balance: nextUserBal, fee, commission: commissionCredited, withdrawal: record });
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
        const safeReward = ALLOWED_SPIN_REWARDS.has(rawReward) ? roundMoney(rawReward) : roundMoney(current.settings?.taskRates?.game ?? 0.2);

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
            current.users[idx].updatedAt = Date.now();
          } else {
            current.users.push(normalizeUser(null, { ...safeIncomingUser, balance: 0 }, { allowIncomingBalance: true }));
          }

          if (safeIncomingUser.referredBy) {
            applyReferralRegister(current, uid, safeIncomingUser.referredBy, safeIncomingUser);
          }
        }

        await saveState(current);
        return jsonResponse({ ok: true });
      } catch (err) {
        return jsonResponse({ ok: false, error: "Sync failed", detail: String(err?.message || err) }, 400);
      }
    }

    if (url.pathname.startsWith("/api/admin/") && !isAdmin()) return deny();

    if (url.pathname === "/api/admin/withdraw-action" && request.method === "POST") {
      try {
        const body = await request.json();
        const withdrawId = String(body.id || "").trim();
        const decision = String(body.decision || "").trim();
        const note = String(body.note || "").trim();

        if (!withdrawId || !["approve", "reject"].includes(decision)) {
          return jsonResponse({ ok: false, error: "Invalid withdraw action" }, 400);
        }

        const state = await getState();
        const wIdx = state.withdrawals.findIndex((w) => String(w.id) === withdrawId);
        if (wIdx < 0) return jsonResponse({ ok: false, error: "Withdrawal not found" }, 404);

        const wd = state.withdrawals[wIdx];
        if (wd.status !== "pending") {
          return jsonResponse({ ok: false, error: `Already ${wd.status}` }, 400);
        }

        const uIdx = state.users.findIndex((u) => String(u.id) === String(wd.userId));
        const msg = {
          id: "msg_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6),
          title: decision === "approve" ? "✅ উইথড্র অনুমোদিত হয়েছে" : "❌ উইথড্র বাতিল হয়েছে",
          text: decision === "approve"
            ? `আপনার উইথড্র রিকোয়েস্ট (৳${wd.amount}, ${wd.method} - ${wd.account}) অ্যাপ্রুভ করা হয়েছে। খুব শীঘ্রই টাকা দেওয়া হবে।`
            : (note || `আপনার ৳${wd.amount} উইথড্র বাতিল হয়েছে এবং ব্যালেন্স ফেরত দেওয়া হয়েছে।`),
          type: decision === "approve" ? "success" : "warning",
          read: false,
          createdAt: new Date().toISOString()
        };

        if (decision === "approve") {
          wd.status = "approved";
          wd.updatedAt = new Date().toISOString();
          if (uIdx >= 0) {
            const u = normalizeUser(state.users[uIdx], { id: wd.userId });
            u.inbox = [msg, ...(u.inbox || [])];
            state.users[uIdx] = u;
          }
        } else {
          wd.status = "rejected";
          wd.rejectNote = note;
          wd.updatedAt = new Date().toISOString();
          if (uIdx >= 0) {
            const u = normalizeUser(state.users[uIdx], { id: wd.userId });
            const refund = roundMoney(Number(wd.totalDeduct ?? (Number(wd.amount || 0) + Number(wd.fee || 0))));
            u.balance = roundMoney(Number(u.balance || 0) + refund);
            u.balances = {
              ...(u.balances || {}),
              main: u.balance,
              totalWithdraw: Math.max(0, roundMoney(Number(u.balances?.totalWithdraw ?? 0) - Number(wd.amount || 0)))
            };
            const tierKey = String(wd.amount);
            const counts = { ...(u.withdrawTierCounts || {}) };
            if (counts[tierKey]) counts[tierKey] = Math.max(0, Number(counts[tierKey]) - 1);
            u.withdrawTierCounts = counts;
            u.inbox = [msg, ...(u.inbox || [])];
            state.users[uIdx] = u;
          }
        }

        state.withdrawals[wIdx] = wd;
        await saveState(state);
        return jsonResponse({ ok: true, withdrawal: wd });
      } catch (err) {
        return jsonResponse({ ok: false, error: "Withdraw action failed", detail: String(err?.message || err) }, 400);
      }
    }

    if (url.pathname === "/api/admin/sync" && request.method === "POST") {
      try {
        const parsed = JSON.parse(await request.text());
        const current = await getState();
        const merged = { ...current };
        if (parsed.settings && typeof parsed.settings === "object") {
          const nextSettings = { ...parsed.settings };
          for (const key of ["referBonus", "withdrawCommissionPct", "validRefTaskThreshold", "requiredValidReferrals"]) {
            if (key in nextSettings && nextSettings[key] !== "" && nextSettings[key] !== null) {
              const num = Number(nextSettings[key]);
              if (Number.isFinite(num) && num >= 0) nextSettings[key] = num;
              else delete nextSettings[key];
            }
          }
          if ("joinGateEnabled" in nextSettings) {
            nextSettings.joinGateEnabled = Boolean(nextSettings.joinGateEnabled);
          }
          if (Array.isArray(nextSettings.joinChannels)) {
            nextSettings.joinChannels = normalizeJoinChannels(nextSettings.joinChannels);
          }
          merged.settings = {
            ...current.settings,
            ...nextSettings,
            joinChannels: Array.isArray(nextSettings.joinChannels)
              ? nextSettings.joinChannels
              : (current.settings?.joinChannels || DEFAULT_JOIN_CHANNELS),
            taskRates: {
              ...(current.settings?.taskRates || DEFAULT_TASK_RATES),
              ...(nextSettings?.taskRates || {})
            }
          };
          if (typeof merged.settings.validRefTaskThreshold === "number" && merged.settings.validRefTaskThreshold > 0) {
            recomputeValidReferrals(merged, merged.settings.validRefTaskThreshold);
          }
        }
        if (Array.isArray(parsed.banners)) {
          merged.banners = normalizeBanners(parsed.banners);
          merged.settings = { ...merged.settings, banners: merged.banners };
        } else if (Array.isArray(parsed.settings?.banners)) {
          merged.banners = normalizeBanners(parsed.settings.banners);
          merged.settings = { ...merged.settings, banners: merged.banners };
        }
        if (Array.isArray(parsed.dailyTasks)) merged.dailyTasks = parsed.dailyTasks;
        if (Array.isArray(parsed.withdrawals)) merged.withdrawals = parsed.withdrawals;
        const addCode = String(parsed.giftCodeAdd?.code || "").trim().toUpperCase();
        if (addCode) {
          merged.giftCodes[addCode] = {
            reward: roundMoney(parsed.giftCodeAdd.reward),
            maxClaims: Number(parsed.giftCodeAdd.maxClaims) || 1,
            claimedBy: merged.giftCodes[addCode]?.claimedBy || []
          };
        }
        if (parsed.giftCodeDelete) delete merged.giftCodes[String(parsed.giftCodeDelete)];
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
        const state = await getState();
        const configuredChannels = normalizeJoinChannels(state.settings?.joinChannels);
        const requestedIds = Array.isArray(body.chatIds) ? body.chatIds : [];
        const chatIds = requestedIds.length > 0
          ? requestedIds
          : configuredChannels.map((c) => c.chatId).filter(Boolean);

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
