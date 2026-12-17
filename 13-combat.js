'use strict';

// =========================================================================
// 10. БІНОКЛЬ (4x–20x + ТЕПЛОВІЗОР), СТРІЛЬБА З ТРАСЕРАМИ ТА ЗАТВОРОМ
// =========================================================================
function applyThermalMaterials(enable) {
  if (!useThreeJS || !scene) return;
  const THREE = window.THREE;

  if (enable) {
    scene.background.setHex(0x040b18);
    if (scene.fog) scene.fog.color.setHex(0x040b18);
    if (skyDome) skyDome.visible = false;
    if (sunMesh) sunMesh.visible = false;
    if (sunHalo) sunHalo.visible = false;
    if (hemiLight) hemiLight.intensity = 0.25;
    if (sunLight) sunLight.intensity = 0.25;

    const hotMat = new THREE.MeshBasicMaterial({ color: 0xff6b00 });
    const deadMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });

    animals.forEach((a) => {
      if (!a.mesh || a.collected) return;
      a.mesh.traverse((c) => {
        if (c.isMesh) {
          if (!c.userData.origMat) c.userData.origMat = c.material;
          c.material = a.alive ? hotMat : deadMat;
        }
      });
    });
    birds.forEach((b) => {
      if (!b.mesh || b.collected) return;
      b.mesh.traverse((c) => {
        if (c.isMesh) {
          if (!c.userData.origMat) c.userData.origMat = c.material;
          c.material = b.alive ? hotMat : deadMat;
        }
      });
    });
  } else {
    if (skyDome) skyDome.visible = true;
    if (sunMesh) sunMesh.visible = true;
    applyAtmosphereSettings();

    animals.forEach((a) => {
      if (!a.mesh) return;
      a.mesh.traverse((c) => {
        if (c.isMesh && c.userData.origMat) c.material = c.userData.origMat;
      });
    });
    birds.forEach((b) => {
      if (!b.mesh) return;
      b.mesh.traverse((c) => {
        if (c.isMesh && c.userData.origMat) c.material = c.userData.origMat;
      });
    });
  }
}

function toggleBinoculars(forceState) {
  const next = typeof forceState === 'boolean' ? forceState : !state.binocularsActive;
  state.binocularsActive = next;
  if (next) {
    state.isAiming = false;
    updateScopeUI();
  } else if (state.thermalActive) {
    state.thermalActive = false;
    applyThermalMaterials(false);
  }

  const overlay = document.getElementById('binoculars-overlay');
  const binoBtn = document.getElementById('hud-el-binoculars');
  if (overlay) overlay.classList.toggle('hidden', !next);
  if (binoBtn) {
    binoBtn.classList.toggle('border-white/70', next);
    binoBtn.classList.toggle('bg-white/20', next);
  }
  if (weaponRig) weaponRig.visible = !next;
  updateScopeUI();
  updateBinocularsUI();
}

function updateBinocularsUI() {
  const zLabel = document.getElementById('bino-zoom-label');
  const mLabel = document.getElementById('bino-mode-label');
  const slider = document.getElementById('bino-zoom-slider');
  const thermBtn = document.getElementById('btn-bino-thermal');
  const mask = document.getElementById('bino-mask');

  if (zLabel) zLabel.textContent = `БІНОКЛЬ ${state.binoZoom.toFixed(1)}x`;
  if (slider) slider.value = String(state.binoZoom);
  if (mLabel) {
    mLabel.textContent = state.thermalActive ? 'ТЕПЛОВІЗОР FLIR' : 'ДЕННИЙ КАНАЛ';
    mLabel.className = state.thermalActive ? 'text-amber-300' : 'text-slate-300';
  }
  if (thermBtn) {
    thermBtn.className = state.thermalActive
      ? 'so2-btn px-3 h-9 rounded bg-amber-500 text-slate-950 text-[11px] font-extrabold uppercase'
      : 'so2-btn px-3 h-9 rounded bg-white/10 border border-white/20 text-[11px] font-extrabold text-slate-200 uppercase';
  }
  if (mask) {
    mask.classList.toggle('thermal-tint', state.thermalActive);
  }
}

