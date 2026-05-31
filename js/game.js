/* game.js — 상태 머신, 화면 전환, SVG 방/핫스폿, 자물쇠, 점수(퍼즐+슈터 분리 버킷) */
(function () {
  const D = window.GameData;
  const A = window.GameAudio;
  const P = window.Puzzles;
  const S = window.Shooter;

  const screens = {
    title:      document.getElementById("screen-title"),
    howto:      document.getElementById("screen-howto"),
    difficulty: document.getElementById("screen-difficulty"),
    mode:       document.getElementById("screen-mode"),
    story:      document.getElementById("screen-story"),
    room:       document.getElementById("screen-room"),
    shooter:    document.getElementById("screen-shooter"),
    ending:     document.getElementById("screen-ending"),
  };
  const hud      = document.getElementById("hud");
  const hudRoom  = document.getElementById("hud-room");
  const hudTimer = document.getElementById("hud-timer");
  const hudScore = document.getElementById("hud-score");

  const TOTAL_WAVES = D.ROOMS.length - 1; // 방 사이마다 한 번 (3회)

  const state = {
    difficulty: "normal", mode: "kills",
    roomIndex: 0, solved: new Set(),
    hintsUsed: 0, wrongAnswers: 0, wavesCleared: 0,
    startTime: 0, timerId: null, finished: false,
  };

  function show(name) {
    Object.values(screens).forEach((s) => s.classList.remove("active"));
    screens[name].classList.add("active");
  }

  function showStory(text, onNext) {
    document.getElementById("story-text").textContent = text;
    document.getElementById("story-next").onclick = () => { if (A) A.sfx("click"); onNext(); };
    show("story");
  }

  /* ---------- 점수: 퍼즐 버킷(최대 80) + 슈터 버킷(최대 20) ---------- */
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function elapsedSeconds() { return state.startTime ? (Date.now() - state.startTime) / 1000 : 0; }

  function computeScore() {
    const sc = D.SCORING;
    const puzzlePenalty = state.hintsUsed * sc.hintPenalty + state.wrongAnswers * sc.wrongPenalty;
    const puzzleScore = clamp(sc.puzzleMax - puzzlePenalty, 0, sc.puzzleMax);
    const shooterScore = clamp(Math.round((state.wavesCleared / TOTAL_WAVES) * sc.shooterMax), 0, sc.shooterMax);
    return { puzzleScore, shooterScore, total: puzzleScore + shooterScore, puzzlePenalty };
  }

  function fmtTime(sec) {
    const m = Math.floor(sec / 60), s = Math.floor(sec % 60);
    return String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0");
  }
  function tickHud() {
    hudTimer.textContent = fmtTime(elapsedSeconds());
    hudScore.textContent = "점수 " + computeScore().total;
  }

  /* ---------- 시작 ---------- */
  function startGame() {
    state.roomIndex = 0; state.solved = new Set();
    state.hintsUsed = 0; state.wrongAnswers = 0; state.wavesCleared = 0;
    state.finished = false; state.startTime = Date.now();
    if (state.timerId) clearInterval(state.timerId);
    state.timerId = setInterval(tickHud, 500);
    hud.classList.remove("hidden");
    if (A && !A.muted) A.startDrone();
    showStory(D.INTRO, () => enterRoom(0));
  }

  /* ---------- 방 (SVG 장면 + 핫스폿) ---------- */
  function enterRoom(i) {
    state.roomIndex = i; state.solved = new Set();
    const room = D.ROOMS[i];
    hudRoom.textContent = `${i + 1}/${D.ROOMS.length} ${room.name}`;
    document.getElementById("room-title").textContent = room.name;
    document.getElementById("room-desc").textContent = room.desc;

    const sceneEl = document.getElementById("room-scene");
    sceneEl.innerHTML =
      `<svg viewBox="0 0 900 520" preserveAspectRatio="xMidYMid meet" class="room-svg">${room.scene()}</svg>`;

    sceneEl.querySelectorAll(".hotspot").forEach((g) => {
      const objId = g.getAttribute("data-obj");
      const obj = room.objects.find((o) => o.id === objId);
      if (!obj) return;
      const openIt = () => {
        if (state.solved.has(obj.id)) return;
        if (A) A.sfx("click");
        P.open(obj.puzzleId, state.difficulty, {
          desc: obj.desc,
          onSolve: () => solveObject(room, obj, g),
          onHint: () => { state.hintsUsed += 1; tickHud(); },
          onWrong: () => { state.wrongAnswers += 1; tickHud(); },
        });
      };
      g.addEventListener("click", openIt);
      g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openIt(); } });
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

  function solveObject(room, obj, g) {
    state.solved.add(obj.id);
    g.classList.add("solved");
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
    input.value = ""; fb.textContent = ""; fb.className = "feedback";
    modal.classList.remove("hidden");
    setTimeout(() => input.focus(), 30);

    function attempt() {
      if (input.value.trim() === code) {
        if (A) A.sfx("unlock");
        fb.textContent = "철컥… 자물쇠가 풀렸다."; fb.className = "feedback ok";
        setTimeout(() => { modal.classList.add("hidden"); afterRoom(); }, 800);
      } else {
        if (A) A.sfx("wrong");
        fb.textContent = "맞지 않는다. 단서를 다시 확인하라."; fb.className = "feedback bad";
      }
    }
    document.getElementById("lock-submit").onclick = attempt;
    input.onkeydown = (e) => { if (e.key === "Enter") attempt(); };
    document.getElementById("lock-close").onclick = () => modal.classList.add("hidden");
  }

  function afterRoom() {
    const i = state.roomIndex;
    if (i >= D.ROOMS.length - 1) { goEnding(); return; }
    showStory(D.SHOOTER_STORY[i] || "적이 몰려온다!", () => runShooter(i));
  }

  /* ---------- 슈터 ---------- */
  function runShooter(wave) {
    hudRoom.textContent = "탈출 중…";
    show("shooter");
    const canvas = document.getElementById("shooter-canvas");
    const cfg = D.SHOOTER[state.difficulty];
    S.start(canvas, cfg, state.mode, wave, TOTAL_WAVES, () => {
      state.wavesCleared += 1;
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
      ["퍼즐 점수", `${sc.puzzleScore} / ${D.SCORING.puzzleMax}`],
      ["└ 사용한 힌트", `${state.hintsUsed}회  (−${state.hintsUsed * D.SCORING.hintPenalty})`],
      ["└ 오답", `${state.wrongAnswers}회  (−${state.wrongAnswers * D.SCORING.wrongPenalty})`],
      ["슈터 점수", `${sc.shooterScore} / ${D.SCORING.shooterMax}  (웨이브 ${state.wavesCleared}/${TOTAL_WAVES})`],
      ["클리어 시간", fmtTime(finalElapsed)],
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
    const m = !A.muted; A.setMuted(m);
    muteBtn.textContent = m ? "🔇" : "🔊";
    if (!m && !state.finished && state.startTime) A.startDrone();
  };

  /* ---------- 버튼 배선 ---------- */
  document.getElementById("title-start").onclick = () => { if (A) A.sfx("click"); show("difficulty"); };
  document.getElementById("title-howto").onclick = () => { if (A) A.sfx("click"); show("howto"); };
  document.getElementById("howto-back").onclick = () => { if (A) A.sfx("click"); show("title"); };
  document.getElementById("difficulty-back").onclick = () => { if (A) A.sfx("click"); show("title"); };
  document.getElementById("mode-back").onclick = () => { if (A) A.sfx("click"); show("difficulty"); };

  document.querySelectorAll("#screen-difficulty .diff-card").forEach((card) => {
    card.onclick = () => { if (A) A.sfx("click"); state.difficulty = card.getAttribute("data-diff"); show("mode"); };
  });
  document.querySelectorAll("#screen-mode .diff-card").forEach((card) => {
    card.onclick = () => { if (A) A.sfx("click"); state.mode = card.getAttribute("data-mode"); startGame(); };
  });
  document.getElementById("ending-restart").onclick = () => { if (A) A.sfx("click"); show("title"); };

  show("title");
})();
