/* shooter.js — 캔버스 마우스 조준 사격 미니게임 */
(function () {
  const A = window.GameAudio;

  let raf = null;

  function startWave(canvas, baseCfg, waveIndex, totalWaves, onComplete) {
    const ctx = canvas.getContext("2d");
    const W = canvas.width, H = canvas.height;
    const playerLine = H - 40;

    // 웨이브가 진행될수록 조금씩 강해진다.
    const speedMul = 1 + 0.15 * waveIndex;
    const spawnMul = Math.max(0.55, 1 - 0.12 * waveIndex);
    const cfg = {
      requiredKills: baseCfg.requiredKills + waveIndex * 2,
      spawnInterval: baseCfg.spawnInterval * spawnMul,
      enemySpeed: baseCfg.enemySpeed * speedMul,
      timeLimit: baseCfg.timeLimit,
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
      const r = rand(20, 30);
      state.enemies.push({
        x: rand(r, W - r), y: -r, r,
        vx: rand(-25, 25), vy: cfg.enemySpeed * rand(0.85, 1.2),
        hue: rand(95, 150), wob: rand(0, 6.28),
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
      // 가장 가까운(앞에 있는) 적부터 명중 처리
      let hitIdx = -1, best = Infinity;
      for (let i = 0; i < state.enemies.length; i++) {
        const en = state.enemies[i];
        const d = Math.hypot(en.x - p.x, en.y - p.y);
        if (d <= en.r + 6 && d < best) { best = d; hitIdx = i; }
      }
      if (hitIdx >= 0) {
        const en = state.enemies[hitIdx];
        state.splashes.push({ x: en.x, y: en.y, life: 1 });
        state.enemies.splice(hitIdx, 1);
        state.kills += 1;
        if (A) A.sfx("hit");
      }
    }

    function restart() {
      cleanup();
      startWave(canvas, baseCfg, waveIndex, totalWaves, onComplete);
    }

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
      // 스폰
      if (performance.now() - state.lastSpawn > cfg.spawnInterval) {
        spawn();
        state.lastSpawn = performance.now();
      }
      // 이동
      for (const en of state.enemies) {
        en.x += en.vx * dt;
        en.y += en.vy * dt;
        en.wob += dt * 4;
        if (en.x < en.r || en.x > W - en.r) en.vx *= -1;
      }
      // 플레이어 라인 통과 → 피해
      for (let i = state.enemies.length - 1; i >= 0; i--) {
        if (state.enemies[i].y > playerLine) {
          state.enemies.splice(i, 1);
          state.hp -= 1;
          if (A) A.sfx("hurt");
          if (state.hp <= 0) { state.status = "failed"; }
        }
      }
      // 스플래시 페이드
      for (let i = state.splashes.length - 1; i >= 0; i--) {
        state.splashes[i].life -= dt * 2;
        if (state.splashes[i].life <= 0) state.splashes.splice(i, 1);
      }
      // 시간 종료 판정
      if (elapsed >= cfg.timeLimit) {
        if (state.kills >= cfg.requiredKills) {
          state.status = "won";
          const extra = state.kills - cfg.requiredKills;
          if (A) A.sfx("unlock");
          cleanup();
          setTimeout(() => onComplete(extra), 400);
        } else {
          state.status = "failed";
        }
      }
    }

    function drawEnemy(en) {
      // 창백한 유령 형체
      ctx.save();
      ctx.translate(en.x, en.y + Math.sin(en.wob) * 2);
      ctx.fillStyle = `hsla(${en.hue},35%,55%,0.9)`;
      ctx.shadowColor = `hsla(${en.hue},60%,40%,0.8)`;
      ctx.shadowBlur = 16;
      ctx.beginPath();
      ctx.arc(0, 0, en.r, Math.PI, 0);
      ctx.lineTo(en.r, en.r * 0.8);
      for (let k = 0; k <= 4; k++) {
        ctx.lineTo(en.r - (en.r / 2) * k, en.r * (k % 2 ? 0.5 : 0.8));
      }
      ctx.closePath();
      ctx.fill();
      ctx.shadowBlur = 0;
      // 눈
      ctx.fillStyle = "#0a0a0a";
      ctx.beginPath(); ctx.arc(-en.r * 0.35, -en.r * 0.1, en.r * 0.14, 0, 6.28); ctx.fill();
      ctx.beginPath(); ctx.arc(en.r * 0.35, -en.r * 0.1, en.r * 0.14, 0, 6.28); ctx.fill();
      ctx.restore();
    }

    function drawCrosshair() {
      const { x, y } = state.mouse;
      ctx.strokeStyle = "#e23b3b";
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(x, y, 13, 0, 6.28); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x - 20, y); ctx.lineTo(x - 6, y);
      ctx.moveTo(x + 6, y); ctx.lineTo(x + 20, y);
      ctx.moveTo(x, y - 20); ctx.lineTo(x, y - 6);
      ctx.moveTo(x, y + 6); ctx.lineTo(x, y + 20);
      ctx.stroke();
    }

    function render(elapsed) {
      ctx.clearRect(0, 0, W, H);
      // 바닥 안개
      ctx.fillStyle = "rgba(120,20,20,0.10)";
      ctx.fillRect(0, playerLine, W, H - playerLine);
      ctx.strokeStyle = "rgba(226,59,59,0.35)";
      ctx.beginPath(); ctx.moveTo(0, playerLine); ctx.lineTo(W, playerLine); ctx.stroke();

      for (const sp of state.splashes) {
        ctx.fillStyle = `rgba(200,30,30,${sp.life})`;
        ctx.beginPath(); ctx.arc(sp.x, sp.y, 26 * (1.2 - sp.life), 0, 6.28); ctx.fill();
      }
      for (const en of state.enemies) drawEnemy(en);

      drawCrosshair();

      if (state.status === "failed") {
        ctx.fillStyle = "rgba(0,0,0,0.7)";
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = "#e23b3b";
        ctx.textAlign = "center";
        ctx.font = "bold 34px sans-serif";
        ctx.fillText("처치 실패", W / 2, H / 2 - 14);
        ctx.fillStyle = "#c9cdd6";
        ctx.font = "16px sans-serif";
        ctx.fillText("화면을 클릭해 다시 도전", W / 2, H / 2 + 22);
      }
    }

    function updateHud(elapsed) {
      infoEl.textContent = `웨이브 ${waveIndex + 1} / ${totalWaves}`;
      timeEl.textContent = `남은 시간 ${Math.max(0, Math.ceil(cfg.timeLimit - elapsed))}`;
      hpEl.textContent = "❤".repeat(Math.max(0, state.hp)) || "💀";
      killsEl.textContent = `처치 ${state.kills} / ${cfg.requiredKills}` +
        (state.kills > cfg.requiredKills ? ` (+${state.kills - cfg.requiredKills})` : "");
    }

    let last = performance.now();
    function loop(now) {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const elapsed = (now - state.startT) / 1000;
      update(dt, elapsed);
      render(elapsed);
      updateHud(elapsed);
      raf = requestAnimationFrame(loop);
    }
    raf = requestAnimationFrame(loop);
  }

  window.Shooter = {
    /* difficulty cfg, 0-based wave index, 총 웨이브 수, 완료 콜백(extraKills) */
    start(canvas, cfg, waveIndex, totalWaves, onComplete) {
      startWave(canvas, cfg, waveIndex, totalWaves, onComplete);
    },
    stop() { if (raf) cancelAnimationFrame(raf); raf = null; },
  };
})();
