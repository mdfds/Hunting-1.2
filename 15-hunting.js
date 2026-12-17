'use strict';

function distPointToSegment3D(px, py, pz, ax, ay, az, bx, by, bz) {
  const abx = bx - ax;
  const aby = by - ay;
  const abz = bz - az;
  const apx = px - ax;
  const apy = py - ay;
  const apz = pz - az;
  const abLenSq = abx * abx + aby * aby + abz * abz;
  if (abLenSq < 0.000001) return Math.hypot(apx, apy, apz);
  const t = Math.max(0, Math.min(1, (apx * abx + apy * aby + apz * abz) / abLenSq));
  const cx = ax + abx * t;
  const cy = ay + aby * t;
  const cz = az + abz * t;
  return Math.hypot(px - cx, py - cy, pz - cz);
}

let dressing = null;
const ORGANS = {
  brain: { name: 'Мозок', bleed: 0.3, color: '#f472b6' }, spine: { name: 'Хребет', bleed: 0.2, color: '#e2e8f0' },
  heart: { name: 'Серце', bleed: 0.3, color: '#ef4444' }, lungs: { name: 'Легені', bleed: 0.1, color: '#fb7185' },
  liver: { name: 'Печінка', bleed: 0.035, color: '#b45309' }, stomach: { name: 'Шлунок і кишки', bleed: 0.012, color: '#84cc16' },
  muscle: { name: 'М’язи', bleed: 0.006, color: '#f97316' }, legs: { name: 'Кінцівка', bleed: 0.004, color: '#fbbf24' }
};
// [висота тулуба, пів довжини, радіус, голова вперед, голова вгору]
const BODY = { deer: [0.94, 0.62, 0.31, 0.95, 1.58], boar: [0.63, 0.6, 0.39, 0.95, 0.6], bear: [0.77, 0.7, 0.48, 0.95, 0.92], fox: [0.5, 0.48, 0.21, 0.62, 0.7], hare: [0.33, 0.36, 0.24, 0.36, 0.49] };

function organShapes(type) {
  const [h, l, r, hf, hh] = BODY[type];
  return {
    brain: [hf, hh, r * 0.45], heart: [l * 0.55, h - r * 0.45, r * 0.34], lungs: [l * 0.42, h + r * 0.12, r * 0.55],
    liver: [0, h - r * 0.1, r * 0.45], stomach: [-l * 0.45, h - r * 0.15, r * 0.6]
  };
}

// проходимо кулею крізь тіло й збираємо все, що вона зачепила
function traceOrgans(a, x1, y1, z1, x2, y2, z2) {
  const sc = a.spec.scale;
  const [h, l, r] = BODY[a.spec.model || a.spec.type];
  const shapes = organShapes(a.spec.model || a.spec.type);
  let dx = x2 - x1, dy = y2 - y1, dz = z2 - z1;
  const len = Math.hypot(dx, dy, dz) || 1;
  dx /= len; dy /= len; dz /= len;
  const mid = (a.pos.x - x1) * dx + (a.pos.y + h * sc - y1) * dy + (a.pos.z - z1) * dz;
  const sin = Math.sin(a.yaw), cos = Math.cos(a.yaw);
  const found = new Set();
  const points = [];
  for (let t = mid - 2.5; t <= mid + 2.5; t += 0.04) {
    const px = x1 + dx * t - a.pos.x, py = y1 + dy * t - a.pos.y, pz = z1 + dz * t - a.pos.z;
    const f = (px * sin + pz * cos) / sc, u = py / sc, side = (px * cos - pz * sin) / sc;
    let part = null;
    Object.entries(shapes).forEach(([key, [of, ou, or]]) => {
      if (Math.hypot(f - of, u - ou, side) < or) { found.add(key); part = key; }
    });
    if (Math.abs(f) < l && Math.abs(side) < r * 0.25 && Math.abs(u - (h + r * 0.8)) < r * 0.2) { found.add('spine'); part = 'spine'; }
    if (!part && Math.abs(f) < l * 1.15 && Math.abs(side) < r && Math.abs(u - h) < r) part = 'muscle';
    if (!part && Math.abs(f) < l && Math.abs(side) < r && u > 0 && u < h - r) part = 'legs';
    if (part) points.push([f, u]);
  }
  if (!found.size) found.add(points.length && points.every((q) => q[1] < h - r) ? 'legs' : 'muscle');
  a.wounds = a.wounds || { hits: [], organs: new Set() };
  found.forEach((o) => a.wounds.organs.add(o));
  a.wounds.hits.push(points.length ? points[Math.floor(points.length / 2)] : [0, h]);
  return [...found];
}

