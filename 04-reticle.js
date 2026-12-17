'use strict';

// =========================================================================
// 3. СІТКА ОПТИЧНОГО ПРИЦІЛУ PiP + ХІТМАРКЕРИ STANDOFF 2
// =========================================================================
function redrawScopeReticleCanvas() {
  if (!reticleCtx || !reticleCanvas) return;
  const s = reticleCanvas.width;
  const cx = s * 0.5;
  const cy = s * 0.5;
  reticleCtx.clearRect(0, 0, s, s);

  const vig = reticleCtx.createRadialGradient(cx, cy, s * 0.4, cx, cy, s * 0.5);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(0.85, 'rgba(0,0,0,0.06)');
  vig.addColorStop(1, 'rgba(0,0,0,0.75)');
  reticleCtx.fillStyle = vig;
  reticleCtx.fillRect(0, 0, s, s);

  reticleCtx.strokeStyle = 'rgba(15, 23, 42, 0.85)';
  reticleCtx.lineWidth = 1.6;
  reticleCtx.beginPath();
  reticleCtx.moveTo(14, cy);
  reticleCtx.lineTo(s - 14, cy);
  reticleCtx.moveTo(cx, 14);
  reticleCtx.lineTo(cx, s - 14);
  reticleCtx.stroke();

  reticleCtx.strokeStyle = 'rgba(10, 14, 20, 0.96)';
  reticleCtx.lineWidth = 4.2;
  reticleCtx.beginPath();
  reticleCtx.moveTo(0, cy);
  reticleCtx.lineTo(s * 0.24, cy);
  reticleCtx.moveTo(s * 0.76, cy);
  reticleCtx.lineTo(s, cy);
  reticleCtx.moveTo(cx, s * 0.76);
  reticleCtx.lineTo(cx, s);
  reticleCtx.stroke();

  reticleCtx.fillStyle = 'rgba(15, 23, 42, 0.92)';
  for (let d = -3; d <= 3; d++) {
    if (d === 0) continue;
    reticleCtx.beginPath();
    reticleCtx.arc(cx + d * 24, cy, 2.3, 0, Math.PI * 2);
    reticleCtx.arc(cx, cy + d * 24, 2.3, 0, Math.PI * 2);
    reticleCtx.fill();
  }

  reticleCtx.fillStyle = '#ffffff';
  reticleCtx.beginPath();
  reticleCtx.arc(cx, cy, 2.5, 0, Math.PI * 2);
  reticleCtx.fill();

  if (hitmarkerState.active && hitmarkerState.timer > 0) {
    const progress = 1 - hitmarkerState.timer / hitmarkerState.duration;
    const alpha = Math.max(0, 1 - progress * 0.9);
    const spread = (hitmarkerState.isKill ? 13 : 9) + progress * (hitmarkerState.isKill ? 15 : 9);
    const tickLen = hitmarkerState.isKill ? 13 : 10;

    reticleCtx.save();
    reticleCtx.strokeStyle = hitmarkerState.isKill
      ? `rgba(255, 42, 56, ${alpha})`
      : `rgba(255, 255, 255, ${alpha})`;
    reticleCtx.lineWidth = 3.0;
    reticleCtx.lineCap = 'round';

    [Math.PI * 0.25, Math.PI * 0.75, -Math.PI * 0.25, -Math.PI * 0.75].forEach((ang) => {
      const cos = Math.cos(ang);
      const sin = Math.sin(ang);
      reticleCtx.beginPath();
      reticleCtx.moveTo(cx + cos * spread, cy + sin * spread);
      reticleCtx.lineTo(cx + cos * (spread + tickLen), cy + sin * (spread + tickLen));
      reticleCtx.stroke();
    });
    reticleCtx.restore();
  }

  if (procTextures.reticle) procTextures.reticle.needsUpdate = true;
}

function triggerStandoffHitmarker(isKill) {
  if (isKill) {
    [45, 135, 225, 315].forEach((r) => {
      const el = document.createElement('div');
      el.className = 'kill-arrow';
      el.style.setProperty('--r', `${r}deg`);
      document.body.appendChild(el);
      setTimeout(() => el.remove(), 950);
    });
  }
  return;
  hitmarkerState.active = true;
  hitmarkerState.isKill = Boolean(isKill);
  hitmarkerState.duration = isKill ? 0.34 : 0.22;
  hitmarkerState.timer = hitmarkerState.duration;
  redrawScopeReticleCanvas();
}

function updateHitmarkerVisuals(dt) {
  const container = document.getElementById('hitmarker-container');
  if (!hitmarkerState.active) {
    if (container) container.style.opacity = '0';
    return;
  }
  hitmarkerState.timer -= dt;
  if (hitmarkerState.timer <= 0) {
    hitmarkerState.active = false;
    hitmarkerState.timer = 0;
    if (container) container.style.opacity = '0';
    redrawScopeReticleCanvas();
    return;
  }

  const progress = 1 - hitmarkerState.timer / hitmarkerState.duration;
  const alpha = Math.max(0, 1 - progress * 0.9);
  const offset = (hitmarkerState.isKill ? 11 : 8) + progress * (hitmarkerState.isKill ? 11 : 7);
  const color = hitmarkerState.isKill ? '#ff2a38' : '#ffffff';

  if (container) {
    container.style.opacity = String(alpha);
    const ticks = container.querySelectorAll('.hm-tick');
    if (ticks.length === 4) {
      ticks[0].style.backgroundColor = color;
      ticks[0].style.transform = `rotate(45deg) translateX(-${offset}px)`;
      ticks[1].style.backgroundColor = color;
      ticks[1].style.transform = `rotate(-45deg) translateX(${offset}px)`;
      ticks[2].style.backgroundColor = color;
      ticks[2].style.transform = `rotate(-45deg) translateX(-${offset}px)`;
      ticks[3].style.backgroundColor = color;
      ticks[3].style.transform = `rotate(45deg) translateX(${offset}px)`;
    }
  }
  redrawScopeReticleCanvas();
}

