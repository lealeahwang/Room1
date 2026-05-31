/* shooter.js — 캔버스 마우스 조준 사격 (모드: kills / time, 크고 느린 몬스터로 쉽게) */
(function () {
  const A = window.GameAudio;
  let raf = null;

  function startWave(canvas, baseCfg, mode, waveIndex, totalWaves, onComplete) {
    const ctx = canvas.getContext("2d");
    const W = canvas.width, H = canvas.height;
    const playerLine = H - 36;

    // 웨이브가 진행될수록 '아주 조금'만 강해진다.
    const speedMul = 1 + 0.06 * waveIndex;
    const cfg = {
      requiredKills: baseCfg.kills + waveIndex,        // kills 모드 목표
      timeLimit: baseCfg.time + waveIndex,             // time 모드 생존 시간
      speed: baseCfg.speed * speedMul,
      spawnInterval: baseCfg.spawnInterval,
      maxOnScreen: baseCfg.maxOnScreen,
      rMin: baseCfg.rMin, rMax: baseCfg.rMax,
      hp: baseCfg.hp,
    };

    const infoEl  = document.getElementById("shooter-info");
    const timeEl  = document.getElementById("shooter-time");
    const hpEl    = document.getElementById("shooter-hp");
    const killsEl = document.getElementById("shooter-kills");

    const state = {
      enemies: [], splashes: [], kills: 0, hp: cfg.hp,
      startT: performance.now(), lastSpawn: 0,
      mouse: { x: W / 2, y: H / 2 }, status: "playing",
    };

    function rand(a, b) { return a + Math.random() * (b - a); }

    function spawn() {
      if (state.enemies.length >= cfg.maxOnScreen) return;
      const r = rand(cfg.rMin, cfg.rMax);
      state.enemies.push({
        x: rand(r + 10, W - r - 10), y: -r,
        vx: rand(-12, 12), vy: cfg.speed * rand(0.9, 1.1),
        r, hue: rand(95, 150), wob: rand(0, 6.28),
      });
    }

    function toCanvas(e) {
      const rect = canvas.getBoundingClientRect();
      return {
        x: (e.clientX - rect.left) * (W / rect.width),
        y: (e.clientY - rect.top) * (H / rect.height),
      };
    }
    function onMove(e) { const p = toCanvas(e); state.mouse.x = p.x; state.mouse.y = p.y; }

    function onClick(e) {
      const p = toCanvas(e);
      state.mouse = p;
      if (state.status === "failed") { restart(); return; }
      if (state.status !== "playing") return;
      if (A) A.sfx("shoot");
      // 넉넉한 히트박스: 반지름 + 14px 안이면 명중
      let hitIdx = -1, best = Infinity;
      for (let i = 0; i < state.enemies.length; i++) {
        const en = state.enemies[i];
        const d = Math.hypot(en.x - p.x, en.y - p.y);
        if (d <= en.r + 14 && d < best) { best = d; hitIdx = i; }
      }
      if (hitIdx >= 0) {
        const en = state.enemies[hitIdx];
        state.splashes.push({ x: en.x, y: en.y, life: 1, r: en.r });
        state.enemies.splice(hitIdx, 1);
        state.kills += 1;
        if (A) A.sfx("hit");
        if (mode === "kills" && state.kills >= cfg.requiredKills) win();
      }
    }

    function win() {
      if (state.status !== "playing") return;
      state.status = "won";
      if (A) A.sfx("unlock");
      cleanup();
      setTimeout(() => onComplete(), 400);
    }

    function restart() { cleanup(); startWave(canvas, baseCfg, mode, waveIndex, totalWaves, onComplete); }

    function cleanup() {
      if (raf) cancelAnimationFrame(raf);
      raf = null;
      canvas.removeEventListener("mousemove", onMove);
      canvas.removeEventListener("click", onClick);
    }

    canvas.addEventListener("mousemove", onMove);
    canvas.addEventListener("click", onClick);

    function update(dt, elapsed) {
      if (state.status !== "playing") return;
      if (performance.now() - state.lastSpawn > cfg.spawnInterval) {
        spawn(); state.lastSpawn = performance.now();
      }
      for (const en of state.enemies) {
        en.x += en.vx * dt; en.y += en.vy * dt; en.wob += dt * 3;
        if (en.x < en.r || en.x > W - en.r) en.vx *= -1;
      }
      for (let i = state.enemies.length - 1; i >= 0; i--) {
        if (state.enemies[i].y - state.enemies[i].r > playerLine) {
          state.enemies.splice(i, 1);
          state.hp -= 1;
          if (A) A.sfx("hurt");
          if (state.hp <= 0) state.status = "failed";
        }
      }
      for (let i = state.splashes.length - 1; i >= 0; i--) {
        state.splashes[i].life -= dt * 2;
        if (state.splashes[i].life <= 0) state.splashes.splice(i, 1);
      }
      // time 모드: 제한 시간 동안 살아남으면 통과
      if (mode === "time" && elapsed >= cfg.timeLimit) win();
    }

    function drawEnemy(en) {
      ctx.save();
      ctx.translate(en.x, en.y + Math.sin(en.wob) * 3);
      ctx.fillStyle = `hsla(${en.hue},35%,55%,0.92)`;
      ctx.shadowColor = `hsla(${en.hue},60%,40%,0.9)`;
      ctx.shadowBlur = 22;
      ctx.beginPath();
      ctx.arc(0, 0, en.r, Math.PI, 0);
      ctx.lineTo(en.r, en.r * 0.8);
      for (let k = 0; k <= 4; k++) ctx.lineTo(en.r - (en.r / 2) * k, en.r * (k % 2 ? 0.5 : 0.8));
      ctx.closePath(); ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = "#0a0a0a";
      ctx.beginPath(); ctx.arc(-en.r * 0.32, -en.r * 0.12, en.r * 0.16, 0, 6.28); ctx.fill();
      ctx.beginPath(); ctx.arc(en.r * 0.32, -en.r * 0.12, en.r * 0.16, 0, 6.28); ctx.fill();
      ctx.fillStyle = "rgba(226,59,59,0.85)";
      ctx.beginPath(); ctx.arc(-en.r * 0.32, -en.r * 0.12, en.r * 0.06, 0, 6.28); ctx.fill();
      ctx.beginPath(); ctx.arc(en.r * 0.32, -en.r * 0.12, en.r * 0.06, 0, 6.28); ctx.fill();
      ctx.restore();
    }

    function drawCrosshair() {
      const { x, y } = state.mouse;
      ctx.strokeStyle = "#e23b3b"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(x, y, 15, 0, 6.28); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x - 24, y); ctx.lineTo(x - 7, y);
      ctx.moveTo(x + 7, y); ctx.lineTo(x + 24, y);
      ctx.moveTo(x, y - 24); ctx.lineTo(x, y - 7);
      ctx.moveTo(x, y + 7); ctx.lineTo(x, y + 24);
      ctx.stroke();
    }

    function render() {
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = "rgba(120,20,20,0.10)";
      ctx.fillRect(0, playerLine, W, H - playerLine);
      ctx.strokeStyle = "rgba(226,59,59,0.35)";
      ctx.beginPath(); ctx.moveTo(0, playerLine); ctx.lineTo(W, playerLine); ctx.stroke();
      for (const sp of state.splashes) {
        ctx.fillStyle = `rgba(200,30,30,${sp.life})`;
        ctx.beginPath(); ctx.arc(sp.x, sp.y, sp.r * (1.3 - sp.life), 0, 6.28); ctx.fill();
      }
      for (const en of state.enemies) drawEnemy(en);
      drawCrosshair();
      if (state.status === "failed") {
        ctx.fillStyle = "rgba(0,0,0,0.72)"; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = "#e23b3b"; ctx.textAlign = "center"; ctx.font = "bold 34px sans-serif";
        ctx.fillText("실패", W / 2, H / 2 - 14);
        ctx.fillStyle = "#c9cdd6"; ctx.font = "16px sans-serif";
        ctx.fillText("화면을 클릭해 다시 도전", W / 2, H / 2 + 22);
      }
    }

    function updateHud(elapsed) {
      infoEl.textContent = `웨이브 ${waveIndex + 1} / ${totalWaves}`;
      hpEl.textContent = "❤".repeat(Math.max(0, state.hp)) || "💀";
      if (mode === "kills") {
        timeEl.textContent = "🎯 처치 모드";
        killsEl.textContent = `처치 ${state.kills} / ${cfg.requiredKills}`;
      } else {
        timeEl.textContent = `남은 시간 ${Math.max(0, Math.ceil(cfg.timeLimit - elapsed))}`;
        killsEl.textContent = `처치 ${state.kills}`;
      }
    }

    let last = performance.now();
    function loop(now) {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      const elapsed = (now - state.startT) / 1000;
      update(dt, elapsed); render(); updateHud(elapsed);
      raf = requestAnimationFrame(loop);
    }
    raf = requestAnimationFrame(loop);
  }

  window.Shooter = {
    start(canvas, cfg, mode, waveIndex, totalWaves, onComplete) {
      startWave(canvas, cfg, mode, waveIndex, totalWaves, onComplete);
    },
    stop() { if (raf) cancelAnimationFrame(raf); raf = null; },
  };
})();
