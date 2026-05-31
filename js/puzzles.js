/* puzzles.js — 퍼즐 모달 렌더링 / 정답 검증 / 무제한 힌트(사용 시 감점 콜백) */
(function () {
  const A = window.GameAudio;

  const modal    = document.getElementById("puzzle-modal");
  const titleEl  = document.getElementById("puzzle-title");
  const descEl   = document.getElementById("puzzle-desc");
  const bodyEl   = document.getElementById("puzzle-body");
  const fbEl     = document.getElementById("puzzle-feedback");
  const hintBtn  = document.getElementById("puzzle-hint");
  const submitBtn= document.getElementById("puzzle-submit");
  const hintArea = document.getElementById("hint-area");
  const closeBtn = document.getElementById("puzzle-close");

  let active = null; // { puzzle, variant, onSolve, onHint, hintsShown, memTimer, locked }

  function norm(s) {
    return String(s).trim().toLowerCase().replace(/\s+/g, "");
  }

  function answers(variant) {
    return Array.isArray(variant.answer) ? variant.answer : [variant.answer];
  }

  function setFeedback(msg, kind) {
    fbEl.textContent = msg || "";
    fbEl.className = "feedback" + (kind ? " " + kind : "");
  }

  function close() {
    if (active && active.memTimer) clearInterval(active.memTimer);
    active = null;
    modal.classList.add("hidden");
  }

  function buildInputBody(variant, opts) {
    opts = opts || {};
    let html = `<div class="puzzle-prompt">${variant.prompt}</div>`;
    html += `<input id="puzzle-input" class="text-input" autocomplete="off" inputmode="text" placeholder="정답 입력" />`;
    bodyEl.innerHTML = html;
    const input = document.getElementById("puzzle-input");
    input.addEventListener("keydown", (e) => { if (e.key === "Enter") submit(); });
    if (!opts.noFocus) setTimeout(() => input.focus(), 30);
  }

  /* 어려움 전용 기억력 퍼즐: 잠깐 노출 → 가린 뒤 입력 */
  function buildMemoryBody(variant) {
    let remain = variant.memorizeSeconds || 4;
    active.locked = true;
    submitBtn.disabled = true;
    hintBtn.disabled = true;
    bodyEl.innerHTML =
      `<div class="puzzle-prompt">전광판이 잠시 빛난다. 숫자를 외워라!</div>
       <div class="memorize-box" id="mem-box">${variant.memorize}</div>
       <div class="memorize-timer" id="mem-timer">${remain}초 후 사라집니다…</div>`;
    const timerEl = document.getElementById("mem-timer");
    active.memTimer = setInterval(() => {
      remain -= 1;
      if (remain > 0) {
        timerEl.textContent = `${remain}초 후 사라집니다…`;
      } else {
        clearInterval(active.memTimer);
        active.memTimer = null;
        if (A) A.sfx("scare");
        active.locked = false;
        submitBtn.disabled = false;
        hintBtn.disabled = false;
        buildInputBody(variant);
      }
    }, 1000);
  }

  function showNextHint() {
    if (!active) return;
    const hints = active.variant.hints || [];
    if (active.hintsShown >= hints.length) {
      setFeedback("더 이상 힌트가 없습니다.", "bad");
      return;
    }
    const line = document.createElement("div");
    line.className = "hint-line";
    line.textContent = "💡 " + hints[active.hintsShown];
    hintArea.appendChild(line);
    active.hintsShown += 1;
    if (A) A.sfx("click");
    if (active.onHint) active.onHint(); // 점수 감점은 game.js가 처리
  }

  function submit() {
    if (!active || active.locked) return;
    const input = document.getElementById("puzzle-input");
    if (!input) return;
    const val = norm(input.value);
    if (val === "") { setFeedback("답을 입력하세요.", "bad"); return; }
    const ok = answers(active.variant).some((a) => norm(a) === val);
    if (ok) {
      if (A) A.sfx("correct");
      setFeedback("정답입니다! 단서를 획득했다.", "ok");
      const cb = active.onSolve;
      submitBtn.disabled = true;
      setTimeout(() => { close(); if (cb) cb(); }, 700);
    } else {
      if (A) A.sfx("wrong");
      setFeedback("틀렸습니다. (오답 −점수) 다시 생각해 보세요.", "bad");
      if (active.onWrong) active.onWrong(); // 오답 감점은 game.js가 처리
      input.focus(); input.select();
    }
  }

  /* 공개 API */
  const Puzzles = {
    open(puzzleId, difficulty, opts) {
      opts = opts || {};
      const puzzle = window.GameData.PUZZLES[puzzleId];
      if (!puzzle) return;
      const variant = puzzle[difficulty] || puzzle.normal;

      active = {
        puzzle, variant,
        onSolve: opts.onSolve,
        onHint: opts.onHint,
        onWrong: opts.onWrong,
        hintsShown: 0, memTimer: null, locked: false,
      };

      titleEl.textContent = puzzle.title || "퍼즐";
      descEl.textContent = opts.desc || "";
      setFeedback("");
      hintArea.innerHTML = "";
      submitBtn.disabled = false;
      hintBtn.disabled = false;
      const hintCount = (variant.hints || []).length;
      hintBtn.textContent = hintCount ? "💡 힌트 (−점수)" : "💡 힌트 없음";
      hintBtn.disabled = hintCount === 0;

      if (variant.type === "memory") buildMemoryBody(variant);
      else buildInputBody(variant);

      modal.classList.remove("hidden");
    },
    close,
  };

  hintBtn.addEventListener("click", showNextHint);
  submitBtn.addEventListener("click", submit);
  closeBtn.addEventListener("click", close);

  window.Puzzles = Puzzles;
})();
