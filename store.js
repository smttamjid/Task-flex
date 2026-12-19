const TaskFlexStore = {
  KEY: "taskflex_app_v1",
  defaults() {
    return {
      user: {
        name: "TB Tamjid",
        username: "@tbtamjid",
        avatarText: "TB",
        tgId: "5421918940",
        userId: "#6110",
        referredBy: "5154141584",
        joinedDate: "05 Dec 2026, 10:43 PM",
        active: true,
        channelVerified: false,
        refLink: "https://t.me/money_flexbot/app?startapp=5421918940"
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
        notice: "Task Flex-এ ছোট ছোট কাজ সম্পন্ন করে ইনকাম করুন এবং ১০০% নিশ্চিত পেমেন্ট নিন! একদম ফ্রি মেম্বারশিপ — কোনো অ্যাক্টিভেশন ফি নেই।",
        channelName: "Task Flex Official Channel & Group",
        channelUrl: "https://t.me/moneyflex_official",
        groupUrl: "https://t.me/moneyflex_group",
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
  load() {
    try {
      const raw = localStorage.getItem(this.KEY);
      if (!raw) {
        const d = this.defaults();
        this.save(d);
        return d;
      }
      return JSON.parse(raw);
    } catch (e) {
      return this.defaults();
    }
  },
  save(data) {
    localStorage.setItem(this.KEY, JSON.stringify(data));
  },
  reset() {
    const d = this.defaults();
    this.save(d);
    return d;
  }
};
