'use strict';

// =========================================================================
// 6. РЕЛЬЄФ (700x700 М), ПОВНІ КОЛІЗІЇ ДЛЯ ВСІХ ОБ'ЄКТІВ, 4 ВЕЖІ, БАЗА ТА ATV
// =========================================================================
function addBoxCollider(cx, cz, halfX, halfZ) {
  worldBoxes.push({ cx, cz, hx: halfX, hz: halfZ });
}

function resolveHorizontalCollisions(x, z, radius) {
  let nx = x;
  let nz = z;

  for (let i = 0; i < worldObstacles.length; i++) {
    const ob = worldObstacles[i];
    if (ob.post && !state.ridingAtv && player.pos.y > getTerrainHeight(ob.x, ob.z) + 0.6) continue;
    const dx = nx - ob.x;
    const dz = nz - ob.z;
    const dist = Math.hypot(dx, dz);
    const minDist = ob.r + radius;
    if (dist < minDist) {
      if (dist > 0.0001) {
        nx = ob.x + (dx / dist) * minDist;
        nz = ob.z + (dz / dist) * minDist;
      } else {
        nx += minDist;
      }
    }
  }

  for (let i = 0; i < worldBoxes.length; i++) {
    const b = worldBoxes[i];
    const dx = nx - b.cx;
    const dz = nz - b.cz;
    const ox = b.hx + radius - Math.abs(dx);
    const oz = b.hz + radius - Math.abs(dz);
    if (ox > 0 && oz > 0) {
      if (ox < oz) {
        nx += dx >= 0 ? ox : -ox;
      } else {
        nz += dz >= 0 ? oz : -oz;
      }
    }
  }

  if (!state.ridingAtv) {
    const adx = nx - atv.pos.x;
    const adz = nz - atv.pos.z;
    const adist = Math.hypot(adx, adz);
    const minAtv = 1.25 + radius;
    if (adist < minAtv && adist > 0.0001) {
      nx = atv.pos.x + (adx / adist) * minAtv;
      nz = atv.pos.z + (adz / adist) * minAtv;
    }
  }

  for (let i = 0; i < animals.length; i++) {
    const a = animals[i];
    if (a.collected) continue;
    const dx = nx - a.pos.x;
    const dz = nz - a.pos.z;
    const dist = Math.hypot(dx, dz);
    const minDist = (a.spec.colRadius || 0.85) + radius;
    if (dist < minDist) {
      if (dist > 0.0001) {
        nx = a.pos.x + (dx / dist) * minDist;
        nz = a.pos.z + (dz / dist) * minDist;
      } else {
        nx += minDist;
      }
    }
  }

  return { x: nx, z: nz };
}

function getTerrainHeight(x, z) {
  const distBase = Math.hypot(x - BASE_POS.x, z - BASE_POS.z);
  const baseFlatten = Math.min(1, Math.max(0, (distBase - 16) / 18));

  const distTank = Math.hypot(x - TANK_POS.x, z - TANK_POS.z);
  const tankFlatten = Math.min(1, Math.max(0, (distTank - 8) / 14));

  let towerFlatten = 1;
  for (let i = 0; i < TOWERS.length; i++) {
    const tw = TOWERS[i];
    const dt = Math.hypot(x - (tw.x - 1.1), z - (tw.z + 2.8));
    const f = Math.min(1, Math.max(0, (dt - 9.5) / 14));
    if (f < towerFlatten) towerFlatten = f;
  }

  const edgeDist = Math.max(Math.abs(x), Math.abs(z));
  const edgeFlatten = Math.min(1, Math.max(0, (WORLD_HALF - edgeDist) / 42));

  const h1 = Math.sin(x * 0.022) * Math.cos(z * 0.022) * 4.8;
  const h2 = Math.sin(x * 0.06 + 1.2) * Math.sin(z * 0.056) * 1.7;
  const ridge = Math.cos((x - z) * 0.015) * 2.8;
  let bank = 1, dig = 0;
  CANALS.forEach((c) => {
    const d = Math.abs(x - canalX(c, z));
    bank = Math.min(bank, Math.min(1, Math.max(0, (d - 7) / 12)));
    dig = Math.max(dig, Math.min(1, Math.max(0, (8 - d) / 5)));
  });
  const up = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  const west = up(70, 420, -x);
  const mountain = west * (46 + 12 * Math.sin(z * 0.013) + 5 * Math.sin(x * 0.045) * Math.sin(z * 0.04))
    + up(300, 495, Math.abs(z)) * (22 + 8 * Math.sin(x * 0.021)) + up(370, 495, x) * 30;
  return (h1 + h2 + ridge) * baseFlatten * tankFlatten * towerFlatten * edgeFlatten * bank - dig * 2.2 + mountain * bank;
}

function getTankSurfaceHeight(x, z) {
  return -999;
  const dx = x - TANK_POS.x;
  const dz = z - TANK_POS.z;
  const cos = Math.cos(-TANK_POS.yaw);
  const sin = Math.sin(-TANK_POS.yaw);
  const lx = dx * cos - dz * sin;
  const lz = dx * sin + dz * cos;
  const baseY = getTerrainHeight(TANK_POS.x, TANK_POS.z);

  if (Math.hypot(lx, lz + 0.15) < 1.38) return baseY + 2.38;
  if (Math.abs(lx) < 1.78 && Math.abs(lz) < 3.45) return baseY + 1.48;
  return -999;
}

function getTowerWalkHeight(x, z) {
  for (let i = 0; i < TOWERS.length; i++) {
    const tw = TOWERS[i];
    const gy = getTerrainHeight(tw.x, tw.z);
    const lx = x - tw.x;
    const lz = z - tw.z;

    if (Math.abs(lx) <= tw.halfSize && Math.abs(lz) <= tw.halfSize) {
      return { y: gy + tw.platY + 0.12, tower: tw, onDeck: true };
    }
    if (lx >= -2.85 && lx <= -1.55 && lz >= tw.halfSize - 0.15 && lz <= tw.halfSize + tw.stairRun + 0.35) {
      const clampedZ = Math.max(tw.halfSize, Math.min(tw.halfSize + tw.stairRun, lz));
      const progressUp = 1 - (clampedZ - tw.halfSize) / tw.stairRun;
      return { y: gy + progressUp * (tw.platY + 0.12), tower: tw, onDeck: false };
    }
  }
  return null;
}

function getActiveWeaponId() {
  return state.weaponSlots[state.activeSlotIndex] || state.weaponSlots[0];
}

function getActiveWeaponSpec() {
  return WEAPONS[getActiveWeaponId()] || WEAPONS.remington700;
}

