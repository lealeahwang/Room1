/* game.js — 상태 머신, 화면 전환, 방/자물쇠 진행, 점수 계산 */
(function () {
  const D = window.GameData;
  const A = window.GameAudio;
  const P = window.Puzzles;
  const S = window.Shooter;

  const screens = {
    title:      document.getElementById("screen-title"),
    howto:      document.getElementById("screen-howto"),
    difficulty: document.getElementById("screen-difficulty"),
    story:      document.getElementById("screen-story"),
    room:       document.getElementById("screen-room"),
    shooter:    document.getElementById("screen-shooter"),
    ending:     document.getElementById("screen-ending"),
  };
  const hud      = document.getElementById("hud");
  const hudRoom  = document.getElementById("hud-room");
  const hudTimer = document.getElementById("hud-timer");
  const hudScore = document.getElementById("hud-score");

  const state = {
    difficulty: "normal",
    roomIndex: 0,
    solved: new Set(),     // 현재 방에서 푼 물건 id
    hintsUsed: 0,
    extraKills: 0,
    startTime: 0,
    timerId: null,
    finished: false,
  };

  /* ---------- 화면 전환 ---------- */
  function show(name) {
    Object.values(screens).forEach((s) => s.classList.remove("active"));
    screens[name].classList.add("active");
  }

  function showStory(text, onNext) {
    document.getElementById("story-text").textContent = text;
    const btn = document.getElementById("story-next");
    btn.onclick = () => { if (A) A.sfx("click"); onNext(); };
    show("story");
  }

  /* ---------- 점수 ---------- */
  function elapsedSeconds() {
    return state.startTime ? (Date.now() - state.startTime) / 1000 : 0;
  }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

  function computeScore() {
    const sc = D.SCORING;
    const timeBonus = clamp(
      Math.round(((sc.targetSeconds - elapsedSeconds()) / 60) * sc.timePerMinute),
      -sc.timeClamp, sc.timeClamp
    );
    const hintPenalty = state.hintsUsed * sc.hintPenalty;
    const killBonus = state.extraKills * sc.killBonus;
    const total = clamp(sc.base - hintPenalty + timeBonus + killBonus, 0, 100);
    return { total, timeBonus, hintPenalty, killBonus };
  }

  function fmtTime(sec) {
    const m = Math.floor(sec / 60), s = Math.floor(sec % 60);
    return String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0");
  }

  function tickHud() {
    hudTimer.textContent = fmtTime(elapsedSeconds());
    hudScore.textContent = "점수 " + computeScore().total;
  }

  /* ---------- 게임 시작 ---------- */
  function startGame(difficulty) {
    state.difficulty = difficulty;
    state.roomIndex = 0;
    state.solved = new Set();
    state.hintsUsed = 0;
    state.extraKills = 0;
    state.finished = false;
    state.startTime = Date.now();
    if (state.timerId) clearInterval(state.timerId);
    state.timerId = setInterval(tickHud, 500);
    hud.classList.remove("hidden");
    if (A && !A.muted) A.startDrone();
    showStory(D.INTRO, () => enterRoom(0));
  }

  /* ---------- 방 ---------- */
  function enterRoom(i) {
    state.roomIndex = i;
    state.solved = new Set();
    const room = D.ROOMS[i];
    hudRoom.textContent = `${i + 1}/${D.ROOMS.length} ${room.name}`;
    document.getElementById("room-title").textContent = room.name;
    document.getElementById("room-desc").textContent = room.desc;

    const grid = document.getElementById("object-grid");
    grid.innerHTML = "";
    room.objects.forEach((obj) => {
      const tile = document.createElement("div");
      tile.className = "object-tile";
      tile.innerHTML = `<div class="obj-ico">${obj.icon}</div><div class="obj-name">${obj.name}</div>`;
      tile.onclick = () => {
        if (state.solved.has(obj.id)) return;
        if (A) A.sfx("click");
        P.open(obj.puzzleId, state.difficulty, {
          onSolve: () => solveObject(room, obj, tile),
          onHint: () => { state.hintsUsed += 1; tickHud(); },
        });
      };
      grid.appendChild(tile);
    });

    renderClueTray(room);
    const exitBtn = document.getElementById("open-exit");
    exitBtn.disabled = true;
    exitBtn.onclick = () => openLock(room);

    showStory(room.story, () => show("room"));
  }

  function renderClueTray(room) {
    const tray = document.getElementById("clue-tray");
    tray.innerHTML = "";
    room.objects.forEach((obj) => {
      const chip = document.createElement("div");
      const got = state.solved.has(obj.id);
      chip.className = "clue-chip" + (got ? "" : " empty");
      chip.textContent = got ? obj.clue : "?";
      tray.appendChild(chip);
    });
  }

  function solveObject(room, obj, tile) {
    state.solved.add(obj.id);
    tile.classList.add("solved");
    tile.setAttribute("data-clue", obj.clue);
    renderClueTray(room);
    if (state.solved.size === room.objects.length) {
      document.getElementById("open-exit").disabled = false;
    }
  }

  /* ---------- 출구 자물쇠 ---------- */
  function openLock(room) {
    if (A) A.sfx("click");
    const modal = document.getElementById("lock-modal");
    const input = document.getElementById("lock-input");
    const fb = document.getElementById("lock-feedback");
    const code = room.objects.map((o) => o.clue).join("");
    input.value = "";
    fb.textContent = "";
    fb.className = "feedback";
    modal.classList.remove("hidden");
    setTimeout(() => input.focus(), 30);

    function attempt() {
      if (input.value.trim() === code) {
        if (A) A.sfx("unlock");
        fb.textContent = "철컥… 자물쇠가 풀렸다.";
        fb.className = "feedback ok";
        setTimeout(() => { modal.classList.add("hidden"); afterRoom(); }, 800);
      } else {
        if (A) A.sfx("wrong");
        fb.textContent = "맞지 않는다. 단서를 다시 확인하라.";
        fb.className = "feedback bad";
      }
    }
    document.getElementById("lock-submit").onclick = attempt;
    input.onkeydown = (e) => { if (e.key === "Enter") attempt(); };
    document.getElementById("lock-close").onclick = () => modal.classList.add("hidden");
  }

  /* 방 클리어 후: 마지막 방이면 엔딩, 아니면 슈터 웨이브 */
  function afterRoom() {
    const i = state.roomIndex;
    if (i >= D.ROOMS.length - 1) { goEnding(); return; }
    const wave = i; // 0,1,2
    showStory(D.SHOOTER_STORY[wave] || "적이 몰려온다!", () => runShooter(wave));
  }

  /* ---------- 슈터 ---------- */
  function runShooter(wave) {
    hudRoom.textContent = "탈출 중…";
    show("shooter");
    const canvas = document.getElementById("shooter-canvas");
    const cfg = D.SHOOTER[state.difficulty];
    const totalWaves = D.ROOMS.length - 1;
    S.start(canvas, cfg, wave, totalWaves, (extra) => {
      state.extraKills += extra;
      tickHud();
      enterRoom(wave + 1);
    });
  }

  /* ---------- 엔딩 ---------- */
  function goEnding() {
    state.finished = true;
    if (state.timerId) clearInterval(state.timerId);
    if (A) { A.sfx("unlock"); A.stopDrone(); }
    const finalElapsed = elapsedSeconds();
    const sc = computeScore();
    document.getElementById("ending-text").textContent = D.ENDING;
    document.getElementById("final-score").textContent = sc.total;
    const detail = document.getElementById("score-detail");
    detail.innerHTML = "";
    const rows = [
      ["기본 점수", "100"],
      ["클리어 시간", fmtTime(finalElapsed) + (sc.timeBonus >= 0 ? `  (+${sc.timeBonus})` : `  (${sc.timeBonus})`)],
      ["사용한 힌트", `${state.hintsUsed}회  (−${sc.hintPenalty})`],
      ["슈터 추가 처치", `${state.extraKills}마리  (+${sc.killBonus})`],
      ["최종 점수", `${sc.total} / 100`],
    ];
    rows.forEach(([k, v]) => {
      const li = document.createElement("li");
      li.innerHTML = `<span>${k}</span><span>${v}</span>`;
      detail.appendChild(li);
    });
    hud.classList.add("hidden");
    show("ending");
  }

  /* ---------- 음소거 ---------- */
  const muteBtn = document.getElementById("mute-btn");
  muteBtn.onclick = () => {
    const m = !A.muted;
    A.setMuted(m);
    muteBtn.textContent = m ? "🔇" : "🔊";
    if (!m && !state.finished && state.startTime) A.startDrone();
  };

  /* ---------- 화면 버튼 배선 ---------- */
  document.getElementById("title-start").onclick = () => { if (A) A.sfx("click"); show("difficulty"); };
  document.getElementById("title-howto").onclick = () => { if (A) A.sfx("click"); show("howto"); };
  document.getElementById("howto-back").onclick = () => { if (A) A.sfx("click"); show("title"); };
  document.getElementById("difficulty-back").onclick = () => { if (A) A.sfx("click"); show("title"); };
  document.querySelectorAll(".diff-card").forEach((card) => {
    card.onclick = () => { if (A) A.sfx("click"); startGame(card.getAttribute("data-diff")); };
  });
  document.getElementById("ending-restart").onclick = () => { if (A) A.sfx("click"); show("title"); };

  // 초기 화면
  show("title");
})();
