'use strict';

// =========================================================================
// 12. КОМПАС НА МІНІ-МАПІ + ВІДМАЛЬОВКА МІНІ-МАПИ ТА ВЕЛИКОЇ МАПИ
// =========================================================================
function updateMinimapCompass() {
  const cardinals = document.getElementById('compass-cardinals');
  const baseDot = document.getElementById('compass-base-dot');
  const towerDot = document.getElementById('compass-tower-dot');
  if (!cardinals || !baseDot || !towerDot) return;

  const yawDeg = (player.yaw * 180) / Math.PI;
  cardinals.setAttribute('transform', `rotate(${yawDeg.toFixed(1)} 50 50)`);

  const placeRingDot = (dotEl, wx, wz) => {
    const dx = wx - player.pos.x;
    const dz = wz - player.pos.z;
    const cos = Math.cos(player.yaw);
    const sin = Math.sin(player.yaw);
    const rx = dx * cos - dz * sin;
    const rz = dx * sin + dz * cos;
    const len = Math.hypot(rx, rz) || 1;
    const nx = rx / len;
    const ny = rz / len;
    dotEl.setAttribute('cx', (50 + nx * 47).toFixed(1));
    dotEl.setAttribute('cy', (50 + ny * 47).toFixed(1));
  };

  placeRingDot(baseDot, BASE_POS.x, BASE_POS.z);

  let nearestTower = TOWERS[0];
  let minDist = Infinity;
  for (let i = 0; i < TOWERS.length; i++) {
    const d = Math.hypot(TOWERS[i].x - player.pos.x, TOWERS[i].z - player.pos.z);
    if (d < minDist) {
      minDist = d;
      nearestTower = TOWERS[i];
    }
  }
  if (nearestTower) placeRingDot(towerDot, nearestTower.x, nearestTower.z);
}

function drawRadarOnCanvas(ctx, w, h, scale, rotateWithPlayer) {
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = '#14181e';
  ctx.fillRect(0, 0, w, h);

  ctx.save();
  ctx.translate(w / 2, h / 2);
  if (rotateWithPlayer) ctx.rotate(player.yaw);

  const cx = rotateWithPlayer ? player.pos.x : 0;
  const cz = rotateWithPlayer ? player.pos.z : 0;

  ctx.strokeStyle = 'rgba(255,255,255,0.06)';
  ctx.lineWidth = 1;
  for (let g = -300; g <= 300; g += 100) {
    ctx.beginPath();
    ctx.moveTo((g - cx) * scale, (-WORLD_HALF - cz) * scale);
    ctx.lineTo((g - cx) * scale, (WORLD_HALF - cz) * scale);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo((-WORLD_HALF - cx) * scale, (g - cz) * scale);
    ctx.lineTo((WORLD_HALF - cx) * scale, (g - cz) * scale);
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(239, 68, 68, 0.45)';
  ctx.lineWidth = 1.6;
  ctx.strokeRect((-WORLD_HALF - cx) * scale, (-WORLD_HALF - cz) * scale, WORLD_HALF * 2 * scale, WORLD_HALF * 2 * scale);

  if (!rotateWithPlayer) {
    ctx.fillStyle = 'rgba(148, 163, 184, 0.35)';
    for (let i = 0; i < worldTrees.length; i += 2) {
      const t = worldTrees[i];
      ctx.fillRect((t.x - cx) * scale - 1, (t.z - cz) * scale - 1, 2.2, 2.2);
    }
  }

  const bx = (BASE_POS.x - cx) * scale;
  const bz = (BASE_POS.z - cz) * scale;
  ctx.fillStyle = '#3b9eff';
  ctx.beginPath();
  ctx.arc(bx, bz, rotateWithPlayer ? 5.2 : 7.5, 0, Math.PI * 2);
  ctx.fill();

  const tx = (TANK_POS.x - cx) * scale;
  const tz = (TANK_POS.z - cz) * scale;
  ctx.fillStyle = '#94a3b8';
  

  // Квадроцикл ATV (оранжевий маркер)
  const qx = (atv.pos.x - cx) * scale;
  const qz = (atv.pos.z - cz) * scale;
  ctx.fillStyle = '#f97316';
  ctx.beginPath();
  ctx.arc(qx, qz, rotateWithPlayer ? 4.2 : 6, 0, Math.PI * 2);
  ctx.fill();

  TOWERS.forEach((tw) => {
    const wx = (tw.x - cx) * scale;
    const wz = (tw.z - cz) * scale;
    ctx.fillStyle = '#ffd43b';
    ctx.beginPath();
    ctx.arc(wx, wz, rotateWithPlayer ? 4.5 : 6.2, 0, Math.PI * 2);
    ctx.fill();
  });

  baits.forEach((b) => {
    ctx.fillStyle = '#eab308';
    ctx.beginPath();
    ctx.arc((b.pos.x - cx) * scale, (b.pos.z - cz) * scale, 3, 0, Math.PI * 2);
    ctx.fill();
  });

  [].forEach((a) => {
    const ax = (a.pos.x - cx) * scale;
    const az = (a.pos.z - cz) * scale;
    if (!a.alive) {
      ctx.fillStyle = '#f87171';
      ctx.beginPath();
      ctx.arc(ax, az, 3.6, 0, Math.PI * 2);
      ctx.fill();
    } else if (!rotateWithPlayer || Math.hypot(a.pos.x - player.pos.x, a.pos.z - player.pos.z) < 120) {
      ctx.fillStyle = a.spec.aggressive ? '#fb923c' : '#cbd5e1';
      ctx.beginPath();
      ctx.arc(ax, az, 2.7, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  ctx.restore();

  const px = rotateWithPlayer ? w / 2 : w / 2 + player.pos.x * scale;
  const pz = rotateWithPlayer ? h / 2 : h / 2 + player.pos.z * scale;
  ctx.save();
  ctx.translate(px, pz);
  if (!rotateWithPlayer) ctx.rotate(-player.yaw);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(0, -6.5);
  ctx.lineTo(4.5, 4.5);
  ctx.lineTo(0, 2);
  ctx.lineTo(-4.5, 4.5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function renderMiniAndFullMaps() {
  updateMinimapCompass();
  if (minimapCanvas) {
    const mctx = minimapCanvas.getContext('2d');
    drawRadarOnCanvas(mctx, minimapCanvas.width, minimapCanvas.height, 0.56, true);
  }
  const mapModal = document.getElementById('map-modal');
  if (mapModal && !mapModal.classList.contains('hidden') && fullmapCanvas) {
    const fctx = fullmapCanvas.getContext('2d');
    const sc = (fullmapCanvas.height - 32) / (WORLD_HALF * 2);
    drawRadarOnCanvas(fctx, fullmapCanvas.width, fullmapCanvas.height, sc, false);
  }
}

