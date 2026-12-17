'use strict';

// =========================================================================
// 11. ОНОВЛЕННЯ СВІТУ, ЗГРАЙ ПТАХІВ, ТВАРИН, КРОВОТЕЧІ ТА ATV
// =========================================================================
function findNearestInteraction() {
  if (state.ridingAtv) return null;

  const dBase = Math.hypot(player.pos.x - BASE_POS.x, player.pos.z - BASE_POS.z);
  if (dBase < BASE_INTERACT_RADIUS && Math.abs(player.pos.y - getTerrainHeight(BASE_POS.x, BASE_POS.z)) < 3) {
    return { type: 'base', label: 'Увійти на головну базу' };
  }

  for (let i = 0; i < animals.length; i++) {
    const a = animals[i];
    if (!a.alive && !a.collected) {
      const dist = Math.hypot(player.pos.x - a.pos.x, player.pos.z - a.pos.z);
      if (dist < 4.5) return { type: 'trophy', entity: a, label: `Підібрати (${a.spec.name})` };
    }
  }

  for (let i = 0; i < birds.length; i++) {
    const b = birds[i];
    if (!b.alive && !b.collected) {
      const dist = Math.hypot(player.pos.x - b.pos.x, player.pos.z - b.pos.z);
      if (dist < 4.5) return { type: 'trophy', entity: b, label: `Підібрати (${b.spec.name})` };
    }
  }

  for (let i = 0; i < TOWERS.length; i++) {
    const tw = TOWERS[i];
    const dist = Math.hypot(player.pos.x - tw.x, player.pos.z - tw.z);
    if (dist < 7.8) {
      if (state.activeTowerId === tw.id) {
        return { type: 'tower_down', tower: tw, label: 'Спуститися з вежі' };
      }
      return { type: 'tower_up', tower: tw, label: `Піднятися на ${tw.name}` };
    }
  }
  return null;
}

function toggleAtvRide() {
  if (state.ridingAtv) {
    state.ridingAtv = false;
    atv.speed = 0;
    const exitX = atv.pos.x + Math.cos(atv.yaw) * 1.9;
    const exitZ = atv.pos.z - Math.sin(atv.yaw) * 1.9;
    const safe = resolveHorizontalCollisions(exitX, exitZ, 0.45);
    player.pos.x = safe.x;
    player.pos.z = safe.z;
    player.pos.y = getTerrainHeight(player.pos.x, player.pos.z);
    if (weaponRig) weaponRig.visible = !state.binocularsActive;
    if (atv.headlight) atv.headlight.intensity = 0;
    showToast('Ви зійшли з квадроцикла');
    syncAllUI();
    return;
  }

  const dAtv = Math.hypot(player.pos.x - atv.pos.x, player.pos.z - atv.pos.z);
  if (dAtv < 4.5) {
    if (state.binocularsActive) toggleBinoculars(false);
    state.ridingAtv = true;
    state.isAiming = false;
    state.isCrouching = false;
    player.yaw = atv.yaw;
    updateScopeUI();
    if (weaponRig) weaponRig.visible = false;
    if (atv.headlight && (state.timeOfDay === 'night' || state.timeOfDay === 'sunset')) {
      atv.headlight.intensity = 3.2;
    }
    showToast('Ви сіли на ATV (джойстик — газ і кермо)');
    syncAllUI();
  }
}

function triggerNearestInteraction() {
  const target = findNearestInteraction();
  if (!target) return;

  if (target.type === 'base') {
    openBaseModal();
  } else if (target.type === 'trophy') {
    const a = target.entity;
    if (!dressing) {
      dressing = { a, t: 0, x: player.pos.x, z: player.pos.z };
      return;
    }
    if (dressing.t < 4) return;
    dressing = null;
    a.collected = true;
    a.goneFor = 0;
    const q = a.isBird ? 1 : ({ head: 1.15, vital: 1.35, body: 0.75 }[a.shot] || 1) * (0.85 + Math.random() * 0.3);
    const medal = q > 1.35 ? 'діамант' : q > 1.18 ? 'золото' : q > 0.98 ? 'срібло' : 'бронза';
    showToast(`Трофей: ${medal}`);
    if (a.mesh) a.mesh.visible = false;
    state.trophies.push({
      id: Date.now() + Math.random(),
      name: `${a.spec.name} (${medal})`,
      value: Math.round(a.spec.value * q)
    });
    playSound('coin');
    saveGameProgress(false);
    syncAllUI();
  } else if (target.type === 'tower_up') {
    const tw = target.tower;
    const gy = getTerrainHeight(tw.x, tw.z);
    player.pos.x = tw.x;
    player.pos.z = tw.z;
    player.pos.y = gy + tw.platY + 0.12;
    player.vel.y = 0;
    player.onGround = true;
    state.activeTowerId = tw.id;
    showToast(`Ви на ${tw.name}`);
  } else if (target.type === 'tower_down') {
    const tw = target.tower;
    player.pos.x = tw.x - 2.2;
    player.pos.z = tw.z + tw.halfSize + tw.stairRun + 0.8;
    player.pos.y = getTerrainHeight(player.pos.x, player.pos.z);
    player.vel.y = 0;
    player.onGround = true;
    state.activeTowerId = null;
    showToast('Ви спустилися з вежі');
  }
}