function killAnimal(a, cause) {
  a.hp = 0;
  a.alive = false;
  a.bleeding = 0;
  if (a.mesh) a.mesh.rotation.z = Math.PI / 2;
  triggerStandoffHitmarker(true);
  if (a.wounds) showWoundReport(a, cause);
}

let reportEl = null;
let reportTimer = null;
function showWoundReport(a, cause) {
  const [h, l, r, hf, hh] = BODY[a.spec.model || a.spec.type];
  const k = 100, X = (f) => (130 + f * k).toFixed(0), Y = (u) => (185 - u * k).toFixed(0);
  const hit = a.wounds.organs;
  const circle = ([f, u, rad], key) => `<circle cx="${X(f)}" cy="${Y(u)}" r="${(rad * k).toFixed(0)}" fill="${hit.has(key) ? ORGANS[key].color : '#475569'}" opacity="${hit.has(key) ? 0.95 : 0.5}"/>`;
  const legs = [-0.7, -0.45, 0.5, 0.75].map((m) => `<line x1="${X(m * l)}" y1="${Y(h - r * 0.5)}" x2="${X(m * l)}" y2="${Y(0)}" stroke="#334155" stroke-width="9" stroke-linecap="round"/>`).join('');
  const shapes = organShapes(a.spec.model || a.spec.type);
  const svg = `<svg viewBox="0 0 270 200" style="width:100%;max-height:42vh">${legs}
    <line x1="${X(l * 0.8)}" y1="${Y(h)}" x2="${X(hf)}" y2="${Y(hh)}" stroke="#334155" stroke-width="${(r * 80).toFixed(0)}" stroke-linecap="round"/>
    <ellipse cx="${X(0)}" cy="${Y(h)}" rx="${(l * k * 1.15).toFixed(0)}" ry="${(r * k * 1.05).toFixed(0)}" fill="#334155"/>
    <circle cx="${X(hf)}" cy="${Y(hh)}" r="${(r * 65).toFixed(0)}" fill="#334155"/>
    <line x1="${X(-l)}" y1="${Y(h + r * 0.8)}" x2="${X(l)}" y2="${Y(h + r * 0.8)}" stroke="${hit.has('spine') ? '#fff' : '#64748b'}" stroke-width="3" stroke-dasharray="5 2"/>
    ${['stomach', 'liver', 'lungs', 'heart', 'brain'].map((key) => circle(shapes[key], key)).join('')}
    ${a.wounds.hits.map(([f, u]) => `<circle cx="${X(f)}" cy="${Y(u)}" r="3.5" fill="#fff" stroke="#dc2626" stroke-width="2.5"/>`).join('')}</svg>`;
  if (!reportEl) {
    reportEl = document.createElement('div');
    reportEl.className = 'so2-modal fixed top-14 left-1/2 -translate-x-1/2 z-30 w-64 p-2 text-[11px]';
    reportEl.addEventListener('click', () => reportEl.classList.add('hidden'));
    document.body.appendChild(reportEl);
  }
  reportEl.innerHTML = `<div class="font-extrabold">${a.spec.name}: ${cause}</div>${svg}<div>Пошкоджено: ${[...hit].map((o) => ORGANS[o].name).join(', ')}</div><div class="text-slate-400">Торкніться, щоб закрити</div>`;
  reportEl.classList.remove('hidden');
  clearTimeout(reportTimer);
  reportTimer = setTimeout(() => reportEl.classList.add('hidden'), 7000);
}
let windAngle = Math.random() * 6.28;
let breathHeld = false;
let breath = 1; // 1 = повний запас (~10 с затримки)
const BREATH_HOLD_SECONDS = 10;
let swayX = 0;
let swayY = 0;
let windEl = null;
let breathBtn = null;