function spawnBloodSplatterOnGround(x, z) {
  if (!useThreeJS || !window.THREE || !scene) return;
  const THREE = window.THREE;
  const y = getTerrainHeight(x, z) + 0.04;
  const decal = new THREE.Mesh(
    new THREE.CircleGeometry(0.28 + Math.random() * 0.24, 10),
    new THREE.MeshBasicMaterial({ color: 0x881337, transparent: true, opacity: 0.88, depthWrite: false })
  );
  decal.rotation.x = -Math.PI / 2;
  decal.position.set(x, y, z);
  scene.add(decal);
  bloodDecals.push({ mesh: decal, timer: 180 });
  if (bloodDecals.length > 80) {
    const old = bloodDecals.shift();
    if (old && old.mesh) scene.remove(old.mesh);
  }
}

function startReload() {
  if (state.ridingAtv) return;
  const wId = getActiveWeaponId();
  const spec = getActiveWeaponSpec();
  if (state.isReloading || state.boltCycleTimer > 0 || state.switchTimer > 0) return;
  const missing = spec.magSize - state.ammo[wId];
  if (missing <= 0) return;

  state.isReloading = true;
  state.needsBoltCycle = false;
  state.reloadShellsToLoad = missing;

  // Час перезарядки залежить від кількості патронів, яких не вистачає (1..5)!
  if (wId === 'mossberg500' || wId === 'remington700') {
    state.reloadDuration = 1.2 + missing * 0.55;
  } else {
    state.reloadDuration = spec.reloadTime;
  }
  state.reloadTimer = state.reloadDuration;
  state.isAiming = false;
  updateScopeUI();
  playSound('reload');
}

function createFlyingProjectileMesh(spec) {
  const THREE = window.THREE;
  if (spec.isBow || spec.isCrossbow) {
    const arrowGrp = new THREE.Group();
    const shaftLen = spec.isBow ? 0.85 : 0.56;
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.012, 0.012, shaftLen, 8),
      new THREE.MeshBasicMaterial({ color: 0xf97316 })
    );
    shaft.rotation.x = Math.PI / 2;
    const tip = new THREE.Mesh(
      new THREE.ConeGeometry(0.028, 0.09, 6),
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    tip.rotation.x = Math.PI / 2;
    tip.position.z = shaftLen * 0.5 + 0.04;
    const fletch = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.06, 0.14),
      new THREE.MeshBasicMaterial({ color: 0xef4444 })
    );
    fletch.position.z = -shaftLen * 0.42;
    arrowGrp.add(shaft, tip, fletch);
    return arrowGrp;
  }

  const tracerGrp = new THREE.Group();
  const core = new THREE.Mesh(
    new THREE.CylinderGeometry(0.022, 0.022, 0.85, 8),
    new THREE.MeshBasicMaterial({ color: 0xff4500 })
  );
  core.rotation.x = Math.PI / 2;
  const glow = new THREE.Mesh(
    new THREE.SphereGeometry(0.045, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xffa500 })
  );
  glow.position.z = 0.36;
  tracerGrp.add(core, glow);
  return tracerGrp;
}

const casings = [];
function ejectCasing(shotshell) {
  const THREE = window.THREE;
  if (!useThreeJS || !animatedParts.gunGroup) return;
  const m = new THREE.Mesh(new THREE.CylinderGeometry(shotshell ? 0.012 : 0.007, shotshell ? 0.012 : 0.007, shotshell ? 0.045 : 0.05, 12),
    new THREE.MeshStandardMaterial({ color: shotshell ? 0xc0261c : 0xd9a520, metalness: 0.6, roughness: 0.3, emissive: 0x221100 }));
  camera.updateMatrixWorld(true);
  m.position.copy(camera.worldToLocal(animatedParts.gunGroup.localToWorld(new THREE.Vector3(0.03, 0.04, 0.03))));
  camera.add(m);
  casings.push({ m, life: 0.9, v: new THREE.Vector3(0.55 + Math.random() * 0.2, 0.55, 0.1) });
}
function updateCasings(dt) {
  for (let i = casings.length - 1; i >= 0; i--) {
    const c = casings[i];
    c.life -= dt;
    c.v.y -= 2.6 * dt;
    c.m.position.addScaledVector(c.v, dt);
    c.m.rotation.x += dt * 14;
    c.m.rotation.z += dt * 9;
    if (c.life <= 0) { camera.remove(c.m); casings.splice(i, 1); }
  }
}

