const TaskFlexStore = {
  KEY: "taskflex_app_v2",
  BOT_USERNAME: "taskflex_bd_bot",
  API_BASE: "https://task-flex.smttamjid.workers.dev",

  buildRefLink(tgId) {
    const cleanId = String(tgId || "").trim();
    return `https://t.me/${this.BOT_USERNAME}/app?startapp=${cleanId}`;
  },

  getTelegramUser() {
    try {
      const tgUser = window.Telegram?.WebApp?.initDataUnsafe?.user;
      if (tgUser && tgUser.id) {
        const fullName = [tgUser.first_name, tgUser.last_name].filter(Boolean).join(" ").trim();
        const initials = (fullName || tgUser.username || "TF")
          .split(/\s+/)
          .slice(0, 2)
          .map((s) => s[0])
          .join("")
          .toUpperCase();
        return {
          tgId: String(tgUser.id),
          name: fullName || `User ${tgUser.id}`,
          username: tgUser.username ? `@${tgUser.username}` : "",
          avatarText: initials || "TF"
        };
      }
    } catch (_) {}
    return null;
  },

  defaults() {
    const tg = this.getTelegramUser();
    const tgId = tg?.tgId || "5421918940";
    return {
      user: {
        name: tg?.name || "TB Tamjid",
        username: tg?.username || "@tbtamjid",
        avatarText: tg?.avatarText || "TB",
        tgId,
        userId: "#6110",
        referredBy: "5154141584",
        joinedDate: "05 Dec 2026, 10:43 PM",
        active: true,
        channelVerified: false,
        refLink: this.buildRefLink(tgId)
      },
      balances: {
        main: 0.00,
        refer: 0.00,
        deposit: 0.00,
        job: 0.00,
        hold: 0.00,
        totalIncome: 0.00,
        totalWithdraw: 0.00,
        totalDeposit: 0.00,
        yesterdayIncome: 0.00,
        sevenDayIncome: 0.00,
        thirtyDayIncome: 0.00
      },
      settings: {
        brandName: "Task Flex",
        botUsername: this.BOT_USERNAME,
        notice: "Task Flex-এ ছোট ছোট কাজ সম্পন্ন করে ইনকাম করুন এবং ১০০% নিশ্চিত পেমেন্ট নিন! একদম ফ্রি মেম্বারশিপ — কোনো অ্যাক্টিভেশন ফি নেই।",
        channelName: "Task Flex Official Channel & Group",
        channelUrl: "https://t.me/taskflex_bd_bot",
        groupUrl: "https://t.me/taskflex_bd_bot",
        gen1Bonus: 15.00,
        gen2Bonus: 10.00,
        gen3Bonus: 5.00,
        supportNumber: "WhatsApp / Telegram Support"
      },
      dailyTasks: [
        { id: 1, title: "Daily Task 1", reward: 3.00, desc: "নির্দেশনা অনুযায়ী ডেইলি টাস্ক ১ সম্পন্ন করে প্রুফ দিন।" },
        { id: 2, title: "Daily Task 2", reward: 3.00, desc: "নির্দেশনা অনুযায়ী ডেইলি টাস্ক ২ সম্পন্ন করে প্রুফ দিন।" },
        { id: 3, title: "Daily Task 3", reward: 3.00, desc: "নির্দেশনা অনুযায়ী ডেইলি টাস্ক ৩ সম্পন্ন করে প্রুফ দিন।" }
      ],
      microJobs: [
        { id: 101, level: "Free Member", title: "বটে জয়েন ও ভেরিফাই", reward: 0.50, desc: "বটে জয়েন করে স্ক্রিনশট/ইউজারনেম প্রুফ দিন।" },
        { id: 102, level: "Free Member", title: "অ্যাপ রিভিউ ও রেটিং", reward: 2.50, desc: "৫ স্টার রেটিং দিয়ে কমেন্টের প্রুফ সাবমিট করুন।" }
      ],
      socialTasks: [
        { id: 201, badge: "Pinned", title: "টেলিগ্রাম চ্যানেল জয়েন", reward: 0.20, slotsUsed: 495, slotsTotal: 1000, desc: "টেলিগ্রাম চ্যানেলে জয়েন করে আপনার ইউজারনেম দিন।" },
        { id: 202, badge: "Pinned", title: "টেলিগ্রাম চ্যানেল জয়েন", reward: 0.20, slotsUsed: 1326, slotsTotal: 2000, desc: "চ্যানেলে জয়েন করে মিউট না করে থাকুন এবং প্রুফ দিন।" },
        { id: 203, badge: "Pinned", title: "টেলিগ্রাম চ্যানেল জয়েন", reward: 0.20, slotsUsed: 1745, slotsTotal: 2000, desc: "চ্যানেলে জয়েন করে প্রুফ সাবমিট করুন।" },
        { id: 204, badge: "Pinned", title: "টেলিগ্রাম চ্যানেল জয়েন", reward: 0.25, slotsUsed: 76, slotsTotal: 300, desc: "চ্যানেলে জয়েন করে প্রুফ দিন।" },
        { id: 205, badge: "Pinned", title: "টেলিগ্রাম চ্যানেল জয়েন", reward: 0.20, slotsUsed: 231, slotsTotal: 240, desc: "চ্যানেলে জয়েন করে প্রুফ দিন।" }
      ],
      generalTasks: [
        { id: 301, cat: "typing", title: "টাইপিং জব", reward: 5.00, desc: "উপরের নমুনা শব্দগুলো দেখে লিখতে পারেন অথবা নিজের পছন্দমতো সঠিক শব্দ বা বাক্য (কমপক্ষে ৩ অক্ষরের) টাইপ করুন।" },
        { id: 302, cat: "quiz", title: "কুইজ জব", reward: 4.00, desc: "সঠিক কুইজের উত্তর দিয়ে সাবমিট করুন।" },
        { id: 303, cat: "watch", title: "আড্ডা আর্ন", reward: 2.00, desc: "নির্ধারিত সময় লাইভ/কন্টেন্টে যুক্ত থেকে প্রুফ দিন।" },
        { id: 304, cat: "ad", title: "বিজ্ঞাপন", reward: 1.50, desc: "বিজ্ঞাপন দেখে নির্ধারিত কোড বা প্রুফ দিন।" },
        { id: 305, cat: "sponsor", title: "স্পন্সর অ্যাড", reward: 2.00, desc: "স্পন্সর লিংকে ভিজিট করে প্রুফ সাবমিট করুন।" },
        { id: 306, cat: "gmail", title: "জিমেইল সেল", reward: 25.00, desc: "ফ্রেশ Gmail আইডি ও তথ্য সাবমিট করুন।" },
        { id: 307, cat: "video", title: "ভিডিও তৈরি", reward: 15.00, desc: "শর্ট ভিডিও তৈরি করে লিংক/প্রুফ দিন।" }
      ],
      referrals: {
        gen1Count: 0, gen1Active: 0,
        gen2Count: 0, gen2Active: 0,
        gen3Count: 0, gen3Active: 0,
        list: []
      },
      submissions: [],
      withdrawals: [],
      deposits: []
    };
  },

  getRefLink(data) {
    const tgId = data?.user?.tgId || this.defaults().user.tgId;
    return this.buildRefLink(tgId);
  },

  recordReferral(memberName, memberTgId, generation = 1, active = true) {
    const data = this.load();
    const gen = [1, 2, 3].includes(Number(generation)) ? Number(generation) : 1;
    const bonusMap = {
      1: Number(data.settings.gen1Bonus || 0),
      2: Number(data.settings.gen2Bonus || 0),
      3: Number(data.settings.gen3Bonus || 0)
    };
    const bonus = bonusMap[gen];

    data.referrals[`gen${gen}Count`] = Number(data.referrals[`gen${gen}Count`] || 0) + 1;
    if (active) {
      data.referrals[`gen${gen}Active`] = Number(data.referrals[`gen${gen}Active`] || 0) + 1;
    }
    data.referrals.list.unshift({
      name: memberName,
      tgId: String(memberTgId || ""),
      generation: gen,
      bonus,
      active: Boolean(active),
      date: new Date().toLocaleString()
    });

    data.balances.refer = Number(data.balances.refer || 0) + bonus;
    data.balances.main = Number(data.balances.main || 0) + bonus;
    data.balances.totalIncome = Number(data.balances.totalIncome || 0) + bonus;
    this.save(data, true);
    return data;
  },

  load() {
    try {
      const tg = this.getTelegramUser();
      const raw = localStorage.getItem(this.KEY);
      if (!raw) {
        const d = this.defaults();
        this.save(d, false);
        return d;
      }
      const parsed = JSON.parse(raw);
      const defs = this.defaults();
      parsed.user = {
        ...defs.user,
        ...(parsed.user || {}),
        ...(tg ? {
          tgId: tg.tgId,
          name: tg.name,
          username: tg.username || parsed.user?.username || "",
          avatarText: tg.avatarText
        } : {})
      };
      parsed.settings = { ...defs.settings, ...(parsed.settings || {}) };
      parsed.balances = { ...defs.balances, ...(parsed.balances || {}) };
      parsed.user.refLink = this.buildRefLink(parsed.user.tgId);
      return parsed;
    } catch (e) {
      return this.defaults();
    }
  },

  save(data, syncRemote = false) {
    if (!data) return;
    if (data.user) {
      data.user.refLink = this.buildRefLink(data.user.tgId);
    }
    try {
      localStorage.setItem(this.KEY, JSON.stringify(data));
    } catch (_) {}
    if (syncRemote) {
      this.syncToServer(data).catch(() => {});
    }
  },

  async syncToServer(data = null) {
    const current = data || this.load();
    const uid = String(current?.user?.tgId || "").trim();
    if (!uid) return null;
    const payload = {
      user: {
        id: uid,
        tgId: uid,
        name: current.user?.name || `User ${uid}`,
        username: current.user?.username || "",
        avatarText: current.user?.avatarText || "TF",
        balance: Number(current.balances?.main ?? 0),
        balances: { ...(current.balances || {}) }
      }
    };
    const res = await fetch(`${this.API_BASE}/api/sync`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    if (!res.ok) return null;
    return res.json();
  },

  async pullFromServer() {
    const current = this.load();
    const uid = String(current?.user?.tgId || "").trim();
    if (!uid) return current;
    try {
      const res = await fetch(`${this.API_BASE}/api/state?userId=${encodeURIComponent(uid)}`, { cache: "no-store" });
      if (!res.ok) return current;
      const data = await res.json();
      if (data?.ok && data.user) {
        const rawServerBal = data.user.balance ?? data.user.balances?.main;
        const serverBal = Number(rawServerBal ?? 0);
        const localBal = Number(current.balances.main ?? 0);
        const finalBal = (serverBal === 0 && localBal > 0) ? localBal : serverBal;

        current.balances = {
          ...current.balances,
          ...(data.user.balances || {}),
          main: finalBal
        };
        if (data.settings && typeof data.settings === "object") {
          current.settings = { ...current.settings, ...data.settings };
        }
        this.save(current, false);
      }
    } catch (_) {}
    return current;
  },

  async recordSpinReward(reward = 1) {
    const current = this.load();
    const uid = String(current?.user?.tgId || "").trim();
    const safeReward = Number(reward) > 0 ? Number(Number(reward).toFixed(2)) : 1;

    try {
      const res = await fetch(`${this.API_BASE}/api/spin`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: uid,
          reward: safeReward,
          name: current.user?.name,
          username: current.user?.username,
          avatarText: current.user?.avatarText,
          user: {
            id: uid,
            tgId: uid,
            name: current.user?.name,
            username: current.user?.username,
            avatarText: current.user?.avatarText,
            balances: current.balances
          }
        })
      });
      const json = await res.json();
      if (res.ok && json?.ok) {
        const nextBal = Number(json.balance ?? (Number(current.balances.main || 0) + safeReward));
        current.balances.main = nextBal;
        current.balances.totalIncome = Number(json.user?.balances?.totalIncome ?? (Number(current.balances.totalIncome || 0) + safeReward));
        this.save(current, false);
        return current;
      }
    } catch (_) {}

    current.balances.main = Number((Number(current.balances.main || 0) + safeReward).toFixed(2));
    current.balances.totalIncome = Number((Number(current.balances.totalIncome || 0) + safeReward).toFixed(2));
    this.save(current, true);
    return current;
  },

  reset() {
    const d = this.defaults();
    this.save(d, false);
    return d;
  }
};
