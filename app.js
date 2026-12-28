/* Trò chơi Siêu Trí Nhớ Học Đường — HTML/CSS/JS thuần, dữ liệu từ data.js.
 * 3 chế độ: tao (luyện tạo hình ảnh), hoc (học bảng mã), trac_nghiem (trắc nghiệm nhanh).
 */
(function () {
  "use strict";

  var LEARNED_KEY = "stn_learned_v1";
  var COLLECTION_KEY = "stn_collection_v1";
  var SCORES_KEY = "stn_scores_v1";
  var UI_KEY = "stn_ui_v1";
  var QUIZ_LEN = 10;
  var MAX_COLLECTION = 60;

  var state = {
    data: null,
    setKey: "chu_cai_viet",
    mode: "tao",
    sound: true,
    learned: {},
    collection: [],
    scores: [],
    sessionPoints: [],
    deck: [],
    cursor: 0,
    current: null,
    revealed: false,
    streak: 0,
    quiz: [],
    quizIndex: 0,
    quizCorrect: 0,
    quizLocked: false,
    quizDone: false,
    seconds: 0,
    timerId: null
  };

  var el = {
    setBtns: Array.prototype.slice.call(document.querySelectorAll(".set-btn")),
    modeBtns: Array.prototype.slice.call(document.querySelectorAll(".mode-btn")),
    nextBtn: document.getElementById("nextBtn"),
    shuffleBtn: document.getElementById("shuffleBtn"),
    soundBtn: document.getElementById("soundBtn"),
    board: document.getElementById("board"),
    hint: document.getElementById("hint"),
    statScore: document.getElementById("statScore"),
    statAvg: document.getElementById("statAvg"),
    statStreak: document.getElementById("statStreak"),
    statTime: document.getElementById("statTime"),
    progressFill: document.getElementById("progressFill"),
    progressText: document.getElementById("progressText"),
    collection: document.getElementById("collection"),
    collectionList: document.getElementById("collectionList"),
    clearCollectionBtn: document.getElementById("clearCollectionBtn")
  };

  /* ------------------------- Tiện ích chung ------------------------- */
  function esc(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i];
      a[i] = a[j];
      a[j] = t;
    }
    return a;
  }

  function avg(arr) {
    if (!arr.length) return null;
    var s = 0;
    for (var i = 0; i < arr.length; i++) s += arr[i];
    return s / arr.length;
  }

  function fmt1(v) {
    return v === null ? "–" : (Math.round(v * 10) / 10).toFixed(1);
  }

  function formatTime(sec) {
    var m = Math.floor(sec / 60);
    var s = sec % 60;
    return (m < 10 ? "0" : "") + m + ":" + (s < 10 ? "0" : "") + s;
  }

  /* ------------------------- Âm thanh (Web Audio) ------------------------- */
  var audioCtx = null;

  function getAudio() {
    try {
      if (!audioCtx) {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        audioCtx = new AC();
      }
      if (audioCtx.state === "suspended") audioCtx.resume();
      return audioCtx;
    } catch (e) {
      return null;
    }
  }

  function tone(ctx, freq, start, dur, type, vol) {
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(vol || 0.18, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + dur + 0.05);
  }

  function playCorrect() {
    if (!state.sound) return;
    var ctx = getAudio();
    if (!ctx) return;
    var t = ctx.currentTime;
    tone(ctx, 660, t, 0.1, "sine", 0.2);
    tone(ctx, 880, t + 0.11, 0.16, "sine", 0.2);
  }

  function playWrong() {
    if (!state.sound) return;
    var ctx = getAudio();
    if (!ctx) return;
    var t = ctx.currentTime;
    tone(ctx, 220, t, 0.16, "square", 0.12);
    tone(ctx, 165, t + 0.14, 0.2, "square", 0.12);
  }

  function playWin() {
    if (!state.sound) return;
    var ctx = getAudio();
    if (!ctx) return;
    var t = ctx.currentTime;
    var notes = [523, 659, 784, 1047];
    for (var i = 0; i < notes.length; i++) {
      tone(ctx, notes[i], t + i * 0.12, 0.2, "triangle", 0.2);
    }
  }

  /* ------------------------- Lưu trên máy (localStorage) ------------------------- */
  function loadLearned() {
    try {
      var raw = localStorage.getItem(LEARNED_KEY);
      var arr = raw ? JSON.parse(raw) : [];
      var map = {};
      for (var i = 0; i < arr.length; i++) map[arr[i]] = true;
      return map;
    } catch (e) {
      return {};
    }
  }

  function saveLearned() {
    try {
      localStorage.setItem(LEARNED_KEY, JSON.stringify(Object.keys(state.learned)));
    } catch (e) { /* bỏ qua */ }
  }

  function loadCollection() {
    try {
      var raw = localStorage.getItem(COLLECTION_KEY);
      var arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (e) {
      return [];
    }
  }

  function saveCollectionStore() {
    try {
      localStorage.setItem(COLLECTION_KEY, JSON.stringify(state.collection));
    } catch (e) { /* bỏ qua */ }
  }

  function loadScores() {
    try {
      var raw = localStorage.getItem(SCORES_KEY);
      var arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (e) {
      return [];
    }
  }

  function saveScores() {
    try {
      localStorage.setItem(SCORES_KEY, JSON.stringify(state.scores));
    } catch (e) { /* bỏ qua */ }
  }

  function loadUi() {
    try {
      var raw = localStorage.getItem(UI_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function saveUi() {
    try {
      localStorage.setItem(UI_KEY, JSON.stringify({
        setKey: state.setKey, mode: state.mode, sound: state.sound
      }));
    } catch (e) { /* bỏ qua */ }
  }

  /* ------------------------- Bộ dữ liệu ------------------------- */
  function setsInfo() {
    var d = state.data;
    return {
      chu_cai_viet: {
        ten: "Chữ cái A–Z · Tiếng Việt",
        items: d.chu_cai.tieng_viet.muc,
        ghi_chu: d.chu_cai.tieng_viet.ghi_chu
      },
      chu_cai_anh: {
        ten: "Chữ cái A–Z · Tiếng Anh",
        items: d.chu_cai.tieng_anh.muc,
        ghi_chu: d.chu_cai.tieng_anh.ghi_chu
      },
      so: {
        ten: "Con số 00–99",
        items: d.so.muc,
        ghi_chu: d.so.ghi_chu,
        extra: d.so
      },
      ky_hieu: {
        ten: "Ký hiệu Toán – Lý – Hóa",
        items: d.ky_hieu.muc,
        ghi_chu: d.ky_hieu.ghi_chu
      },
      tu_khoa: {
        ten: "Từ khóa",
        items: d.tu_khoa.muc,
        ghi_chu: d.tu_khoa.ghi_chu,
        mo_rong: d.tu_khoa.mo_rong,
        cach_ve: d.tu_khoa.cach_ve
      }
    };
  }

  function currentSet() {
    return setsInfo()[state.setKey];
  }

  /* Danh sách dùng cho chế độ luyện tạo hình ảnh (gồm cả từ khóa mở rộng). */
  function playItems() {
    var s = currentSet();
    var items = s.items.slice();
    if (state.setKey === "tu_khoa" && s.mo_rong) {
      for (var i = 0; i < s.mo_rong.length; i++) {
        items.push({ ma: s.mo_rong[i], hinh: "", mo_rong: true, loai: "Từ khóa mở rộng" });
      }
    }
    return items;
  }

  function itemKey(ma) {
    return state.setKey + "|" + ma;
  }

  function markLearned(ma, on) {
    var key = itemKey(ma);
    if (on) state.learned[key] = true;
    else delete state.learned[key];
    saveLearned();
    updateProgress();
  }

  /* ------------------------- Thống kê / tiến độ ------------------------- */
  function updateStats() {
    el.statScore.textContent = fmt1(avg(state.sessionPoints));
    el.statAvg.textContent = fmt1(avg(state.scores));
    el.statStreak.textContent = String(state.streak);
    el.statTime.textContent = formatTime(state.seconds);
  }

  function updateProgress() {
    var s = currentSet();
    var total = s.items.length;
    var n = 0;
    for (var i = 0; i < total; i++) {
      if (state.learned[itemKey(s.items[i].ma)]) n++;
    }
    el.progressText.textContent = "Đã học " + n + " / " + total + " · " + s.ten;
    el.progressFill.style.width = (total ? Math.round((n / total) * 100) : 0) + "%";
  }

  function startTimer() {
    if (state.timerId) return;
    state.timerId = setInterval(function () {
      state.seconds += 1;
      el.statTime.textContent = formatTime(state.seconds);
    }, 1000);
  }

  /* ------------------------- Chế độ 1: Học bảng mã ------------------------- */
  function renderStudy() {
    var s = currentSet();
    var html = '<div class="study">';
    if (s.ghi_chu) html += '<p class="note">🟡 ' + esc(s.ghi_chu) + '</p>';
    html += '<div class="map-grid">';
    for (var i = 0; i < s.items.length; i++) {
      var it = s.items[i];
      var done = !!state.learned[itemKey(it.ma)];
      html += '<button class="map-card' + (done ? ' learned' : '') +
        '" data-ma="' + esc(it.ma) + '" type="button" aria-pressed="' + (done ? 'true' : 'false') + '">';
      html += '<span class="map-code">' + esc(it.ma) + '</span>' +
        '<span class="map-arrow">→</span>' +
        '<span class="map-img">' + esc(it.hinh) + '</span>';
      if (it.loai) html += '<span class="map-type">' + esc(it.loai) + '</span>';
      html += '</button>';
    }
    html += '</div>';

    if (s.extra && s.extra.am_dau) {
      html += '<div class="extra"><h3>🔢 Bảng chữ cái quy ước theo âm đầu</h3>';
      html += '<table class="mini-table"><thead><tr><th>Số</th><th>Âm đầu</th></tr></thead><tbody>';
      for (var j = 0; j < s.extra.am_dau.length; j++) {
        html += '<tr><td>' + esc(s.extra.am_dau[j].so) + '</td><td>' + esc(s.extra.am_dau[j].am) + '</td></tr>';
      }
      html += '</tbody></table>';
      html += '<h3 style="margin-top:.8rem">🟢 Ví dụ ghép số</h3><ol>';
      for (var k = 0; k < s.extra.vi_du.length; k++) {
        html += '<li>' + esc(s.extra.vi_du[k]) + '</li>';
      }
      html += '</ol></div>';
    }
    if (s.cach_ve) {
      html += '<div class="extra"><h3>✏️ 3 cách vẽ khi không biết vẽ</h3><ol>';
      for (var m = 0; m < s.cach_ve.length; m++) {
        html += '<li>' + esc(s.cach_ve[m]) + '</li>';
      }
      html += '</ol></div>';
    }
    html += '</div>';
    el.board.innerHTML = html;

    var cards = el.board.querySelectorAll(".map-card");
    for (var c = 0; c < cards.length; c++) {
      cards[c].addEventListener("click", function () {
        var ma = this.getAttribute("data-ma");
        var key = itemKey(ma);
        var on = !state.learned[key];
        markLearned(ma, on);
        if (on) this.classList.add("learned");
        else this.classList.remove("learned");
        this.setAttribute("aria-pressed", on ? "true" : "false");
      });
    }
  }

  /* ------------------------- Chế độ 2: Luyện tạo hình ảnh ------------------------- */
  function startTao() {
    state.deck = shuffle(playItems());
    state.cursor = 0;
    loadCurrentTao();
  }

  function loadCurrentTao() {
    if (!state.deck.length) {
      el.board.innerHTML = '<p class="note">🔴 Chưa có dữ liệu.</p>';
      return;
    }
    if (state.cursor >= state.deck.length) {
      state.deck = shuffle(playItems());
      state.cursor = 0;
    }
    state.current = state.deck[state.cursor];
    state.revealed = false;
    renderTao();
  }

  function renderTao() {
    var it = state.current;
    if (!it) return;
    var html = '<div class="play-card">';
    html += '<div class="play-label">🎯 Hãy tạo hình ảnh cho:</div>';
    html += '<div class="big-code">' + esc(it.ma) + '</div>';
    if (it.loai) html += '<div class="play-label">' + esc(it.loai) + '</div>';
    html += '<p class="play-tip">Nhắm mắt 1 giây, tưởng tượng hình ảnh thật rõ: ' +
      '<strong>màu gì, to cỡ nào, đang làm gì, cảm xúc gì?</strong> Rồi gõ hình ảnh của bạn vào ô dưới.</p>';
    html += '<label class="field"><span>✍️ Hình ảnh của tôi</span>' +
      '<input id="taoInput" type="text" placeholder="Ví dụ: cái áo đỏ to đùng đang nhảy múa" ' +
      'autocomplete="off" maxlength="120"></label>';
    html += '<div class="row nav-row">' +
      '<button id="taoRevealBtn" class="btn primary" type="button">✅ Tạo xong — xem gợi ý của sách</button>' +
      '<button id="taoSkipBtn" class="btn ghost" type="button">⏭️ Bỏ qua</button></div>';
    html += '<div id="taoAnswer" class="answer hidden"></div>';
    html += '</div>';
    el.board.innerHTML = html;

    var input = document.getElementById("taoInput");
    document.getElementById("taoRevealBtn").addEventListener("click", revealTao);
    document.getElementById("taoSkipBtn").addEventListener("click", skipTao);
    if (input) {
      input.addEventListener("keydown", function (e) {
        if (e.key === "Enter") {
          e.preventDefault();
          revealTao();
        }
      });
      input.focus();
    }
  }

  function saveCollection(it, mine) {
    if (!mine) return;
    var entry = {
      set: state.setKey,
      ma: it.ma,
      hinh: it.hinh || "",
      cua_toi: mine,
      luc: new Date().toLocaleString("vi-VN")
    };
    var out = [];
    for (var i = 0; i < state.collection.length; i++) {
      var c = state.collection[i];
      if (c.set === entry.set && c.ma === entry.ma) continue;
      out.push(c);
    }
    out.unshift(entry);
    state.collection = out.slice(0, MAX_COLLECTION);
    saveCollectionStore();
    renderCollection();
  }

  function revealTao() {
    var it = state.current;
    if (!it || state.revealed) return;
    var input = document.getElementById("taoInput");
    var mine = input ? input.value.trim() : "";
    state.revealed = true;
    saveCollection(it, mine);

    var box = document.getElementById("taoAnswer");
    if (!box) return;
    var html = "";
    if (it.hinh) {
      html += '<div class="answer-book">📖 Gợi ý trong sách: <strong>' + esc(it.hinh) + '</strong></div>';
    } else {
      html += '<div class="answer-book">📖 Sách không có ví dụ cho từ này — <strong>hình ảnh của bạn là chuẩn!</strong></div>';
    }
    if (mine) html += '<div class="answer-user">🟠 Hình ảnh của bạn: ' + esc(mine) + '</div>';
    html += '<div class="row self-check">';
    if (it.hinh) {
      html += '<button class="btn good" data-q="10" type="button">🟢 Giống/sát sách (10đ)</button>';
      html += '<button class="btn ok" data-q="7" type="button">🔵 Khác nhưng dễ nhớ (7đ)</button>';
      html += '<button class="btn weak" data-q="3" type="button">🟡 Chưa tạo được (3đ)</button>';
    } else {
      html += '<button class="btn good" data-q="10" type="button">🟢 Đã tạo được (10đ)</button>';
      html += '<button class="btn weak" data-q="3" type="button">🟡 Chưa tạo được (3đ)</button>';
    }
    html += '</div>';
    box.innerHTML = html;
    box.classList.remove("hidden");

    var btns = box.querySelectorAll("button[data-q]");
    for (var i = 0; i < btns.length; i++) {
      btns[i].addEventListener("click", function () {
        finishTao(Number(this.getAttribute("data-q")));
      });
    }
    if (btns.length) btns[0].focus();
    el.hint.textContent = "Chọn mức tự đánh giá để qua thẻ tiếp theo.";
  }

  function finishTao(q) {
    var it = state.current;
    state.sessionPoints.push(q);
    state.scores.push(q);
    state.streak = q >= 7 ? state.streak + 1 : 0;
    if (q >= 7) {
      if (it) markLearned(it.ma, true);
      playCorrect();
    } else {
      playWrong();
    }
    saveScores();
    updateStats();
    if (q === 10) el.hint.textContent = "🟢 Tuyệt! Hình ảnh rất sát gợi ý của sách.";
    else if (q === 7) el.hint.textContent = "🔵 Tốt! Hình ảnh riêng của bạn cũng dễ nhớ.";
    else el.hint.textContent = "🟡 Không sao — xem lại gợi ý rồi thử tạo hình ảnh khác nhé.";
    nextTao();
  }

  function skipTao() {
    nextTao();
  }

  function nextTao() {
    state.cursor += 1;
    loadCurrentTao();
  }

  /* ------------------------- Chế độ 3: Trắc nghiệm nhanh ------------------------- */
  function buildQuiz() {
    var s = currentSet();
    var pool = [];
    for (var i = 0; i < s.items.length; i++) {
      if (s.items[i].hinh) pool.push(s.items[i]);
    }
    var order = shuffle(pool);
    if (order.length > QUIZ_LEN) order = order.slice(0, QUIZ_LEN);

    var qs = [];
    for (var j = 0; j < order.length; j++) {
      var it = order[j];
      var distract = shuffle(pool.filter(function (x) { return x.ma !== it.ma; })).slice(0, 3);
      var opts = shuffle([it].concat(distract));
      if (opts.length < 2) continue;
      qs.push({
        item: it,
        reverse: Math.random() < 0.5,
        options: opts
      });
    }
    state.quiz = qs;
    state.quizIndex = 0;
    state.quizCorrect = 0;
    state.quizLocked = false;
    state.quizDone = false;
  }

  function startQuiz() {
    buildQuiz();
    if (!state.quiz.length) {
      el.board.innerHTML = '<p class="note">🔴 Bộ dữ liệu này chưa đủ câu để làm trắc nghiệm.</p>';
      return;
    }
    renderQuizQuestion();
  }

  function renderQuizQuestion() {
    if (state.quizDone) return;
    var q = state.quiz[state.quizIndex];
    if (!q) {
      finishQuiz();
      return;
    }
    state.quizLocked = false;
    var setTen = currentSet().ten;
    var html = '<div class="quiz-card">';
    html += '<div class="quiz-head"><span>⚡ Trắc nghiệm · ' + esc(setTen) + '</span>' +
      '<span>Câu ' + (state.quizIndex + 1) + ' / ' + state.quiz.length + '</span></div>';
    if (q.reverse) {
      html += '<div class="quiz-question">Mã nào ứng với hình ảnh <strong>' +
        esc(q.item.hinh) + '</strong>?</div>';
    } else {
      html += '<div class="quiz-question">Hình ảnh nào ứng với mã ' +
        '<span class="big-code">' + esc(q.item.ma) + '</span>?</div>';
    }
    html += '<div class="options">';
    for (var i = 0; i < q.options.length; i++) {
      var opt = q.options[i];
      var text = q.reverse ? opt.ma : opt.hinh;
      html += '<button class="option" type="button" data-idx="' + i + '">' +
        esc(text) + '</button>';
    }
    html += '</div><div id="quizFeedback" class="quiz-feedback"></div></div>';
    el.board.innerHTML = html;

    var btns = el.board.querySelectorAll(".option");
    for (var b = 0; b < btns.length; b++) {
      btns[b].addEventListener("click", onAnswer);
    }
    updateStats();
  }

  function onAnswer() {
    if (state.quizLocked) return;
    state.quizLocked = true;
    var q = state.quiz[state.quizIndex];
    var idx = Number(this.getAttribute("data-idx"));
    var chosen = q.options[idx];
    var isRight = chosen.ma === q.item.ma;

    var btns = el.board.querySelectorAll(".option");
    for (var i = 0; i < btns.length; i++) {
      btns[i].classList.add("locked");
      var opt = q.options[Number(btns[i].getAttribute("data-idx"))];
      if (opt.ma === q.item.ma) btns[i].classList.add("correct");
    }
    if (!isRight) this.classList.add("wrong");

    var fb = document.getElementById("quizFeedback");
    if (isRight) {
      state.quizCorrect += 1;
      state.streak += 1;
      if (fb) {
        fb.textContent = "🟢 Chính xác!";
        fb.className = "quiz-feedback ok";
      }
      markLearned(q.item.ma, true);
      playCorrect();
    } else {
      state.streak = 0;
      if (fb) {
        fb.textContent = "🔴 Chưa đúng. Đáp án đúng: " +
          (q.reverse ? q.item.ma : q.item.hinh);
        fb.className = "quiz-feedback no";
      }
      playWrong();
    }
    updateStats();

    setTimeout(function () {
      state.quizIndex += 1;
      if (state.quizIndex >= state.quiz.length) finishQuiz();
      else renderQuizQuestion();
    }, isRight ? 650 : 1400);
  }

  function finishQuiz() {
    state.quizDone = true;
    var total = state.quiz.length || 1;
    var score10 = Math.round((state.quizCorrect / total) * 100) / 10;
    state.sessionPoints.push(score10);
    state.scores.push(score10);
    saveScores();

    var stars = score10 >= 9 ? "⭐⭐⭐" : score10 >= 7 ? "⭐⭐" : score10 >= 5 ? "⭐" : "💪";
    var html = '<div class="win">';
    html += '<h2>' + (score10 >= 7 ? "🎉 Xong ván trắc nghiệm!" : "💪 Cố lên, ván này hơi khó!") + '</h2>';
    html += '<p>Bạn trả lời đúng <strong>' + state.quizCorrect + ' / ' + total +
      '</strong> câu — điểm <strong>' + score10.toFixed(1) + ' / 10</strong> ' + stars + '</p>';
    html += '<button id="quizAgainBtn" class="btn primary" type="button">🔄 Ván mới</button>';
    html += '</div>';
    el.board.innerHTML = html;

    var again = document.getElementById("quizAgainBtn");
    if (again) again.addEventListener("click", startQuiz);
    updateStats();
    updateProgress();
    if (score10 >= 7) playWin();
    el.hint.textContent = "Bấm “Ván mới” để chơi tiếp, hoặc đổi bộ dữ liệu / chế độ ở trên.";
  }

  /* ------------------------- Bộ sưu tập hình ảnh của tôi ------------------------- */
  function renderCollection() {
    if (!state.collection.length) {
      el.collection.classList.add("hidden");
      return;
    }
    el.collection.classList.remove("hidden");
    var html = "";
    for (var i = 0; i < state.collection.length; i++) {
      var c = state.collection[i];
      html += '<div class="col-item">';
      html += '<div class="col-head">' + esc(c.ma) + ' → ' + esc(c.hinh || "(tự do)") + '</div>';
      html += '<div class="col-mine">✍️ ' + esc(c.cua_toi) + '</div>';
      html += '<div class="col-book">🕒 ' + esc(c.luc) + '</div>';
      html += '</div>';
    }
    el.collectionList.innerHTML = html;
  }

  /* ------------------------- Điều khiển chung ------------------------- */
  function markActive(btns, attr, value) {
    for (var i = 0; i < btns.length; i++) {
      if (btns[i].getAttribute(attr) === value) btns[i].classList.add("active");
      else btns[i].classList.remove("active");
    }
  }

  function startMode() {
    if (state.mode === "hoc") {
      el.nextBtn.disabled = true;
      el.hint.textContent = "Bấm vào từng thẻ để đánh dấu đã thuộc; bấm lần nữa để bỏ đánh dấu.";
      renderStudy();
    } else if (state.mode === "trac_nghiem") {
      el.nextBtn.disabled = true;
      el.hint.textContent = "Chọn đáp án đúng trong 4 lựa chọn. Mỗi ván tối đa 10 câu.";
      startQuiz();
    } else {
      el.nextBtn.disabled = false;
      el.hint.textContent = "Nhìn mã → tưởng tượng hình ảnh trong đầu → gõ hình ảnh của bạn → xem gợi ý sách.";
      startTao();
    }
    updateProgress();
    updateStats();
  }

  function setDataSet(key) {
    state.setKey = key;
    state.sessionPoints = [];
    state.streak = 0;
    markActive(el.setBtns, "data-set", key);
    saveUi();
    startMode();
  }

  function setMode(mode) {
    state.mode = mode;
    state.sessionPoints = [];
    state.streak = 0;
    markActive(el.modeBtns, "data-mode", mode);
    saveUi();
    startMode();
  }

  function onNext() {
    if (state.mode !== "tao") return;
    if (!state.revealed) revealTao();
    else skipTao();
  }

  function onShuffle() {
    if (state.mode === "tao") {
      el.hint.textContent = "🟠 Đã trộn lại thứ tự — bắt đầu thẻ mới.";
      startTao();
    } else if (state.mode === "trac_nghiem") {
      el.hint.textContent = "🟠 Đã tạo ván trắc nghiệm mới.";
      startQuiz();
    } else {
      el.hint.textContent = "📖 Chế độ học bảng mã: bấm vào thẻ để đánh dấu đã thuộc.";
    }
  }

  function onSound() {
    state.sound = !state.sound;
    el.soundBtn.textContent = state.sound ? "🔊 Âm thanh: Bật" : "🔇 Âm thanh: Tắt";
    el.soundBtn.setAttribute("aria-pressed", state.sound ? "true" : "false");
    saveUi();
  }

  function bindEvents() {
    for (var i = 0; i < el.setBtns.length; i++) {
      el.setBtns[i].addEventListener("click", function () {
        setDataSet(this.getAttribute("data-set"));
      });
    }
    for (var j = 0; j < el.modeBtns.length; j++) {
      el.modeBtns[j].addEventListener("click", function () {
        setMode(this.getAttribute("data-mode"));
      });
    }
    el.nextBtn.addEventListener("click", onNext);
    el.shuffleBtn.addEventListener("click", onShuffle);
    el.soundBtn.addEventListener("click", onSound);
    el.clearCollectionBtn.addEventListener("click", function () {
      state.collection = [];
      saveCollectionStore();
      renderCollection();
      el.hint.textContent = "🗑️ Đã xóa bộ sưu tập hình ảnh.";
    });
  }

  function init() {
    if (!window.STN_DATA) {
      el.hint.textContent = "🔴 Không tải được data.js.";
      return;
    }
    state.data = window.STN_DATA;
    state.learned = loadLearned();
    state.collection = loadCollection();
    state.scores = loadScores();

    var ui = loadUi();
    if (ui) {
      if (ui.setKey && setsInfo()[ui.setKey]) state.setKey = ui.setKey;
      if (ui.mode === "tao" || ui.mode === "hoc" || ui.mode === "trac_nghiem") state.mode = ui.mode;
      state.sound = ui.sound !== false;
    }

    el.soundBtn.textContent = state.sound ? "🔊 Âm thanh: Bật" : "🔇 Âm thanh: Tắt";
    el.soundBtn.setAttribute("aria-pressed", state.sound ? "true" : "false");
    markActive(el.setBtns, "data-set", state.setKey);
    markActive(el.modeBtns, "data-mode", state.mode);

    bindEvents();
    startTimer();
    renderCollection();
    startMode();
  }

  init();
})();