function performShot() {
  if (state.ridingAtv) return;
  if (state.binocularsActive) toggleBinoculars(false);

  const wId = getActiveWeaponId();
  const spec = getActiveWeaponSpec();
  if (state.isReloading || state.fireCooldown > 0 || state.boltCycleTimer > 0) return;

  // Болтова гвинтівка: після кожного пострілу треба відвести затвор назад і дослати патрон!
  if (spec.boltCycleAfterShot && state.needsBoltCycle) {
    state.needsBoltCycle = false;
    state.boltCycleTimer = 0.82;
    state.isAiming = false;
    updateScopeUI();
    setTimeout(() => playSound('bolt'), 160);
    return;
  }

  if (state.ammo[wId] <= 0) {
    startReload();
    return;
  }

  state.ammo[wId] -= 1;
  if (wId === 'saiga12') setTimeout(() => ejectCasing(true), 60);
  if (wId === 'remington700') setTimeout(() => ejectCasing(false), 330);
  state.fireCooldown = spec.fireInterval;
  state.recoilKick = spec.isBow ? 0.045 : (wId === 'barrettM82' ? 0.24 : 0.14);

  if (spec.boltCycleAfterShot && state.ammo[wId] > 0) {
    state.boltCycleTimer = 0.82;
    setTimeout(() => playSound('bolt'), 180);
  }
  if (wId === 'mossberg500' && state.ammo[wId] > 0) {
    state.pumpCycleTimer = 0.48;
  }
  // Коротка анімація затворної рами (Сайга / AR-15)
  if ((wId === 'saiga12' || wId === 'ar15') && animatedParts.bolt) {
    state.carrierTimer = 0.2;
  }
  if (wId === 'saiga12' || wId === 'ar15') {
    state.recoilKick = wId === 'saiga12' ? 0.18 : 0.11;
  }

  if ((spec.isBow || spec.isCrossbow) && animatedParts.arrow) {
    animatedParts.arrow.visible = false;
  }

  const upg = state.upgrades[wId] || { dmgLvl: 1, suppressor: false };
  const finalDamage = spec.damage * (1 + (upg.dmgLvl - 1) * 0.2);
  if (wId === 'izh27') upg.suppressor = false;
  const effectiveNoise = upg.suppressor ? spec.noiseRadius * 0.42 : spec.noiseRadius;

  player.currentNoise = Math.min(1, player.currentNoise + (upg.suppressor ? 0.35 : 0.85));
  playSound(upg.suppressor && !spec.isBow && !spec.isCrossbow ? 'suppressed' : spec.soundType);

  const cosP = Math.cos(player.pitch);
  const baseDir = {
    x: -Math.sin(player.yaw) * cosP,
    y: Math.sin(player.pitch),
    z: -Math.cos(player.yaw) * cosP
  };

  // постріл у бік качок — зграя злітає на будь-якій дистанції
  flushDucksNearShot(baseDir);
  // гучний постріл у радіусі 20 м також піднімає зграю
  birds.forEach((b) => {
    if (!b.alive || b.spec.type !== 'duck' || !b.swim) return;
    if (Math.hypot(b.pos.x - player.pos.x, b.pos.z - player.pos.z) < 10) flushDuckFlock(b.flockId);
  });

  const chargeMult = spec.isBow ? (0.5 + state.bowCharge * 0.72) : 1.0;

  for (let i = 0; i < spec.pellets; i++) {
    const dx = baseDir.x + (Math.random() - 0.5) * spec.spread;
    const dy = baseDir.y + (Math.random() - 0.5) * spec.spread;
    const dz = baseDir.z + (Math.random() - 0.5) * spec.spread;
    const len = Math.hypot(dx, dy, dz) || 1;

    const vx = (dx / len) * spec.speed * chargeMult;
    const vy = (dy / len) * spec.speed * chargeMult;
    const vz = (dz / len) * spec.speed * chargeMult;

    const proj = {
      pos: { x: player.pos.x, y: player.pos.y + player.currentEyeOffset, z: player.pos.z },
      vel: { x: vx, y: vy, z: vz },
      gravity: 9.81 * spec.gravityScale,
      damage: (finalDamage / spec.pellets) * chargeMult,
      life: 2.5,
      mesh: null
    };

    if (useThreeJS && window.THREE) {
      const m = createFlyingProjectileMesh(spec);
      m.position.set(proj.pos.x, proj.pos.y, proj.pos.z);
      m.lookAt(proj.pos.x + vx, proj.pos.y + vy, proj.pos.z + vz);
      scene.add(m);
      proj.mesh = m;
    }
    projectiles.push(proj);
  }

  animals.forEach((a) => {
    if (!a.alive) return;
    const d = Math.hypot(a.pos.x - player.pos.x, a.pos.z - player.pos.z);
    if (d < effectiveNoise) {
      a.aiState = (a.spec.aggressive && d < 24) ? 'charge' : 'flee';
      a.aiTimer = 6 + Math.random() * 4;
    }
  });

  if (state.ammo[wId] === 0) {
    setTimeout(() => {
      if (getActiveWeaponId() === wId && state.ammo[wId] === 0 && !state.isReloading) {
        startReload();
      }
    }, 320);
  }
  saveGameProgress(false);
  syncAllUI();
}

