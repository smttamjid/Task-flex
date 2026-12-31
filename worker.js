<!DOCTYPE html>
<html lang="bn">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <title>Task Flex</title>
  <script src="https://telegram.org/js/telegram-web-app.js"></script>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Hind Siliguri", sans-serif; }
    :root {
      --bg: #eef2f5; --surface: #ffffff; --tile: #f4f7f9;
      --green: #0b8447; --green-dark: #066133; --green-soft: #e6f6ee;
      --red: #dc2626; --red-soft: #fef2f2; --text: #111827; --muted: #6b7280; --border: #e5e7eb;
    }
    body { background: var(--bg); color: var(--text); padding-bottom: 86px; min-height: 100vh; }
    .app-wrap { max-width: 480px; margin: 0 auto; }

    .gate-overlay { position: fixed; inset: 0; background: rgba(15, 23, 42, 0.85); display: flex; align-items: center; justify-content: center; padding: 18px; z-index: 250; }
    .gate-overlay.hidden { display: none; }
    .gate-card { background: #ffffff; border-radius: 22px; padding: 20px; width: 100%; max-width: 390px; text-align: center; box-shadow: 0 12px 32px rgba(0,0,0,0.28); }
    .gate-badge { display: inline-block; background: var(--green-soft); color: var(--green-dark); font-size: 12px; font-weight: 800; padding: 4px 12px; border-radius: 999px; margin-bottom: 10px; }
    .gate-title { font-size: 18px; font-weight: 900; margin-bottom: 6px; }
    .gate-sub { font-size: 12.5px; color: #4b5563; line-height: 1.45; margin-bottom: 14px; }
    .gate-verify-btn { width: 100%; border: none; border-radius: 12px; padding: 12px; background: var(--green); color: #ffffff; font-size: 14px; font-weight: 800; cursor: pointer; margin-top: 6px; }

    .hero-banner {
      position: relative; height: 122px;
      background: linear-gradient(180deg, rgba(0,0,0,0.12) 0%, rgba(0,0,0,0.34) 100%),
        url('data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 240"><defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="%23f59e0b"/><stop offset="50%" stop-color="%23fde047"/><stop offset="100%" stop-color="%23fb923c"/></linearGradient></defs><rect width="800" height="240" fill="url(%23sky)"/><circle cx="520" cy="82" r="44" fill="%23fef9c3"/><path d="M0 135 Q180 105 390 132 T800 120 L800 240 L0 240 Z" fill="%2315803d"/><path d="M0 165 Q230 140 500 170 T800 158 L800 240 L0 240 Z" fill="%23166534"/></svg>') center/cover no-repeat;
      padding: 12px 14px; display: flex; align-items: center; justify-content: space-between;
    }
    .profile-left { display: flex; align-items: center; gap: 10px; }
    .avatar-ring { width: 54px; height: 54px; border-radius: 50%; border: 2.5px solid #fff; background: linear-gradient(135deg, #0b8447, #059669); color: #fff; display: grid; place-items: center; font-weight: 800; font-size: 18px; cursor: pointer; }
    .user-name-txt { color: #fff; font-size: 17px; font-weight: 800; text-shadow: 0 1px 4px rgba(0,0,0,0.65); margin-bottom: 5px; }
    .bal-pill { position: relative; display: inline-flex; align-items: center; gap: 7px; background: #fff; color: #111827; padding: 4px 13px 4px 5px; border-radius: 999px; font-size: 13px; font-weight: 700; cursor: pointer; transition: transform 0.2s ease; }
    .bal-pill.pulse { transform: scale(1.1); }
    .bdt-circle { width: 22px; height: 22px; border-radius: 50%; background: var(--green); color: #fff; display: inline-grid; place-items: center; font-size: 12px; font-weight: 800; }

    .bal-float { position: fixed; left: 74px; top: 76px; z-index: 280; background: #0b8447; color: #fff; font-weight: 900; font-size: 14px; padding: 4px 10px; border-radius: 999px; pointer-events: none; animation: floatUpFade 1.15s ease forwards; }
    @keyframes floatUpFade { 0% { opacity: 0; transform: translateY(10px); } 20% { opacity: 1; } 100% { opacity: 0; transform: translateY(-34px); } }

    .top-right-group { display: flex; align-items: center; gap: 8px; }
    .top-inbox-btn { position: relative; border: none; background: #fff; color: #0b8447; border-radius: 999px; padding: 7px 11px; font-size: 12px; font-weight: 900; cursor: pointer; }
    .top-right-badge { position: relative; cursor: pointer; }
    .tf-logo { width: 50px; height: 50px; display: block; }
    .hamburger-dot { position: absolute; right: -2px; bottom: -2px; width: 20px; height: 20px; border-radius: 50%; background: var(--green); color: #fff; border: 2px solid #fff; display: grid; place-items: center; font-size: 10px; font-weight: 800; }
    .red-badge { position: absolute; top: -5px; right: -5px; min-width: 18px; height: 18px; border-radius: 999px; background: var(--red); color: #fff; border: 2px solid #fff; font-size: 10px; font-weight: 900; display: none; place-items: center; padding: 0 4px; }
    .red-badge.show { display: inline-grid; }

    .content { padding: 12px; }
    .free-strip { background: var(--surface); border: 1px solid #bbf7d0; border-radius: 16px; padding: 10px 13px; margin-bottom: 12px; display: flex; justify-content: space-between; align-items: center; font-size: 12.5px; font-weight: 800; color: var(--green-dark); }
    .notice-row { display: flex; align-items: center; gap: 9px; margin-bottom: 12px; }
    .notice-pill { background: var(--green); color: #fff; padding: 8px 13px; border-radius: 999px; font-size: 13px; font-weight: 800; white-space: nowrap; }
    .notice-box { flex: 1; background: var(--surface); border: 1px solid var(--border); border-radius: 999px; padding: 8px 13px; font-size: 13px; overflow: hidden; white-space: nowrap; }
    .marquee-txt { display: inline-block; padding-left: 100%; animation: marqueeAnim 15s linear infinite; }
    @keyframes marqueeAnim { 0% { transform: translateX(0); } 100% { transform: translateX(-100%); } }

    .panel-card, .ref-card, .item-card { background: var(--surface); border: 1px solid #e7edf2; border-radius: 18px; padding: 14px; margin-bottom: 12px; }
    .panel-top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; }
    .panel-title { font-size: 15px; font-weight: 800; display: flex; align-items: center; gap: 8px; }
    .dots-badge { width: 24px; height: 24px; border-radius: 50%; background: var(--green-soft); color: var(--green); display: grid; place-items: center; font-size: 12px; font-weight: 900; }
    .brand-tag { border: 1px solid #e5e7eb; color: var(--green); background: #fff; padding: 4px 13px; border-radius: 999px; font-size: 12px; font-weight: 800; }

    .grid-3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
    .tile-btn { position: relative; background: var(--tile); border: 1px solid #edf2f6; border-radius: 15px; padding: 14px 6px 12px; text-align: center; cursor: pointer; }
    .tile-icon { width: 44px; height: 44px; margin: 0 auto 7px; display: grid; place-items: center; font-size: 26px; }
    .tile-text { font-size: 12.5px; font-weight: 700; color: #1f2937; }

    .ref-meta { display: flex; justify-content: space-between; font-size: 12px; font-weight: 700; color: #374151; margin: 8px 0; }
    .ref-link-box { width: 100%; background: #f3f4f6; border: 1px solid #e5e7eb; border-radius: 10px; padding: 9px 10px; font-size: 12px; margin-bottom: 10px; }
    .copy-btn { width: 100%; border: none; border-radius: 11px; padding: 10px; background: var(--green); color: #fff; font-size: 13px; font-weight: 800; cursor: pointer; }

    .view { display: none; }
    .view.active { display: block; }
    .sec-bar { background: var(--surface); border: 1px solid var(--border); border-radius: 14px; padding: 11px 14px; margin-bottom: 10px; display: flex; justify-content: space-between; align-items: center; }
    .sec-title { font-size: 15px; font-weight: 800; }
    .pill-btn { background: #f3f4f6; border: 1px solid #d1d5db; border-radius: 999px; padding: 5px 12px; font-size: 12px; font-weight: 700; cursor: pointer; color: var(--text); }
    .reward-chip { background: var(--green-soft); color: var(--green-dark); font-size: 12px; font-weight: 800; padding: 4px 10px; border-radius: 999px; }
    .act-btn { width: 100%; border: none; border-radius: 10px; padding: 10px; background: var(--green); color: #fff; font-size: 13px; font-weight: 800; cursor: pointer; margin-top: 8px; }

    .game-stack { display: flex; flex-direction: column; gap: 10px; margin-bottom: 12px; }
    .game-stack.hidden { display: none; }
    .game-card-btn { width: 100%; background: var(--surface); border: 1.5px solid var(--border); border-radius: 16px; padding: 13px 14px; display: flex; align-items: center; justify-content: space-between; cursor: pointer; text-align: left; }
    .game-card-left { display: flex; align-items: center; gap: 12px; }
    .game-logo { width: 48px; height: 48px; border-radius: 14px; background: var(--tile); border: 1px solid var(--border); display: grid; place-items: center; font-size: 26px; }
    .game-card-title { font-size: 15px; font-weight: 900; }
    .game-card-sub { font-size: 12px; color: var(--muted); margin-top: 2px; }
    .game-play-pill { background: var(--green); color: #fff; font-size: 12px; font-weight: 800; padding: 6px 12px; border-radius: 999px; }
    .game-box { display: none; }
    .game-box.active { display: block; }

    .wheel-wrap { position: relative; width: 268px; height: 268px; margin: 14px auto 16px; }
    .wheel-pointer { position: absolute; top: -11px; left: 50%; transform: translateX(-50%); border-left: 12px solid transparent; border-right: 12px solid transparent; border-top: 24px solid #111827; z-index: 6; }
    .wheel-disc { width: 100%; height: 100%; border-radius: 50%; border: 6px solid var(--green-dark); background: conic-gradient(#10b981 0deg 60deg, #3b82f6 60deg 120deg, #f59e0b 120deg 180deg, #8b5cf6 180deg 240deg, #ec4899 240deg 300deg, #ef4444 300deg 360deg); transition: transform 3.2s cubic-bezier(0.17, 0.89, 0.24, 1); position: relative; }
    .wheel-label { position: absolute; left: 50%; top: 50%; color: #fff; font-size: 13px; font-weight: 900; text-shadow: 0 1px 3px rgba(0,0,0,0.75); pointer-events: none; white-space: nowrap; }
    .wheel-center { position: absolute; inset: 50%; transform: translate(-50%, -50%); width: 54px; height: 54px; border-radius: 50%; background: #fff; border: 3px solid var(--green); display: grid; place-items: center; font-weight: 900; color: var(--green-dark); z-index: 5; }

    .quiz-q { font-size: 24px; font-weight: 900; text-align: center; padding: 14px; background: var(--tile); border-radius: 14px; margin: 10px 0; }
    .quiz-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
    .quiz-opt { padding: 12px; border-radius: 12px; border: 1px solid var(--border); background: #fff; font-size: 15px; font-weight: 800; cursor: pointer; }

    .inbox-item { border-radius: 14px; padding: 12px; margin-bottom: 10px; border: 1px solid var(--border); background: #f9fafb; cursor: pointer; }
    .inbox-item.unread { background: var(--red-soft); border-color: #fca5a5; }
    .inbox-top { display: flex; justify-content: space-between; margin-bottom: 4px; }
    .inbox-dot { font-size: 11px; font-weight: 900; color: var(--red); }

    .wallet-hero { background: var(--green); color: #fff; border-radius: 18px; padding: 16px; margin-bottom: 12px; }
    .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 12px; }
    .stat-box { background: var(--surface); border: 1px solid var(--border); border-radius: 14px; padding: 12px; }
    .stat-lbl { font-size: 12px; color: var(--muted); font-weight: 700; }
    .stat-val { font-size: 16px; font-weight: 900; color: var(--green-dark); margin-top: 4px; }
    .info-row { display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #f1f5f9; font-size: 12.5px; }
    .info-row:last-child { border-bottom: none; }

    .wd-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 9px; }
    .wd-card { position: relative; background: var(--tile); border: 1.5px solid #e2e8f0; border-radius: 15px; padding: 12px 8px 10px; text-align: center; cursor: pointer; transition: transform 0.14s ease, border-color 0.14s ease, background 0.14s ease; }
    .wd-card:active { transform: scale(0.97); }
    .wd-card.selected { background: var(--green-soft); border-color: var(--green); }
    .wd-amt { font-size: 17px; font-weight: 900; color: var(--text); line-height: 1.15; }
    .wd-fee { font-size: 11px; font-weight: 700; color: var(--muted); margin-top: 3px; }
    .wd-tag { display: inline-block; margin-top: 6px; font-size: 10px; font-weight: 900; padding: 2px 7px; border-radius: 999px; }
    .wd-tag.unlimited { background: #dcfce7; color: #15803d; }
    .wd-tag.limited { background: #fef3c7; color: #b45309; }

    .method-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-bottom: 12px; }
    .method-btn { background: var(--tile); border: 1.5px solid #d1d5db; border-radius: 12px; padding: 10px 6px; font-size: 12px; font-weight: 800; color: var(--text); cursor: pointer; text-align: center; }
    .method-btn.active { background: var(--green-soft); border-color: var(--green); color: var(--green-dark); }

    .status-badge { font-size: 11px; font-weight: 800; padding: 3px 8px; border-radius: 999px; }
    .status-pending { background: #fef3c7; color: #b45309; }
    .status-approved { background: #dcfce7; color: #15803d; }
    .status-rejected { background: #fee2e2; color: #b91c1c; }

    .fab-wa { position: fixed; right: 14px; bottom: 82px; width: 50px; height: 50px; border-radius: 50%; background: #22c55e; color: #fff; border: 3px solid #fff; display: grid; place-items: center; font-size: 24px; cursor: pointer; z-index: 35; }
    .bottom-nav { position: fixed; left: 0; right: 0; bottom: 0; height: 66px; background: var(--green); border-top-left-radius: 22px; border-top-right-radius: 22px; display: grid; grid-template-columns: repeat(5, 1fr); align-items: center; padding: 4px 6px 6px; z-index: 30; }
    .nav-btn { background: none; border: none; color: rgba(255,255,255,0.86); display: flex; flex-direction: column; align-items: center; gap: 2px; font-size: 10px; font-weight: 800; cursor: pointer; }
    .nav-btn svg { width: 21px; height: 21px; }
    .nav-btn.active { color: #fff; }
    .home-fab-wrap { display: flex; flex-direction: column; align-items: center; margin-top: -26px; cursor: pointer; }
    .home-fab { width: 56px; height: 56px; border-radius: 50%; background: var(--green-dark); border: 4px solid #fff; color: #fff; display: grid; place-items: center; }
    .home-fab-lbl { color: #fff; font-size: 10px; font-weight: 800; margin-top: 2px; }

    .overlay { position: fixed; inset: 0; background: rgba(15,23,42,0.72); display: none; place-items: center; padding: 16px; z-index: 100; }
    .overlay.show { display: grid; }
    .modal-box { background: #fff; border-radius: 16px; padding: 18px; width: 100%; max-width: 380px; }
    input, textarea, select { width: 100%; background: #f9fafb; border: 1px solid #d1d5db; border-radius: 10px; padding: 10px; font-size: 13px; margin-bottom: 9px; color: #111827; }
    .toast { position: fixed; bottom: 80px; left: 50%; transform: translateX(-50%); background: #111827; color: #fff; padding: 8px 16px; border-radius: 999px; font-size: 12px; display: none; z-index: 300; }
  </style>
</head>
<body>

  <div id="joinGate" class="gate-overlay hidden">
    <div class="gate-card">
      <div class="gate-badge">🔒 Join Verification</div>
      <div class="gate-title">চ্যানেল ও গ্রুপে জয়েন করুন</div>
      <div class="gate-sub">অ্যাপ ব্যবহার করতে চ্যানেল ও গ্রুপে যুক্ত থাকুন।</div>
      <button id="gateVerifyBtn" class="gate-verify-btn" onclick="completeJoinVerify()">✅ জয়েন করেছি</button>
    </div>
  </div>

  <div id="actionModal" class="overlay">
    <div class="modal-box">
      <h3 id="mTitle" style="margin-bottom:4px;">টাস্ক</h3>
      <p id="mDesc" style="font-size:12px;color:#6b7280;margin-bottom:10px;"></p>
      <textarea id="mProof" rows="3" placeholder="প্রুফ / তথ্য লিখুন..."></textarea>
      <div style="display:flex;gap:8px;">
        <button class="pill-btn" style="flex:1;padding:10px;" onclick="closeModal()">বাতিল</button>
        <button class="copy-btn" style="flex:1;" onclick="submitAction()">সাবমিট করুন</button>
      </div>
    </div>
  </div>

  <div class="app-wrap">
    <header class="hero-banner">
      <div class="profile-left">
        <div class="avatar-ring" id="topAvatar" onclick="switchTab('profile')">TB</div>
        <div>
          <div class="user-name-txt" id="topName">TB Tamjid</div>
          <div class="bal-pill" id="balPill" onclick="switchTab('wallet')">
            <span class="bdt-circle">৳</span>
            <span id="topBal">৳0.00</span>
          </div>
        </div>
      </div>

      <div class="top-right-group">
        <button type="button" class="top-inbox-btn" onclick="switchTab('inbox')">
          📩 Inbox <span class="red-badge" id="topInboxBadge">0</span>
        </button>
        <div class="top-right-badge" onclick="switchTab('profile')">
          <svg class="tf-logo" viewBox="0 0 48 48"><circle cx="24" cy="24" r="22" fill="#0b8447" stroke="#fff" stroke-width="2.5"/><text x="24" y="31" text-anchor="middle" font-size="20" font-weight="900" fill="#fff">TF</text></svg>
          <div class="hamburger-dot">☰</div>
        </div>
      </div>
    </header>

    <main class="content">
      <section id="view-home" class="view active">
        <div class="free-strip">
          <span>✅ Free Member Access</span>
          <button class="pill-btn" style="padding:3px 10px;font-size:11px;" onclick="reopenJoinGate()">Join Gate</button>
        </div>

        <div class="notice-row">
          <div class="notice-pill">📢 নোটিশ:</div>
          <div class="notice-box"><span class="marquee-txt" id="noticeText">Task Flex-এ কাজ করে ইনকাম করুন!</span></div>
        </div>

        <div class="panel-card">
          <div class="panel-top">
            <div class="panel-title"><span class="dots-badge">:::</span><span>Quick Actions</span></div>
            <div class="brand-tag" id="brandBadge">Task Flex</div>
          </div>
          <div class="grid-3">
            <div class="tile-btn" onclick="switchTab('tasks')"><div class="tile-icon">📋</div><div class="tile-text">টাস্ক</div></div>
            <div class="tile-btn" onclick="switchTab('micro')"><div class="tile-icon">💼</div><div class="tile-text">মাইক্রো জব</div></div>
            <div class="tile-btn" onclick="openGameZone('list')"><div class="tile-icon">🎮</div><div class="tile-text">গেম জোন</div></div>
            <div class="tile-btn" onclick="openGeneralByCat('typing')"><div class="tile-icon">⌨️</div><div class="tile-text">টাইপিং জব</div></div>
            <div class="tile-btn" onclick="openGameZone('quiz')"><div class="tile-icon">🧩</div><div class="tile-text">কুইজ জব</div></div>
            <div class="tile-btn" onclick="switchTab('team')"><div class="tile-icon">🔗</div><div class="tile-text">রেফার</div></div>
            <div class="tile-btn" onclick="openGameZone('spin')"><div class="tile-icon">🎡</div><div class="tile-text">স্পিন</div></div>
            <div class="tile-btn" onclick="switchTab('wallet')"><div class="tile-icon">💸</div><div class="tile-text">উইথড্র</div></div>
            <div class="tile-btn" onclick="switchTab('inbox')"><span class="red-badge" id="tileInboxBadge">0</span><div class="tile-icon">📩</div><div class="tile-text">Inbox</div></div>
          </div>
        </div>

        <div class="ref-card">
          <div style="font-weight:800;font-size:15px;">🔗 Referral System</div>
          <div class="ref-meta">
            <span>Instant Bonus: <b id="homeRefBonus" style="color:var(--green);">৳3.00</b></span>
            <span>TG ID: <b id="homeTgId">5421918940</b></span>
          </div>
          <input id="homeRefInput" class="ref-link-box" readonly />
          <button class="copy-btn" onclick="copyRefLink()">📋 Copy Refer Link</button>
        </div>
      </section>

      <section id="view-games" class="view">
        <div class="sec-bar">
          <div class="sec-title" id="gameZoneTitle">🎮 গেম জোন</div>
          <button id="gameBackBtn" class="pill-btn" onclick="handleGameZoneBack()">← হোম</button>
        </div>
        <div id="gameStack" class="game-stack">
          <button type="button" class="game-card-btn" onclick="selectGame('spin')">
            <div class="game-card-left"><div class="game-logo">🎡</div><div><div class="game-card-title">Lucky Spin</div><div class="game-card-sub">চাকা ঘুরিয়ে রিওয়ার্ড জিতুন</div></div></div>
            <span class="game-play-pill">খেলুন →</span>
          </button>
          <button type="button" class="game-card-btn" onclick="selectGame('quiz')">
            <div class="game-card-left"><div class="game-logo">🧮</div><div><div class="game-card-title">Math Quiz</div><div class="game-card-sub">সহজ অংক মিলিয়ে বোনাস নিন</div></div></div>
            <span class="game-play-pill">খেলুন →</span>
          </button>
        </div>

        <div id="game-spin" class="game-box">
          <div class="item-card" style="text-align:center;">
            <div style="font-weight:900;font-size:16px;">🎡 Lucky Spin</div>
            <div class="wheel-wrap"><div class="wheel-pointer"></div><div id="wheelDisc" class="wheel-disc"></div><div class="wheel-center">৳</div></div>
            <div id="spinResultTxt" style="font-size:13px;font-weight:800;color:var(--green-dark);min-height:20px;margin-bottom:8px;"></div>
            <button id="spinStartBtn" class="act-btn" onclick="startLuckySpin()">চাকা ঘোরান ও জিতুন</button>
          </div>
        </div>

        <div id="game-quiz" class="game-box">
          <div class="item-card">
            <div style="display:flex;justify-content:space-between;"><b>🧮 Math Quiz</b><span class="reward-chip">সঠিক হলে +৳0.25</span></div>
            <div id="quizQuestion" class="quiz-q">25 + 7 = ?</div>
            <div id="quizOptions" class="quiz-grid"></div>
            <div id="quizFeedback" style="font-size:12.5px;font-weight:800;text-align:center;margin-top:10px;min-height:18px;"></div>
            <button class="pill-btn" style="width:100%;margin-top:8px;padding:9px;" onclick="nextQuizQuestion()">পরের অংক</button>
          </div>
        </div>
      </section>

      <section id="view-inbox" class="view">
        <div class="sec-bar"><div class="sec-title">📩 Inbox / সতর্কবার্তা</div><button class="pill-btn" onclick="markInboxRead()">সব পড়া হয়েছে</button></div>
        <div class="item-card" id="inboxList"><div style="text-align:center;color:#6b7280;padding:12px;">কোনো মেসেজ নেই।</div></div>
      </section>

      <section id="view-tasks" class="view">
        <div class="sec-bar"><div class="sec-title">📋 কাজের তালিকা</div><span class="reward-chip" id="taskDoneCount">সম্পন্ন: 0</span></div>
        <div id="dailyTaskList"></div>
      </section>

      <section id="view-micro" class="view">
        <div class="sec-bar"><div class="sec-title">💼 Micro Jobs</div></div>
        <div id="microJobList"></div>
      </section>

      <section id="view-general" class="view">
        <div class="item-card">
          <div style="display:flex;justify-content:space-between;"><b id="genTitle">⌨️ Typing Job</b><span class="reward-chip" id="genReward">Reward: ৳5.00</span></div>
          <div style="margin-top:10px;font-size:12px;color:#374151;" id="genGuide"></div>
          <textarea id="genInput" rows="2" placeholder="এখানে লিখুন বা প্রুফ দিন..."></textarea>
          <button class="act-btn" onclick="submitGeneralTask()">জমা দিন</button>
        </div>
      </section>

      <section id="view-team" class="view">
        <div class="item-card">
          <div style="font-weight:900;font-size:16px;margin-bottom:8px;">👥 মাই টিম</div>
          <div class="ref-meta">
            <span>Instant Bonus: <b id="teamRefBonus" style="color:var(--green);">৳3.00</b></span>
            <span>Commission: <b id="teamCommPct" style="color:var(--green);">5%</b></span>
          </div>
          <input id="teamRefInput" class="ref-link-box" readonly />
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
            <button class="copy-btn" onclick="copyRefLink()">📋 Copy Link</button>
            <button class="pill-btn" style="font-weight:800;" onclick="shareRefTelegram()">📤 Share</button>
          </div>
        </div>

        <div class="grid-2">
          <div class="stat-box"><div class="stat-lbl">মোট রেফার</div><div class="stat-val" id="tTotalRef">0 জন</div></div>
          <div class="stat-box"><div class="stat-lbl">বৈধ রেফার</div><div class="stat-val" id="tValidRef">0 জন</div></div>
        </div>
        <div class="stat-box" style="margin-bottom:12px;">
          <div class="stat-lbl">মোট রেফার আয়</div>
          <div class="stat-val" id="tTotalBonus">৳0.00</div>
        </div>

        <div class="item-card">
          <div style="font-weight:800;margin-bottom:6px;">রেফারকৃত মেম্বার তালিকা</div>
          <div id="refMemberList" style="font-size:12px;color:#6b7280;text-align:center;padding:10px 0;">আপনি এখনো কাউকে রেফার করেননি!</div>
        </div>
      </section>

      <section id="view-wallet" class="view">
        <div id="walletStepGrid">
          <div class="wallet-hero">
            <div style="font-size:12px;opacity:0.9;">মোট ব্যালেন্স</div>
            <div style="font-size:28px;font-weight:900;margin-top:2px;" id="wMainBig">৳0.00</div>
          </div>

          <div class="grid-2">
            <div class="stat-box"><div class="stat-lbl">Main Balance</div><div class="stat-val" id="wMain">৳0.00</div></div>
            <div class="stat-box"><div class="stat-lbl">Refer Balance</div><div class="stat-val" id="wRefer">৳0.00</div></div>
            <div class="stat-box"><div class="stat-lbl">Total Income</div><div class="stat-val" id="wIncome">৳0.00</div></div>
            <div class="stat-box"><div class="stat-lbl">Total Withdraw</div><div class="stat-val" id="wWithdraw">৳0.00</div></div>
          </div>

          <div class="item-card">
            <div id="wdGrid" class="wd-grid"></div>
          </div>

          <div class="item-card">
            <div style="font-weight:800;margin-bottom:8px;">Withdraw History</div>
            <div id="wdHistoryList" style="font-size:12px;color:#6b7280;text-align:center;padding:8px 0;">কোনো হিস্টোরি নেই</div>
          </div>
        </div>

        <div id="walletStepForm" style="display:none;">
          <div class="sec-bar">
            <div class="sec-title" id="wdFormTitle">💸 Withdraw</div>
            <button class="pill-btn" onclick="backToWithdrawGrid()">← ফিরে যান</button>
          </div>

          <div class="item-card">
            <div class="info-row"><span>ব্যালেন্স</span><b id="wdFormBalance">৳0.00</b></div>
            <div class="info-row"><span>উইথড্র পরিমাণ</span><b id="wdFormAmount">৳0</b></div>
            <div class="info-row"><span>ফি</span><b id="wdFormFee">৳0</b></div>
            <div class="info-row"><span>মোট কাটবে</span><b id="wdFormTotal" style="color:var(--green-dark);">৳0</b></div>
          </div>

          <div class="item-card">
            <div style="font-size:12.5px;font-weight:800;margin-bottom:8px;">মেথড নির্বাচন করুন</div>
            <div class="method-grid">
              <button type="button" class="method-btn active" data-method="bKash" onclick="selectWithdrawMethod('bKash')">bKash</button>
              <button type="button" class="method-btn" data-method="Nagad" onclick="selectWithdrawMethod('Nagad')">Nagad</button>
              <button type="button" class="method-btn" data-method="Mobile Recharge" onclick="selectWithdrawMethod('Mobile Recharge')">Mobile Recharge</button>
            </div>

            <div style="font-size:12.5px;font-weight:800;margin-bottom:6px;">নম্বর</div>
            <input id="wdAccount" placeholder="01XXXXXXXXX" />

            <button type="button" class="copy-btn" onclick="submitWithdraw()">পরবর্তী / রিকোয়েস্ট পাঠান</button>
          </div>
        </div>
      </section>

      <section id="view-profile" class="view">
        <div class="item-card" style="text-align:center;">
          <div class="avatar-ring" style="margin:0 auto 8px;" id="pAvatar">TB</div>
          <h3 id="pName">TB Tamjid</h3>
          <div style="font-size:12px;color:#6b7280;" id="pHandle">@tbtamjid • TG ID: 5421918940</div>
        </div>
        <div class="item-card">
          <div class="info-row"><span>মোট রেফার</span><b id="infoRefCount">0 জন</b></div>
          <div class="info-row"><span>বৈধ রেফার</span><b id="infoValidRefCount">0 জন</b></div>
          <div class="info-row"><span>সম্পন্ন টাস্ক</span><b id="infoTasksDone">0 টি</b></div>
          <div class="info-row"><span>Referred By</span><b id="infoRefBy">-</b></div>
        </div>
      </section>
    </main>
  </div>

  <button class="fab-wa" onclick="toast('Support: ' + getStore().settings.supportNumber)">💬</button>

  <nav class="bottom-nav">
    <button class="nav-btn" data-tab="tasks" onclick="switchTab('tasks')"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M9 6h11M9 12h11M9 18h11"/></svg><span>TASKS</span></button>
    <button class="nav-btn" data-tab="team" onclick="switchTab('team')"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8"/></svg><span>TEAM</span></button>
    <div class="home-fab-wrap" onclick="switchTab('home')"><div class="home-fab">🏠</div><div class="home-fab-lbl">HOME</div></div>
    <button class="nav-btn" data-tab="wallet" onclick="switchTab('wallet')"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="3" y="6" width="18" height="13" rx="2"/></svg><span>WALLET</span></button>
    <button class="nav-btn" data-tab="profile" onclick="switchTab('profile')"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/></svg><span>PROFILE</span></button>
  </nav>

  <div id="toast" class="toast"></div>

  <script src="store.js"></script>
  <script>
    const API_BASE = "https://task-flex.smttamjid.workers.dev";
    const WD_TIERS = [
      { amount: 30,   fee: 5,  max: 3 },
      { amount: 50,   fee: 5,  max: 3 },
      { amount: 100,  fee: 5,  max: 5 },
      { amount: 150,  fee: 10, max: null },
      { amount: 200,  fee: 10, max: null },
      { amount: 250,  fee: 15, max: null },
      { amount: 300,  fee: 15, max: null },
      { amount: 400,  fee: 20, max: null },
      { amount: 500,  fee: 25, max: null },
      { amount: 700,  fee: 35, max: null },
      { amount: 800,  fee: 40, max: null },
      { amount: 1000, fee: 50, max: null }
    ];
    const WD_TIER_MAP = Object.fromEntries(WD_TIERS.map(t => [t.amount, t]));

    let currentModalItem = null, isSpinning = false, selectedWithdrawAmount = 30, selectedWithdrawMethod = "bKash";
    let userInbox = [], userWithdrawals = [], userReferMembers = [], userValidRefs = 0, userCompletedTasks = 0, userWithdrawTierCounts = {};
    let pendingSyncUntil = 0, activeGame = null, wheelAngle = 0, currentQuiz = null, quizBusy = false;
    const taskLookup = new Map();

    const SPIN_SLOTS = [
      { amount: 0.20, weight: 35, centerDeg: 30 },
      { amount: 0.25, weight: 25, centerDeg: 90 },
      { amount: 0.50, weight: 18, centerDeg: 150 },
      { amount: 1.00, weight: 12, centerDeg: 210 },
      { amount: 2.00, weight: 7,  centerDeg: 270 },
      { amount: 3.00, weight: 3,  centerDeg: 330 }
    ];

    const tgWebApp = window.Telegram?.WebApp;
    try { if (tgWebApp) { tgWebApp.ready(); tgWebApp.expand(); } } catch (_) {}

    function defaultStore() {
      const tgUser = tgWebApp?.initDataUnsafe?.user;
      const tgId = tgUser?.id ? String(tgUser.id) : "5421918940";
      const fullName = [tgUser?.first_name, tgUser?.last_name].filter(Boolean).join(" ") || "TB Tamjid";
      const username = tgUser?.username ? "@" + tgUser.username : "@tbtamjid";
      const avatarText = fullName.split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase() || "TB";
      return {
        user: { avatarText, name: fullName, username, tgId, referredBy: "", refLink: `https://t.me/taskflex_bd_bot/app?startapp=${tgId}` },
        balances: { main: 0, refer: 0, totalIncome: 0, totalWithdraw: 0 },
        settings: { notice: "Task Flex-এ কাজ করে ইনকাম করুন!", brandName: "Task Flex", referBonus: 3, withdrawCommissionPct: 5, requiredValidReferrals: 7, supportNumber: "@taskflex_support" },
        referrals: { count: 0 },
        dailyTasks: [{ title: "📺 ভিডিও অ্যাড দেখুন", reward: 0.5, desc: "অ্যাড দেখে প্রুফ দিন।" }],
        microJobs: [],
        generalTasks: [{ cat: "typing", title: "⌨️ Typing Job", reward: 5, desc: "নির্ধারিত লেখা টাইপ করে প্রুফ দিন।" }]
      };
    }

    function getStore() {
      try {
        if (window.TaskFlexStore?.load) {
          const d = window.TaskFlexStore.load();
          if (d?.user && d?.balances && d?.settings) return d;
        }
      } catch (_) {}
      return defaultStore();
    }

    function saveStore(db) {
      try {
        if (window.TaskFlexStore?.save) window.TaskFlexStore.save(db, false);
        else localStorage.setItem("taskflex_app_v2", JSON.stringify(db));
      } catch (_) {}
    }

    function getActiveUserId(db) {
      const tgUser = tgWebApp?.initDataUnsafe?.user;
      return tgUser?.id ? String(tgUser.id) : String(db.user.tgId || "5421918940").trim();
    }

    function esc(s) { return String(s ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c])); }
    function toast(msg) {
      const el = document.getElementById("toast");
      if (!el) return;
      el.textContent = msg; el.style.display = "block";
      clearTimeout(window._tt); window._tt = setTimeout(() => { el.style.display = "none"; }, 2800);
    }

    function renderWheelLabels() {
      const disc = document.getElementById("wheelDisc");
      if (!disc) return;
      disc.querySelectorAll(".wheel-label").forEach(el => el.remove());
      SPIN_SLOTS.forEach((slot) => {
        const rad = ((slot.centerDeg - 90) * Math.PI) / 180;
        const x = Math.cos(rad) * 82, y = Math.sin(rad) * 82;
        const lbl = document.createElement("div");
        lbl.className = "wheel-label";
        lbl.textContent = `৳${slot.amount.toFixed(2)}`;
        lbl.style.transform = `translate(calc(-50% + ${x.toFixed(1)}px), calc(-50% + ${y.toFixed(1)}px)) rotate(${slot.centerDeg}deg)`;
        disc.appendChild(lbl);
      });
    }

    function switchTab(tab) {
      document.querySelectorAll(".view").forEach(v => v.classList.remove("active"));
      document.querySelectorAll(".nav-btn").forEach(b => b.classList.remove("active"));
      document.getElementById("view-" + tab)?.classList.add("active");
      document.querySelector('.nav-btn[data-tab="' + tab + '"]')?.classList.add("active");
      if (tab === "wallet") backToWithdrawGrid();
      if (tab === "inbox") markInboxRead();
      window.scrollTo({ top: 0, behavior: "smooth" });
    }

    function syncGameZoneHeader() {
      const titleEl = document.getElementById("gameZoneTitle"), backBtn = document.getElementById("gameBackBtn"), stack = document.getElementById("gameStack");
      if (activeGame) { stack?.classList.add("hidden"); if (titleEl) titleEl.textContent = activeGame === "spin" ? "🎡 Lucky Spin" : "🧮 Math Quiz"; if (backBtn) backBtn.textContent = "← গেম লিস্ট"; }
      else { stack?.classList.remove("hidden"); if (titleEl) titleEl.textContent = "🎮 গেম জোন"; if (backBtn) backBtn.textContent = "← হোম"; }
    }
    function openGameZone(g = "list") { switchTab("games"); if (g === "list") { activeGame = null; document.querySelectorAll(".game-box").forEach(b => b.classList.remove("active")); syncGameZoneHeader(); } else selectGame(g); }
    function selectGame(g) { activeGame = g; document.querySelectorAll(".game-box").forEach(b => b.classList.toggle("active", b.id === "game-" + g)); if (g === "quiz" && !currentQuiz) nextQuizQuestion(); syncGameZoneHeader(); }
    function handleGameZoneBack() { if (activeGame) openGameZone("list"); else switchTab("home"); }

    function pickWeightedSlot() {
      const total = SPIN_SLOTS.reduce((s, x) => s + x.weight, 0);
      let r = Math.random() * total;
      for (const slot of SPIN_SLOTS) { r -= slot.weight; if (r <= 0) return slot; }
      return SPIN_SLOTS[0];
    }

    function animateBalanceGain(toVal, delta) {
      const pill = document.getElementById("balPill"), balEl = document.getElementById("topBal");
      const floatEl = document.createElement("div"); floatEl.className = "bal-float"; floatEl.textContent = `+৳${Number(delta).toFixed(2)}`;
      document.body.appendChild(floatEl); setTimeout(() => floatEl.remove(), 1200);
      if (pill) { pill.classList.add("pulse"); setTimeout(() => pill.classList.remove("pulse"), 500); }
      if (balEl) balEl.textContent = `৳${Number(toVal).toFixed(2)}`;
    }

    async function awardGameReward(amount, label = "গেম বোনাস") {
      const delta = Number(amount || 0);
      if (delta <= 0) return;
      const db = getStore(), uid = getActiveUserId(db), oldBal = Number(db.balances.main || 0);
      pendingSyncUntil = Date.now() + 10000;
      try {
        const res = await fetch(`${API_BASE}/api/spin`, {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ userId: uid, reward: delta, name: db.user.name, username: db.user.username, avatarText: db.user.avatarText })
        });
        const data = await res.json();
        if (res.ok && data?.ok) {
          const applied = Number(data.reward ?? delta), serverBal = Number(data.balance ?? (oldBal + applied));
          db.balances.main = serverBal;
          if (data.user?.balances) db.balances = { ...db.balances, ...data.user.balances, main: serverBal };
          saveStore(db); render();
          animateBalanceGain(serverBal, applied);
          toast(`${label}: +৳${applied.toFixed(2)}`);
          return;
        }
      } catch (_) {}
      const nextBal = Number((oldBal + delta).toFixed(2));
      db.balances.main = nextBal; saveStore(db); render();
      animateBalanceGain(nextBal, delta);
    }

    async function startLuckySpin() {
      if (isSpinning) return; isSpinning = true;
      const btn = document.getElementById("spinStartBtn"), disc = document.getElementById("wheelDisc"), resEl = document.getElementById("spinResultTxt");
      if (btn) btn.disabled = true; if (resEl) resEl.textContent = "চাকা ঘুরছে...";
      const slot = pickWeightedSlot();
      const targetMod = (360 - slot.centerDeg) % 360, currentMod = wheelAngle % 360;
      wheelAngle += 360 * 5 + ((targetMod - currentMod + 360) % 360);
      if (disc) disc.style.transform = `rotate(${wheelAngle}deg)`;
      setTimeout(async () => {
        if (resEl) resEl.textContent = `৳${slot.amount.toFixed(2)} জিতেছেন`;
        await awardGameReward(slot.amount, "🎡 Lucky Spin");
        isSpinning = false; if (btn) btn.disabled = false;
      }, 3300);
    }

    function nextQuizQuestion() {
      const a = Math.floor(Math.random() * 35) + 5, b = Math.floor(Math.random() * 25) + 2;
      const ans = a + b, qText = `${a} + ${b} = ?`, set = new Set([ans]);
      while (set.size < 4) set.add(Math.max(1, ans + (Math.random() < 0.5 ? -1 : 1) * (Math.floor(Math.random() * 9) + 1)));
      currentQuiz = { ans, opts: Array.from(set).sort(() => Math.random() - 0.5) };
      document.getElementById("quizQuestion").textContent = qText;
      document.getElementById("quizFeedback").textContent = "";
      document.getElementById("quizOptions").innerHTML = currentQuiz.opts.map(v => `<button type="button" class="quiz-opt" onclick="answerQuiz(${v})">${v}</button>`).join("");
    }

    async function answerQuiz(chosen) {
      if (!currentQuiz || quizBusy) return; quizBusy = true;
      const fb = document.getElementById("quizFeedback");
      if (Number(chosen) === Number(currentQuiz.ans)) {
        fb.style.color = "#066133"; fb.textContent = "✅ +৳0.25";
        await awardGameReward(0.25, "🧮 Math Quiz");
      } else { fb.style.color = "#dc2626"; fb.textContent = `❌ ${currentQuiz.ans}`; }
      setTimeout(() => { quizBusy = false; nextQuizQuestion(); }, 900);
    }

    function copyRefLink() { navigator.clipboard?.writeText(getStore().user.refLink || "").catch(() => {}); toast("কপি হয়েছে!"); }
    function shareRefTelegram() {
      const link = encodeURIComponent(getStore().user.refLink || "");
      const url = `https://t.me/share/url?url=${link}&text=${encodeURIComponent("Task Flex-এ জয়েন করুন!")}`;
      try { if (tgWebApp?.openTelegramLink) return tgWebApp.openTelegramLink(url); } catch (_) {}
      window.open(url, "_blank", "noopener,noreferrer");
    }

    function renderWithdrawGrid() {
      const grid = document.getElementById("wdGrid");
      if (!grid) return;
      grid.innerHTML = WD_TIERS.map((tier) => {
        const used = Number(userWithdrawTierCounts[String(tier.amount)] || 0);
        const isSelected = selectedWithdrawAmount === tier.amount;
        const tagHtml = tier.max === null
          ? `<span class="wd-tag unlimited">Unlimited</span>`
          : `<span class="wd-tag limited">${used}/${tier.max}</span>`;
        return `
          <div class="wd-card ${isSelected ? "selected" : ""}" onclick="selectWithdrawTier(${tier.amount})">
            <div class="wd-amt">৳${tier.amount}</div>
            <div class="wd-fee">ফি ৳${tier.fee}</div>
            ${tagHtml}
          </div>
        `;
      }).join("");
    }

    function selectWithdrawMethod(method) {
      selectedWithdrawMethod = method;
      document.querySelectorAll(".method-btn").forEach(btn => {
        btn.classList.toggle("active", btn.dataset.method === method);
      });
    }

    function backToWithdrawGrid() {
      document.getElementById("walletStepGrid").style.display = "block";
      document.getElementById("walletStepForm").style.display = "none";
    }

    function selectWithdrawTier(amount) {
      selectedWithdrawAmount = Number(amount);
      renderWithdrawGrid();
      const db = getStore();
      const reqRefs = Number(db.settings?.requiredValidReferrals ?? 7);
      const tier = WD_TIER_MAP[selectedWithdrawAmount];
      if (!tier) return;

      if (userValidRefs < reqRefs) return toast(`বৈধ রেফার ${userValidRefs}/${reqRefs}`);
      const used = Number(userWithdrawTierCounts[String(tier.amount)] || 0);
      if (tier.max !== null && used >= tier.max) return toast(`৳${tier.amount} লিমিট শেষ (${used}/${tier.max})`);
      const totalNeed = tier.amount + tier.fee;
      if (Number(db.balances.main || 0) < totalNeed) return toast(`ব্যালেন্স ৳${totalNeed} লাগবে`);

      document.getElementById("wdFormTitle").textContent = `💸 ৳${tier.amount} Withdraw`;
      document.getElementById("wdFormBalance").textContent = `৳${Number(db.balances.main || 0).toFixed(2)}`;
      document.getElementById("wdFormAmount").textContent = `৳${tier.amount}`;
      document.getElementById("wdFormFee").textContent = `৳${tier.fee}`;
      document.getElementById("wdFormTotal").textContent = `৳${totalNeed}`;
      selectWithdrawMethod(selectedWithdrawMethod);

      document.getElementById("walletStepGrid").style.display = "none";
      document.getElementById("walletStepForm").style.display = "block";
    }

    async function submitWithdraw() {
      const account = (document.getElementById("wdAccount")?.value || "").trim();
      if (!account) return toast("নম্বর দিন!");
      const uid = getActiveUserId(getStore());
      try {
        const res = await fetch(`${API_BASE}/api/withdraw`, {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ userId: uid, method: selectedWithdrawMethod, account, amount: selectedWithdrawAmount })
        });
        const data = await res.json();
        if (!res.ok || !data?.ok) return toast(data?.error || "ব্যর্থ হয়েছে!");
        document.getElementById("wdAccount").value = "";
        toast("✅ রিকোয়েস্ট পাঠানো হয়েছে!");
        backToWithdrawGrid();
        await syncAppFromServer();
      } catch (_) { toast("নেটওয়ার্ক সমস্যা!"); }
    }

    async function registerStartAppRefer() {
      const startParam = String(tgWebApp?.initDataUnsafe?.start_param || "").trim();
      if (!startParam) return;
      const db = getStore(), uid = getActiveUserId(db);
      if (!uid || startParam === uid || db.user.referredBy) return;
      try {
        const res = await fetch(`${API_BASE}/api/refer/register`, {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ userId: uid, referredBy: startParam, name: db.user.name, username: db.user.username, avatarText: db.user.avatarText })
        });
        const data = await res.json();
        if (data?.ok) { db.user.referredBy = startParam; saveStore(db); }
      } catch (_) {}
    }

    function openTaskByKey(key) {
      const item = taskLookup.get(key); if (!item) return;
      currentModalItem = item;
      document.getElementById("mTitle").textContent = item.title;
      document.getElementById("mDesc").textContent = `${item.desc} (৳${Number(item.reward || 0).toFixed(2)})`;
      document.getElementById("mProof").value = "";
      document.getElementById("actionModal")?.classList.add("show");
    }
    function closeModal() { document.getElementById("actionModal")?.classList.remove("show"); }

    async function submitAction() {
      const proof = document.getElementById("mProof").value.trim();
      if (!proof) return toast("প্রুফ লিখুন!");
      const db = getStore(), uid = getActiveUserId(db);
      closeModal();
      try { await fetch(`${API_BASE}/api/task/complete`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ userId: uid, name: db.user.name }) }); } catch (_) {}
      toast("✅ সম্পন্ন হয়েছে!");
      await syncAppFromServer();
    }

    function openGeneralByCat(cat) {
      const item = (getStore().generalTasks || []).find(x => x.cat === cat) || { title: "⌨️ Typing Job", reward: 5, desc: "প্রুফ দিন।" };
      document.getElementById("genTitle").textContent = item.title;
      document.getElementById("genReward").textContent = `৳${Number(item.reward || 0).toFixed(2)}`;
      document.getElementById("genGuide").textContent = item.desc;
      document.getElementById("genInput").value = "";
      switchTab("general");
    }
    async function submitGeneralTask() {
      const txt = document.getElementById("genInput").value.trim();
      if (!txt) return toast("কিছু লিখুন!");
      const db = getStore(), uid = getActiveUserId(db);
      document.getElementById("genInput").value = "";
      try { await fetch(`${API_BASE}/api/task/complete`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ userId: uid, name: db.user.name }) }); } catch (_) {}
      toast("✅ পাঠানো হয়েছে!");
      await syncAppFromServer();
    }

    function markInboxRead(messageId = null) {
      const uid = getActiveUserId(getStore());
      userInbox = userInbox.map(m => (!messageId || String(m.id) === String(messageId)) ? { ...m, read: true } : m);
      renderInbox();
      fetch(`${API_BASE}/api/inbox/read`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ userId: uid, messageId }) }).catch(() => {});
    }
    function renderInbox() {
      const unread = userInbox.filter(m => !m.read).length;
      ["topInboxBadge", "tileInboxBadge"].forEach(id => { const el = document.getElementById(id); if (el) { el.textContent = String(unread); el.classList.toggle("show", unread > 0); } });
      const box = document.getElementById("inboxList");
      if (box) box.innerHTML = userInbox.length ? userInbox.map(m => `<div class="inbox-item ${m.read ? "" : "unread"}" onclick="markInboxRead('${esc(m.id)}')"><div class="inbox-top"><b>${esc(m.title)}</b><span class="inbox-dot">${m.read ? "✅" : "🔴"}</span></div><div style="font-size:13px;">${esc(m.text)}</div></div>`).join("") : `<div style="text-align:center;color:#6b7280;padding:12px;">কোনো মেসেজ নেই।</div>`;
    }

    function renderWithdrawHistory() {
      const box = document.getElementById("wdHistoryList");
      if (!box) return;
      if (!userWithdrawals.length) {
        box.innerHTML = "কোনো হিস্টোরি নেই";
        return;
      }
      box.innerHTML = userWithdrawals.map(w => {
        const st = String(w.status || "pending");
        const cls = st === "approved" ? "status-approved" : (st === "rejected" ? "status-rejected" : "status-pending");
        return `<div class="info-row"><span><b>৳${esc(w.amount)}</b> • ${esc(w.method)} (${esc(w.account)})</span><span class="status-badge ${cls}">${esc(st)}</span></div>`;
      }).join("");
    }

    function renderTaskCards(container, items, prefix) {
      if (!container) return;
      container.innerHTML = (items || []).map((t, i) => {
        const k = `${prefix}_${i}`; taskLookup.set(k, t);
        return `<div class="item-card"><div style="display:flex;justify-content:space-between;"><b>${esc(t.title)}</b><span class="reward-chip">৳${Number(t.reward || 0).toFixed(2)}</span></div><div style="font-size:12px;color:#6b7280;margin-top:5px;">${esc(t.desc)}</div><button class="act-btn" onclick="openTaskByKey('${k}')">শুরু করুন →</button></div>`;
      }).join("");
    }

    function render() {
      const db = getStore(), u = db.user, b = db.balances, s = db.settings;
      taskLookup.clear();
      const setText = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
      const setVal = (id, v) => { const el = document.getElementById(id); if (el) el.value = v; };

      const refBonus = Number(s.referBonus ?? 3), commPct = Number(s.withdrawCommissionPct ?? 5);
      setText("topAvatar", u.avatarText || "TB"); setText("pAvatar", u.avatarText || "TB");
      setText("topName", u.name || "TB Tamjid"); setText("pName", u.name || "TB Tamjid");
      setText("pHandle", `${u.username || ""} • TG ID: ${u.tgId || ""}`);
      setText("topBal", `৳${Number(b.main || 0).toFixed(2)}`);
      setText("noticeText", s.notice || ""); setText("brandBadge", s.brandName || "Task Flex");
      setText("homeRefBonus", `৳${refBonus.toFixed(2)}`); setText("teamRefBonus", `৳${refBonus.toFixed(2)}`);
      setText("teamCommPct", `${commPct}%`); setText("homeTgId", u.tgId || "");
      setVal("homeRefInput", u.refLink || ""); setVal("teamRefInput", u.refLink || "");

      renderTaskCards(document.getElementById("dailyTaskList"), db.dailyTasks, "daily");
      renderTaskCards(document.getElementById("microJobList"), db.microJobs, "micro");

      const totalRefs = Number(db.referrals?.count ?? userReferMembers.length ?? 0);
      setText("tTotalRef", `${totalRefs} জন`); setText("tValidRef", `${userValidRefs} জন`); setText("tTotalBonus", `৳${Number(b.refer || 0).toFixed(2)}`);
      setText("taskDoneCount", `সম্পন্ন: ${userCompletedTasks}`);

      const memBox = document.getElementById("refMemberList");
      if (memBox) memBox.innerHTML = userReferMembers.length
        ? userReferMembers.map(m => `<div class="info-row"><span><b>${esc(m.name || m.id)}</b> (${Number(m.completedTasks || 0)})</span><span>${m.valid ? "✅" : "⏳"}</span></div>`).join("")
        : "কোনো রেফার নেই";

      setText("wMainBig", `৳${Number(b.main || 0).toFixed(2)}`); setText("wMain", `৳${Number(b.main || 0).toFixed(2)}`);
      setText("wRefer", `৳${Number(b.refer || 0).toFixed(2)}`); setText("wIncome", `৳${Number(b.totalIncome || 0).toFixed(2)}`); setText("wWithdraw", `৳${Number(b.totalWithdraw || 0).toFixed(2)}`);
      setText("infoRefCount", `${totalRefs} জন`); setText("infoValidRefCount", `${userValidRefs} জন`); setText("infoTasksDone", `${userCompletedTasks} টি`); setText("infoRefBy", u.referredBy || "-");
      renderWithdrawGrid();
      renderWithdrawHistory();
    }

    async function syncAppFromServer() {
      if (isSpinning || Date.now() < pendingSyncUntil) return;
      try {
        const current = getStore(), uid = getActiveUserId(current);
        const res = await fetch(`${API_BASE}/api/state?userId=${encodeURIComponent(uid)}`, { cache: "no-store" });
        if (!res.ok) return;
        const data = await res.json();
        if (data?.user) {
          userInbox = Array.isArray(data.user.inbox) ? data.user.inbox : [];
          userReferMembers = Array.isArray(data.user.referMembers) ? data.user.referMembers : [];
          userValidRefs = Number(data.user.validReferralsCount || 0);
          userCompletedTasks = Number(data.user.completedTasksCount || 0);
          userWithdrawTierCounts = data.user.withdrawTierCounts || {};
          const serverBal = Number(data.user.balance ?? data.user.balances?.main ?? 0);
          current.balances = { ...current.balances, ...(data.user.balances || {}), main: serverBal };
          if (data.user.referredBy) current.user.referredBy = String(data.user.referredBy);
          current.referrals.count = Number(data.user.referralsCount ?? userReferMembers.length ?? 0);
          saveStore(current);
        }
        if (Array.isArray(data?.withdrawals)) userWithdrawals = data.withdrawals;
        if (data?.settings) { current.settings = { ...current.settings, ...data.settings }; saveStore(current); }
        render(); renderInbox();
      } catch (_) {}
    }

    function reopenJoinGate() { document.getElementById("joinGate")?.classList.remove("hidden"); }
    function completeJoinVerify() { document.getElementById("joinGate")?.classList.add("hidden"); toast("✅"); }

    renderWheelLabels(); nextQuizQuestion(); render();
    registerStartAppRefer().then(() => syncAppFromServer());
    setInterval(syncAppFromServer, 12000);
  </script>
</body>
</html>