function dropBait() {
  if (state.ridingAtv) return;
  if (state.baitCount <= 0) {
    showToast('Прикормка закінчилась');
    return;
  }
  state.baitCount -= 1;
  const bx = player.pos.x - Math.sin(player.yaw) * 2.2;
  const bz = player.pos.z - Math.cos(player.yaw) * 2.2;
  const by = getTerrainHeight(bx, bz);
  let mesh = null;
  if (useThreeJS && window.THREE) {
    const T = window.THREE;
    mesh = new T.Group();
    const wood = new T.MeshStandardMaterial({ map: procTextures.bark, color: 0x9a6b3f });
    const grain = new T.MeshStandardMaterial({ color: 0xd9a521, roughness: 0.9 });
    const box = (w, h, d, x, y, z, m, rz = 0) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.rotation.z = rz; o.castShadow = true; mesh.add(o); };
    box(1.2, 0.08, 0.5, 0, 0.28, 0, wood);
    [-0.27, 0.27].forEach((z) => box(1.2, 0.18, 0.05, 0, 0.38, z, wood));
    [-0.58, 0.58].forEach((x) => { box(0.08, 1.3, 0.08, x, 0.65, 0, wood); });
    [-1, 1].forEach((k) => box(0.8, 0.05, 0.7, k * 0.35, 1.38, 0, wood, -k * 0.45));
    for (let i = 0; i < 60; i++) box(0.05, 0.05, 0.05, Math.random() - 0.5, 0.34 + Math.random() * 0.05, (Math.random() - 0.5) * 0.4, grain, Math.random());
    mesh.position.set(bx, by, bz);
    scene.add(mesh);
  }
  baits.push({ pos: { x: bx, y: by, z: bz }, timer: 75, mesh });
  saveGameProgress(false);
  syncAllUI();
}

function useAnimalCaller() {
  if (state.ridingAtv) return;
  playSound('call');
  animals.forEach((a) => {
    if (!a.alive) return;
    const dist = Math.hypot(a.pos.x - player.pos.x, a.pos.z - player.pos.z);
    if (dist < 110 && a.aiState !== 'flee') {
      a.aiState = 'lured';
      a.lureTarget = { x: player.pos.x, z: player.pos.z };
      a.aiTimer = 14;
    }
  });
}

function updateScopeUI() {
  const pipControls = document.getElementById('pip-zoom-controls');
  const pipLabel = document.getElementById('pip-zoom-label');
  const aimBtn = document.getElementById('hud-el-aim');
  const centerDot = document.getElementById('center-dot');

  const wId = getActiveWeaponId();
  const spec = getActiveWeaponSpec();
  const upg = state.upgrades[wId] || { scope: false };
  const hasPipScope = Boolean(upg.scope && animatedParts.scopeGroup);
  const ironOnly = Boolean(animatedParts.ironOnly) || Boolean(spec.forceIron);

  // Біла точка: ховаємо в оптиці/біноклі; при механічному прицілі (Сайга) лишаємо —
  // вона збігається з лінією «цілик → мушка»
  if (centerDot) {
    const hideDot = state.binocularsActive || (state.isAiming && hasPipScope);
    centerDot.style.display = hideDot ? 'none' : 'block';
    if (state.isAiming && ironOnly && !hasPipScope) {
      centerDot.style.opacity = '0.95';
    } else if (!state.isAiming) {
      centerDot.style.opacity = '1';
    }
  }

  if (aimBtn) {
    aimBtn.classList.toggle('border-white/70', state.isAiming);
    aimBtn.classList.toggle('bg-white/20', state.isAiming);
  }

  if (pipControls) {
    if (state.isAiming && hasPipScope && !state.binocularsActive) {
      pipControls.classList.remove('hidden');
      if (pipLabel) {
        const baseMag = Math.max(2, Math.round(72 / spec.scopeFov));
        pipLabel.textContent = `${(baseMag * state.pipZoomMult).toFixed(1)}x`;
      }
    } else {
      pipControls.classList.add('hidden');
    }
  }
}