function onShootDown() {
  if (isModalOrEditorBlocking() || state.ridingAtv) return;
  const spec = getActiveWeaponSpec();
  if (spec.isBow) {
    if (!state.isReloading && state.ammo[spec.id] > 0) state.bowDrawing = true;
  } else {
    performShot();
  }
}

function onShootUp() {
  const spec = getActiveWeaponSpec();
  if (spec.isBow && state.bowDrawing) {
    state.bowDrawing = false;
    performShot();
    state.bowCharge = 0;
  }
}

function switchWeaponSlot(slotIdx) {
  if (slotIdx < 0 || slotIdx > 1) return;
  if (state.activeSlotIndex === slotIdx || state.switchTimer > 0 || state.ridingAtv) return;
  if (state.binocularsActive) toggleBinoculars(false);
  state.switchTimer = 0.8;
  state.switchTo = slotIdx;
  state.fireCooldown = 0.85;
  state.isReloading = false;
  state.needsBoltCycle = false;
  state.boltCycleTimer = 0;
  state.pumpCycleTimer = 0;
  state.bowDrawing = false;
  state.bowCharge = 0;
  state.isAiming = false;
  updateScopeUI();
  playSound('reload');
}

function animateFirstPersonWeaponAndHands(dt, moveMag) {
  if (!currentWeaponMesh || !animatedParts.gunGroup) return;
  const wId = getActiveWeaponId();
  const spec = getActiveWeaponSpec();
  const upg = state.upgrades[wId] || { scope: false };
  const gun = animatedParts.gunGroup;
  const rHand = animatedParts.rightHand;
  const lHand = animatedParts.leftHand;
  const rr = animatedParts.rightRest;
  const lr = animatedParts.leftRest;

  const targetPos = state.isAiming
    ? ((upg.scope && animatedParts.scopeGroup) || animatedParts.holoGroup || animatedParts.ironOnly
      ? (animatedParts.ironOnly ? spec.ironPos : spec.adsPos)
      : spec.ironPos)
    : (wId === 'izh27' ? { x: 0.3, y: -0.46, z: -0.82 } : { x: 0.2, y: -0.23, z: wId === 'remington700' ? -0.76 : -0.5 });

  const bobAmp = state.isAiming ? 0 : 0.0065;
  const bob = moveMag > 0.1 ? Math.sin(performance.now() * 0.01) * bobAmp : 0;

  currentWeaponMesh.position.x += (targetPos.x - currentWeaponMesh.position.x) * Math.min(1, dt * 18);
  currentWeaponMesh.position.y += (targetPos.y + bob - currentWeaponMesh.position.y) * Math.min(1, dt * 18);
  currentWeaponMesh.position.z += (targetPos.z + state.recoilKick * 0.24 - currentWeaponMesh.position.z) * Math.min(1, dt * 18);

  // Прицілюємось рівно по центру камери/оптики без бічного викривлення
  if (state.isAiming) {
    currentWeaponMesh.rotation.y += (0 - currentWeaponMesh.rotation.y) * Math.min(1, dt * 18);
    currentWeaponMesh.rotation.x += (0 - currentWeaponMesh.rotation.x) * Math.min(1, dt * 18);
  } else {
    currentWeaponMesh.rotation.y += (0.08 - currentWeaponMesh.rotation.y) * Math.min(1, dt * 12);
    currentWeaponMesh.rotation.x += (0 - currentWeaponMesh.rotation.x) * Math.min(1, dt * 12);
  }

  // Ручний взвод затвора болтової гвинтівки після пострілу
  if (state.boltCycleTimer > 0) {
    state.boltCycleTimer = Math.max(0, state.boltCycleTimer - dt);
    const p = 1 - state.boltCycleTimer / 0.82;
    const lift = p < 0.22 ? p / 0.22 : (p > 0.85 ? (1 - p) / 0.15 : 1);
    const back = p < 0.22 ? 0 : (p < 0.5 ? (p - 0.22) / 0.28 : (p < 0.85 ? 1 - (p - 0.5) / 0.35 : 0));
    gun.rotation.z = Math.sin(p * Math.PI) * 0.24;
    gun.rotation.x = 0;
    if (state.isAiming) {
      // приціл відходить убік, поки працює затвор, і повертається назад
      const swing = Math.sin(p * Math.PI);
      currentWeaponMesh.position.x = targetPos.x + swing * 0.11;
      currentWeaponMesh.position.y = targetPos.y - swing * 0.025;
    }
    if (animatedParts.bolt) {
      animatedParts.bolt.rotation.z = lift * 1.05;
      animatedParts.bolt.position.z = 0.04 + back * 0.15;
    }
    if (rHand) {
      rHand.position.set(rr.x + 0.048, rr.y + 0.085 + lift * 0.02, 0.065 + back * 0.15);
      rHand.rotation.set(0.05, -0.25, -0.35);
    }
    return;
  }

  if (state.pumpCycleTimer > 0) {
    state.pumpCycleTimer = Math.max(0, state.pumpCycleTimer - dt);
    const t = 1 - state.pumpCycleTimer / 0.48;
    const pull = Math.sin(t * Math.PI);
    if (animatedParts.pump) animatedParts.pump.position.z = -0.34 + pull * 0.14;
    if (lHand) lHand.position.z = lr.z + pull * 0.14;
    return;
  }

  if (state.carrierTimer > 0) {
    state.carrierTimer = Math.max(0, state.carrierTimer - dt);
    const t = 1 - state.carrierTimer / 0.2;
    const kick = Math.sin(t * Math.PI);
    if (animatedParts.bolt) {
      const restZ = animatedParts.boltRestZ != null ? animatedParts.boltRestZ : 0;
      animatedParts.bolt.position.z = restZ + kick * 0.065;
    }
  }

  if (state.isReloading) {
    const p = Math.min(1, Math.max(0, 1 - state.reloadTimer / Math.max(0.1, state.reloadDuration)));
    const style = animatedParts.reloadStyle;
    const countToInsert = Math.max(1, state.reloadShellsToLoad || 1);

    const ss = (a, b) => { const t = Math.min(1, Math.max(0, (p - a) / (b - a))); return t * t * (3 - 2 * t); };
    const mix = (a, b, t) => a + (b - a) * t;
    const glide = (hand, x, y, z, rx, ry, rz) => {
      const k = Math.min(1, dt * 14);
      hand.position.x += (x - hand.position.x) * k;
      hand.position.y += (y - hand.position.y) * k;
      hand.position.z += (z - hand.position.z) * k;
      hand.rotation.set(mix(hand.rotation.x, rx, k), mix(hand.rotation.y, ry, k), mix(hand.rotation.z, rz, k));
    };

    if (style === 'bolt') {
      const tilt = ss(0, 0.16) * (1 - ss(0.84, 1));
      gun.rotation.z = tilt * 0.22;
      gun.rotation.x = tilt * 0.06;
      const lift = ss(0.02, 0.13) * (1 - ss(0.9, 0.98));
      const back = ss(0.13, 0.25) * (1 - ss(0.8, 0.9));
      const load = ss(0.25, 0.33) * (1 - ss(0.74, 0.8));
      if (animatedParts.bolt) {
        animatedParts.bolt.rotation.z = lift * 1.05;
        animatedParts.bolt.position.z = 0.04 + back * 0.14;
      }
      const dip = load > 0.9 ? Math.sin(((ss(0.33, 0.74) * countToInsert) % 1) * Math.PI) : 0;
      if (animatedParts.cartridge) {
        animatedParts.cartridge.visible = load > 0.9;
        animatedParts.cartridge.position.set(0, 0.085 - dip * 0.04, -0.01);
      }
      const reach = ss(0, 0.08) * (1 - ss(0.94, 1));
      if (rHand) {
        glide(rHand,
          mix(mix(rr.x, 0.07, reach), 0.055, load),
          mix(mix(rr.y, 0.02 + lift * 0.02, reach), 0.11 - dip * 0.035, load),
          mix(mix(rr.z, 0.065 + back * 0.14, reach), 0.03, load),
          rr.rx, -0.25 * reach, -0.4 * reach);
      }
    } else if (style === 'break') {
      // 1) великий палець відводить важіль 2) переламування 3) набої по черзі
      const open = ss(0.1, 0.24) * (1 - ss(0.86, 0.97));
      const bend = -open * 0.55;
      gun.rotation.x = open * 0.1;
      gun.rotation.z = open * 0.2;
      const press = ss(0.01, 0.09) * (1 - ss(0.16, 0.24));
      if (animatedParts.topLever) animatedParts.topLever.rotation.y = press * 0.6;
      if (animatedParts.hinge) {
        animatedParts.hinge.rotation.x = bend;
        animatedParts.hinge.position.set(0, 0.008 + open * 0.014, -0.055 - open * 0.055);
      }
      if (lHand) {
        const dy = lr.y - 0.008, dz = lr.z + 0.055;
        lHand.position.set(lr.x, 0.008 + dy * Math.cos(bend) - dz * Math.sin(bend), -0.055 + dy * Math.sin(bend) + dz * Math.cos(bend));
        lHand.rotation.set(lr.rx + bend, lr.ry, lr.rz);
      }
      const pinch = animatedParts.pinch;
      let holding = false;
      animatedParts.shells.visible = open > 0.02;
      animatedParts.shellMeshes.forEach((shell, n) => {
        const start = n === 0 ? 0.38 : 0.62;
        if (p < 0.37) {
          const e = ss(0.24, 0.36);
          shell.visible = e < 0.95;
          shell.position.set((n ? -1 : 1) * e * 0.1, e * 0.2 - e * e * 0.36, e * 0.3);
          shell.rotation.x = -e * 6;
          return;
        }
        const come = ss(start, start + 0.1), push = ss(start + 0.11, start + 0.17), leave = ss(start + 0.17, start + 0.23);
        const x = (1 - come) * 0.11, y = -(1 - come) * 0.13, z = (1 - push) * 0.075 + (1 - come) * 0.09;
        shell.visible = p >= start;
        shell.position.set(x, y, z);
        shell.rotation.x = 0;
        if (p >= start && p < start + 0.23) {
          holding = true;
          pinch.position.set(x + leave * 0.12, (n === 0 ? 0.025 : -0.006) + y - leave * 0.14, z + leave * 0.1);
        }
      });
      pinch.visible = holding;
      if (rHand) {
        rHand.visible = !holding;
        glide(rHand, mix(rr.x, 0.02, press), mix(rr.y, 0.02, press), mix(rr.z, 0.085, press), rr.rx, 0, -0.2 * press);
      }
    } else if (style === 'saiga') {
      const tilt = ss(0, 0.14) * (1 - ss(0.86, 1));
      gun.rotation.z = tilt * 0.45;
      gun.rotation.x = tilt * 0.08;
      // старий магазин виходить уперед і вниз, новий заходить тим самим шляхом
      const out = ss(0.14, 0.34) * (1 - ss(0.46, 0.68));
      if (animatedParts.magazine) {
        animatedParts.magazine.position.set(0, -0.024 - out * 0.26, -out * 0.05);
        animatedParts.magazine.rotation.x = 0;
      }
      // знімаємо порожній, вставляємо повний
      if (animatedParts.magRound) animatedParts.magRound.visible = p >= 0.46;
      const onMag = ss(0.04, 0.14) * (1 - ss(0.68, 0.74));
      const rack = ss(0.72, 0.8) * (1 - ss(0.92, 1));
      const pull = ss(0.8, 0.86) * (1 - ss(0.86, 0.9));
      if (lHand) {
        glide(lHand,
          mix(mix(lr.x, -0.05, onMag), -0.075, rack),
          mix(mix(lr.y, -0.17 - out * 0.24, onMag), 0.075, rack),
          mix(mix(lr.z, -0.06, onMag), -0.03 + pull * 0.07, rack),
          lr.rx, lr.ry, lr.rz);
      }
      if (rHand) rHand.position.set(rr.x, rr.y, rr.z);
      if (animatedParts.bolt) animatedParts.bolt.position.z = -0.02 + pull * 0.07;
    } else if (style === 'pump') {
      // Mossberg 500: дозаряджає рівно стільки патронів по одному, скільки не вистачає (до 5)!
      const tilt = p < 0.14 ? p / 0.14 : (p > 0.88 ? (1 - p) / 0.12 : 1);
      gun.rotation.z = tilt * 0.72;
      gun.rotation.x = tilt * 0.14;
      if (p >= 0.14 && p <= 0.86) {
        const sub = ((p - 0.14) / 0.72) * countToInsert;
        const shellFrac = sub % 1;
        if (animatedParts.loadShell) {
          animatedParts.loadShell.visible = true;
          animatedParts.loadShell.position.y = -0.115 + shellFrac * 0.072;
        }
        if (rHand) {
          rHand.position.set(0.038, -0.135 + shellFrac * 0.072, -0.02);
          rHand.rotation.set(0.32, -0.25, -0.5);
        }
      } else {
        if (animatedParts.loadShell) animatedParts.loadShell.visible = false;
        if (rHand) rHand.position.set(rr.x, rr.y, rr.z);
      }
    } else if (style === 'bow' || style === 'crossbow') {
      gun.rotation.z = Math.sin(p * Math.PI) * 0.25;
      if (animatedParts.arrow) animatedParts.arrow.visible = p > 0.45;
      if (rHand) {
        if (p < 0.45) {
          const t = p / 0.45;
          rHand.position.set(rr.x + t * 0.12, rr.y - t * 0.18, rr.z + t * 0.15);
        } else {
          const t = (p - 0.45) / 0.55;
          rHand.position.set(rr.x + (1 - t) * 0.12, rr.y - (1 - t) * 0.18, rr.z - 0.12 + t * 0.12);
        }
      }
    } else {
      // Магазинна перезарядка (Сайга-12, AR-15 та інші)
      const tilt = Math.sin(p * Math.PI);
      gun.rotation.z = tilt * 0.32;
      gun.rotation.x = tilt * 0.1;
      if (animatedParts.magazine) {
        if (p < 0.28) {
          const t = p / 0.28;
          animatedParts.magazine.position.y = -0.02 - t * 0.28;
          animatedParts.magazine.rotation.x = -t * 0.35;
          if (lHand) {
            lHand.position.set(lr.x - t * 0.02, lr.y - t * 0.26, -0.08);
            lHand.rotation.set(0.2, -0.15, -0.35);
          }
        } else if (p < 0.62) {
          const t = (p - 0.28) / 0.34;
          animatedParts.magazine.position.y = -0.3 + t * 0.28;
          animatedParts.magazine.rotation.x = -0.35 + t * 0.35;
          if (lHand) {
            lHand.position.set(lr.x, lr.y - (1 - t) * 0.26, -0.08);
            lHand.rotation.set(0.1, 0, -0.2);
          }
        } else {
          animatedParts.magazine.position.y = -0.02;
          animatedParts.magazine.rotation.x = 0;
          const rack = Math.sin(((p - 0.62) / 0.38) * Math.PI);
          const restZ = animatedParts.boltRestZ != null ? animatedParts.boltRestZ : -0.02;
          if (animatedParts.bolt) animatedParts.bolt.position.z = restZ + rack * 0.1;
          if (rHand) {
            rHand.position.set(rr.x + 0.02, rr.y + 0.04, rr.z - rack * 0.06);
            rHand.rotation.set(0.05, -0.2, -0.25);
          }
          if (lHand) lHand.position.set(lr.x, lr.y, lr.z);
        }
      }
    }
  } else {
    gun.rotation.x = state.recoilKick * 0.58;
    gun.rotation.z = 0;

    if (animatedParts.shells) animatedParts.shells.visible = false;
    if (animatedParts.pinch) animatedParts.pinch.visible = false;
    if (animatedParts.magRound) animatedParts.magRound.visible = state.ammo[wId] > 0;
    if (rHand) rHand.visible = true;
    if (animatedParts.rib) animatedParts.rib.visible = true;
    if (animatedParts.hinge) animatedParts.hinge.rotation.x = 0;
    if (animatedParts.topLever) animatedParts.topLever.rotation.y = 0;
    if (animatedParts.bolt) {
      animatedParts.bolt.rotation.z = 0;
      if (wId === 'remington700') animatedParts.bolt.position.z = 0.04;
    }
    if (animatedParts.cartridge) animatedParts.cartridge.visible = false;
    if (animatedParts.loadShell) animatedParts.loadShell.visible = false;
    if (animatedParts.pump) animatedParts.pump.position.z = -0.34;
    if (animatedParts.magazine) {
      animatedParts.magazine.position.y = -0.02;
      animatedParts.magazine.rotation.x = 0;
    }
    if (animatedParts.arrow) animatedParts.arrow.visible = state.ammo[wId] > 0;
    if (animatedParts.bolt && state.carrierTimer <= 0 && !state.isReloading) {
      const restZ = animatedParts.boltRestZ != null ? animatedParts.boltRestZ : 0;
      if (wId === 'saiga12' || wId === 'ar15') animatedParts.bolt.position.z = restZ;
    }

    if (spec.isBow && animatedParts.stringTop && animatedParts.stringBot) {
      const pull = state.bowCharge * 0.16;
      animatedParts.stringTop.position.z = 0.145 + pull * 0.5;
      animatedParts.stringTop.rotation.x = -pull * 1.45;
      animatedParts.stringBot.position.z = 0.145 + pull * 0.5;
      animatedParts.stringBot.rotation.x = pull * 1.45;
      if (animatedParts.arrow) animatedParts.arrow.position.z = -0.14 + pull;
      if (animatedParts.topCam) animatedParts.topCam.rotation.x = state.bowCharge * 0.65;
      if (animatedParts.botCam) animatedParts.botCam.rotation.x = -state.bowCharge * 0.65;
      if (rHand) {
        rHand.position.set(rr.x, rr.y, rr.z + pull);
        rHand.rotation.set(rr.rx, rr.ry, rr.rz);
      }
      if (lHand) {
        lHand.position.set(lr.x, lr.y, lr.z);
        lHand.rotation.set(lr.rx, lr.ry, lr.rz);
      }
    } else {
      if (rHand && rr) {
        rHand.position.set(rr.x, rr.y, rr.z);
        rHand.rotation.set(rr.rx, rr.ry, rr.rz);
      }
      if (lHand && lr) {
        lHand.position.set(lr.x, lr.y, lr.z);
        lHand.rotation.set(lr.rx, lr.ry, lr.rz);
      }
    }
  }
}