function updateFieldcraft(dt) {
  const now = performance.now() * 0.001;
  if (!breathBtn) {
    breathBtn = document.createElement('button');
    breathBtn.className = 'so2-btn so2-panel hidden fixed top-[140px] left-4 z-20 w-[68px] h-10 text-[11px] font-extrabold';
    breathBtn.textContent = 'ПОДИХ';
    breathBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); breathHeld = true; });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach((n) => breathBtn.addEventListener(n, () => { breathHeld = false; }));
    document.body.append(breathBtn);
  }

  // Затримка подиху: ~10 с у прицілі (Shift на ПК або кнопка ПОДИХ)
  const showBreathUi = state.isAiming && !state.ridingAtv;
  breathBtn.classList.toggle('hidden', !showBreathUi || settings.controlMode === 'pc');
  const holding = breathHeld && state.isAiming && breath > 0.02;
  // витрата: 10 с до нуля; відновлення повільніше
  breath = Math.max(0, Math.min(1, breath + dt * (holding ? -(1 / BREATH_HOLD_SECONDS) : 0.12)));
  breathBtn.style.opacity = String(0.35 + breath * 0.65);

  const barWrap = document.getElementById('breath-hold-bar-wrap');
  const barFill = document.getElementById('breath-hold-bar-fill');
  const barLabel = document.getElementById('breath-hold-label');
  if (barWrap && barFill) {
    if (showBreathUi) {
      barWrap.classList.add('visible');
      barFill.style.width = `${Math.round(breath * 100)}%`;
      const secsLeft = Math.max(0, breath * BREATH_HOLD_SECONDS);
      if (barLabel) {
        barLabel.textContent = holding
          ? `Затримка подиху ${secsLeft.toFixed(1)}с`
          : (settings.controlMode === 'pc' ? 'Shift — затримати подих' : 'Затримка подиху');
      }
      barFill.style.background = breath < 0.2
        ? 'linear-gradient(90deg, #f97316, #ef4444)'
        : (holding ? 'linear-gradient(90deg, #38bdf8, #f8fafc)' : 'linear-gradient(90deg, #64748b, #94a3b8)');
    } else {
      barWrap.classList.remove('visible');
    }
  }

  const amp = state.isAiming
    ? (holding ? 0.00035 : (prone ? 0.0006 : 0.007)) * (1.6 - player.stamina / 170)
    : 0;
  const nx = Math.sin(now * 1.3) * amp, ny = Math.sin(now * 2.1) * amp * 0.7;
  player.yaw += nx - swayX;
  player.pitch += ny - swayY;
  swayX = nx;
  swayY = ny;

  animals.forEach((a) => {
    if (a.collected) {
      // нова тварина приходить в угіддя через кілька хвилин
      a.goneFor = (a.goneFor || 0) + dt;
      if (a.goneFor < 150) return;
      const ang = Math.random() * 6.28, r = 120 + Math.random() * 150;
      Object.assign(a, { wounds: null, collected: false, alive: true, hp: a.maxHp, bleeding: 0, shot: null, aiState: 'wander', goneFor: 0 });
      a.pos.x = Math.cos(ang) * r;
      a.pos.z = Math.sin(ang) * r;
      a.pos.y = getTerrainHeight(a.pos.x, a.pos.z);
      if (a.mesh) { a.mesh.visible = true; a.mesh.rotation.z = 0; a.mesh.position.set(a.pos.x, a.pos.y, a.pos.z); }
      return;
    }
  });

  if (dressing) {
    if (Math.hypot(player.pos.x - dressing.x, player.pos.z - dressing.z) > 1) {
      dressing = null;
      showToast('Розбирання перервано');
    } else {
      dressing.t += dt;
      showToast(`Оформлення здобичі… ${Math.min(100, Math.round(dressing.t * 25))}%`);
      if (dressing.t >= 4) triggerNearestInteraction();
    }
  }
}

