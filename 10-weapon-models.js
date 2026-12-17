'use strict';

// =========================================================================
// 7. ПОЛІГОНАЛЬНІ ОКРУГЛІ 3D-МОДЕЛІ 10 ЗБРОЙ БЕЗ ДІРОК У ПРИЦІЛІ ТА ЧЕСНІ АНІМАЦІЇ
// =========================================================================
function createTacticalArmFPS(side) {
  const THREE = window.THREE;
  const isRight = side === 'right';
  const sign = isRight ? 1 : -1;
  const armRoot = new THREE.Group();

  const sleeveMat = new THREE.MeshStandardMaterial({ map: procTextures.camo || null, color: 0x3b443b, roughness: 0.74 });
  const cuffMat = new THREE.MeshStandardMaterial({ color: 0x1a1d21, roughness: 0.62 });
  const gloveMat = new THREE.MeshStandardMaterial({ color: 0x262a30, roughness: 0.52, metalness: 0.18 });
  const knuckleMat = new THREE.MeshStandardMaterial({ color: 0x13161a, roughness: 0.3, metalness: 0.6 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xd9a886, roughness: 0.54 });

  const up = new THREE.Vector3(0, 1, 0);
  const ball = (p, r, mat) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), mat);
    m.position.copy(p);
    armRoot.add(m);
  };
  const chain = (points, radii, mat) => {
    const v = points.map(([x, y, z]) => new THREE.Vector3(sign * x, y, z));
    for (let i = 0; i < v.length - 1; i++) {
      const dir = v[i + 1].clone().sub(v[i]);
      const m = new THREE.Mesh(new THREE.CylinderGeometry(radii[i + 1], radii[i], dir.length(), 16), mat);
      m.position.copy(v[i]).addScaledVector(dir, 0.5);
      m.quaternion.setFromUnitVectors(up, dir.normalize());
      armRoot.add(m);
    }
    v.forEach((p, i) => ball(p, radii[i], mat));
  };
  chain([[0.085, -0.085, 0.5], [0.045, -0.04, 0.24], [0.012, -0.008, 0.07]], [0.064, 0.047, 0.03], sleeveMat);
  chain([[0.018, -0.012, 0.09], [0.011, -0.007, 0.064]], [0.038, 0.036], cuffMat);
  chain([[0.01, -0.006, 0.055], [0.006, 0, 0.015], [0.004, 0.002, -0.018]], [0.027, 0.031, 0.027], gloveMat);
  for (let f = 0; f < 4; f++) {
    const y = 0.024 - f * 0.016;
    const r = f === 3 ? 0.0072 : 0.0085;
    chain([[0.008, y, -0.022], [-0.018, y, -0.042], [-0.037, y - 0.002, -0.026], [-0.036, y - 0.003, -0.006]], [r + 0.0015, r, r * 0.9, r * 0.75], gloveMat);
    ball(new THREE.Vector3(sign * 0.006, y, -0.034), 0.0075, knuckleMat);
  }
  chain([[0.006, 0.012, 0.02], [-0.016, 0.03, -0.004], [-0.028, 0.032, -0.03], [-0.03, 0.03, -0.048]], [0.015, 0.011, 0.009, 0.0072], gloveMat);
  return armRoot;
}

function addAlignedPipScope(parentGroup, baseBodyMat, chromeMat, posY, posZ, length, objRadius, eyeRadius = 0.038) {
  const THREE = window.THREE;
  const scopeGroup = new THREE.Group();
  scopeGroup.position.set(0, posY, posZ);

  // Подвійні грані (DoubleSide), щоб приціл ніколи не просвічувався збоку!
  const tubeMat = baseBodyMat.clone();
  tubeMat.side = THREE.DoubleSide;

  const mount = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.02, length * 0.48), tubeMat);
  mount.position.set(0, -0.034, 0);

  const ringFront = new THREE.Mesh(new THREE.CylinderGeometry(0.0245, 0.0245, 0.018, 28, 1, true), tubeMat);
  ringFront.rotation.x = Math.PI / 2;
  ringFront.position.set(0, 0, -length * 0.14);

  const ringRear = ringFront.clone();
  ringRear.position.z = length * 0.14;

  const mainTube = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.021, length * 0.56, 32, 1, true), tubeMat);
  mainTube.rotation.x = Math.PI / 2;

  const objLen = length * 0.28;
  const objZ = -length * 0.42;
  const objBell = new THREE.Mesh(new THREE.CylinderGeometry(objRadius, 0.021, objLen, 36, 1, true), tubeMat);
  objBell.rotation.x = Math.PI / 2;
  objBell.position.set(0, 0, objZ);

  // Передня заглушка-лінза об'єктива, щоб попереду не було наскрізної діри
  const frontGlass = new THREE.Mesh(
    new THREE.CircleGeometry(objRadius - 0.001, 32),
    new THREE.MeshStandardMaterial({ color: 0x0b192c, roughness: 0.1, metalness: 0.9, side: THREE.DoubleSide })
  );
  frontGlass.position.set(0, 0, objZ - objLen * 0.48);

  const eyeLen = length * 0.24;
  const eyeZ = length * 0.34;
  const ocularTube = new THREE.Mesh(new THREE.CylinderGeometry(eyeRadius, 0.022, eyeLen, 40, 1, true), tubeMat);
  ocularTube.rotation.x = Math.PI / 2;
  ocularTube.position.set(0, 0, eyeZ);

  const rimWidth = 0.0044;
  const rearRim = new THREE.Mesh(
    new THREE.RingGeometry(eyeRadius - rimWidth, eyeRadius + 0.0015, 44),
    new THREE.MeshStandardMaterial({ color: 0x16191e, roughness: 0.38, metalness: 0.8, side: THREE.DoubleSide })
  );
  rearRim.position.set(0, 0, eyeZ + eyeLen * 0.5);

  const targetObj = ensureScopeTarget();
  const glassRadius = eyeRadius - rimWidth + 0.0006;
  const pipMat = new THREE.MeshBasicMaterial({
    map: targetObj ? targetObj.texture : null,
    toneMapped: false,
    color: 0xffffff,
    side: THREE.DoubleSide
  });
  const pipLens = new THREE.Mesh(new THREE.CircleGeometry(glassRadius, 44), pipMat);
  pipLens.position.set(0, 0, eyeZ + eyeLen * 0.44);

  const retMat = new THREE.MeshBasicMaterial({
    map: procTextures.reticle || null,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  const retMesh = new THREE.Mesh(new THREE.CircleGeometry(glassRadius, 44), retMat);
  retMesh.position.set(0, 0, eyeZ + eyeLen * 0.45);

  const topTurret = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.022, 16), chromeMat);
  topTurret.position.set(0, 0.029, 0);
  const sideTurret = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.02, 16), chromeMat);
  sideTurret.rotation.z = Math.PI / 2;
  sideTurret.position.set(0.028, 0, 0);

  scopeGroup.add(mount, ringFront, ringRear, mainTube, objBell, frontGlass, ocularTube, rearRim, pipLens, retMesh, topTurret, sideTurret);
  parentGroup.add(scopeGroup);

  animatedParts.scopeGroup = scopeGroup;
  animatedParts.pipLensMesh = pipLens;
}

function createRoundedStockMesh(length, height, width, mat) {
  const THREE = window.THREE;
  const cyl = new THREE.Mesh(new THREE.CylinderGeometry(height * 0.46, height * 0.54, length, 20), mat);
  cyl.rotation.x = Math.PI / 2;
  cyl.scale.set(width / height, 1, 1);
  return cyl;
}

let weaponEnv = null;
function getWeaponEnv() {
  if (weaponEnv) return weaponEnv;
  const THREE = window.THREE;
  const c = document.createElement('canvas');
  c.width = 256; c.height = 128;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, 128);
  [[0, '#3f78c0'], [0.46, '#f2e6cc'], [0.54, '#566b3a'], [1, '#1d2414']].forEach(([o, col]) => grad.addColorStop(o, col));
  g.fillStyle = grad; g.fillRect(0, 0, 256, 128);
  g.fillStyle = '#fffbe8'; g.beginPath(); g.arc(70, 30, 9, 0, 7); g.fill();
  const pm = new THREE.PMREMGenerator(renderer);
  weaponEnv = pm.fromEquirectangular(new THREE.CanvasTexture(c)).texture;
  pm.dispose();
  return weaponEnv;
}

function decorateWeapon(gun, id, chrome, metal) {
  const THREE = window.THREE;
  const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    gun.add(m);
  };
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = '#4a2a14'; g.fillRect(0, 0, 64, 64);
  g.strokeStyle = '#1e0f06'; g.lineWidth = 1.5;
  for (let i = -64; i < 128; i += 6) {
    g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 64, 64); g.moveTo(i, 64); g.lineTo(i + 64, 0); g.stroke();
  }
  const checker = new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(c), roughness: 0.7 });
  const side = id === 'izh27' ? 0.029 : 0.027;
  [-1, 1].forEach((k) => {
    // насічка на шийці приклада
    add(new THREE.BoxGeometry(0.002, 0.038, 0.07), checker, k * 0.028, -0.034, 0.15, 0.45);
    // гвинти колодки
    [-0.035, 0.075].forEach((z) => {
      add(new THREE.CylinderGeometry(0.0055, 0.0055, 0.003, 14), chrome, k * (side + 0.002), 0.004, z, 0, 0, Math.PI / 2);
      add(new THREE.BoxGeometry(0.001, 0.0014, 0.008), metal, k * (side + 0.004), 0.004, z, 0.6);
    });
    // гравіювання
    [0.009, 0.014].forEach((r) => add(new THREE.TorusGeometry(r, 0.0009, 6, 28), metal, k * (side + 0.003), 0.004, 0.02, 0, Math.PI / 2));
  });
  // антабки
  add(new THREE.TorusGeometry(0.012, 0.0028, 8, 20), metal, 0, -0.098, 0.4, 0, Math.PI / 2);
  add(new THREE.TorusGeometry(0.011, 0.0028, 8, 20), metal, 0, -0.045, -0.3, 0, Math.PI / 2);
  if (id === 'remington700') {
    [-0.08, 0.06].forEach((z) => add(new THREE.BoxGeometry(0.026, 0.012, 0.022), metal, 0, 0.052, z));
    add(new THREE.BoxGeometry(0.03, 0.008, 0.09), metal, 0, -0.03, -0.01);
  }
}

// спалах пострілу, дихання, хода та інерція зброї
let muzzleFlash = null;
let muzzleLight = null;
let swayYaw = 0;
let swayPitch = 0;
let walkPhase = 0;
function updateWeaponFeel(dt, moveMag) {
  const THREE = window.THREE;
  if (!muzzleFlash) {
    muzzleFlash = new THREE.Sprite(new THREE.SpriteMaterial({ map: procTextures.sunHalo, color: 0xffb04a, blending: THREE.AdditiveBlending, depthWrite: false }));
    muzzleLight = new THREE.PointLight(0xffa040, 0, 12);
    camera.add(muzzleFlash, muzzleLight);
  }
  const flash = state.recoilKick > 0.085 && !state.ridingAtv;
  muzzleFlash.visible = flash && !state.isAiming;
  muzzleFlash.position.set(0.08, -0.12, -1.7);
  muzzleFlash.scale.setScalar(0.35 + Math.random() * 0.25);
  muzzleFlash.material.rotation = Math.random() * 6.28;
  muzzleLight.position.set(0.1, -0.1, -1.5);
  muzzleLight.intensity = flash ? 3 : 0;

  const k = Math.min(1, dt * 9);
  swayYaw += (player.yaw - swayYaw) * k;
  swayPitch += (player.pitch - swayPitch) * k;
  walkPhase += dt * (moveMag > 0.1 ? 5 + moveMag * 5 : 0);
  const a = state.isAiming ? 0 : 1;
  const lagY = Math.max(-0.08, Math.min(0.08, swayYaw - player.yaw));
  const lagX = Math.max(-0.06, Math.min(0.06, swayPitch - player.pitch));
  const t = performance.now() * 0.0016;
  const step = moveMag > 0.1 ? 1 : 0;
  weaponRig.position.set(a * step * Math.cos(walkPhase) * 0.012, a * (Math.sin(t) * 0.004 - step * Math.abs(Math.sin(walkPhase)) * 0.014), 0);
  weaponRig.rotation.set(a * lagX * 0.7, a * lagY * 0.7, a * lagY * 0.5);

  if (state.switchTimer > 0) {
    state.switchTimer = Math.max(0, state.switchTimer - dt);
    // на середині рух: зброя внизу поза кадром, міняємо модель
    if (state.switchTimer <= 0.4 && state.activeSlotIndex !== state.switchTo) {
      state.activeSlotIndex = state.switchTo;
      state.isAiming = false;
      buildFirstPersonWeaponMesh(getActiveWeaponId());
      updateScopeUI();
      saveGameProgress(false);
      syncAllUI();
    }
    const q = 1 - Math.abs(state.switchTimer - 0.4) / 0.4;
    const e = q * q * (3 - 2 * q);
    weaponRig.position.y -= e * 0.4;
    weaponRig.rotation.x -= e * 0.55;
    weaponRig.rotation.z += e * 0.25;
  }
}

const TOZ_PARTS = [["shell","lP9YAFgAlP99AAAAcQF9AAAAlP9YAFgAcQF9AAAAcQFYAFgAlP8AAIP/lP+o/6j/cQGo/6j/lP8AAIP/cQGo/6j/cQEAAIP/lP+o/6j/lP+D/wAAcQGD/wAAlP+o/6j/cQGD/wAAcQGo/6j/lP+D/wAAlP+o/1gAcQGo/1gAlP+D/wAAcQGo/1gAcQGD/wAAlP+o/1gAlP8AAH0AcQEAAH0AlP+o/1gAcQEAAH0AcQGo/1gAlP8AAH0AlP9YAFgAcQFYAFgAlP8AAH0AcQFYAFgAcQEAAH0AlP99AAAAlP9YAKj/cQFYAKj/lP99AAAAcQFYAKj/cQF9AAAAlP9YAKj/lP8AAIP/cQEAAIP/lP9YAKj/cQEAAIP/cQFYAKj/fAGZ/wAAlP+Z/wAAlP+3/7f/fAGZ/wAAlP+3/7f/fAG3/7f/fAG3/0kAlP+3/0kAlP+Z/wAAfAG3/0kAlP+Z/wAAfAGZ/wAAlP9YAFgAlP9dAF0AlP+DAAAAlP9YAFgAlP+DAAAAlP99AAAAmP5dAF0AmP6DAAAAlP+DAAAAmP5dAF0AlP+DAAAAlP9dAF0AmP4AAIMAmP5dAF0AlP9dAF0AmP4AAIMAlP9dAF0AlP8AAIMAmP6j/10AmP4AAIMAlP8AAIMAmP6j/10AlP8AAIMAlP+j/10AmP59/wAAmP6j/10AlP+j/10AmP59/wAAlP+j/10AlP99/wAAmP6j/6P/mP59/wAAlP99/wAAmP6j/6P/lP99/wAAlP+j/6P/mP4AAH3/mP6j/6P/lP+j/6P/mP4AAH3/lP+j/6P/lP8AAH3/mP5dAKP/mP4AAH3/lP8AAH3/mP5dAKP/lP8AAH3/lP9dAKP/mP6DAAAAmP5dAKP/lP9dAKP/mP6DAAAAlP9dAKP/lP+DAAAAmP6DAAAAmP5dAF0AmP5jAGMAmP5jAJ3/mP4AAHT/mP4AAH3/mP5jAJ3/mP4AAH3/mP5dAKP/mP6DAAAAmP5jAGMAmP6MAAAAmP5jAJ3/mP5dAKP/mP6DAAAAmP6DAAAAmP6MAAAAmP5jAJ3/fAG3/7f/lP+3/7f/lP8AAJn/fAG3/7f/lP8AAJn/fAEAAJn/hP4AAC4Ajv4AAC4Ajv4gACAAhP4AAC4Ajv4gACAAhP4gACAAhP6MAAAAhP5jAJ3/mP5jAJ3/hP6MAAAAmP5jAJ3/mP6MAAAAhP5jAJ3/hP4AAHT/mP4AAHT/hP5jAJ3/mP4AAHT/mP5jAJ3/hP4AAHT/hP6d/53/mP6d/53/hP4AAHT/mP6d/53/mP4AAHT/hP6d/53/hP50/wAAmP50/wAAhP6d/53/mP50/wAAmP6d/53/hP50/wAAhP6d/2MAmP6d/2MAhP50/wAAmP6d/2MAmP50/wAAhP6d/2MAhP4AAIwAmP4AAIwAhP6d/2MAmP4AAIwAmP6d/2MAhP4AAIwAhP5jAGMAmP5jAGMAhP4AAIwAmP5jAGMAmP4AAIwAhP5jAGMAhP6MAAAAmP6MAAAAhP5jAGMAmP6MAAAAmP5jAGMAcQFYAKj/fAFQALD/fAFxAAAAcQFYAKj/fAFxAAAAcQF9AAAAcQEAAIP/fAEAAI//fAFQALD/cQEAAIP/fAFQALD/cQFYAKj/cQGo/6j/fAGw/7D/fAEAAI//cQGo/6j/fAEAAI//cQEAAIP/cQGD/wAAfAGP/wAAfAGw/7D/cQGD/wAAfAGw/7D/cQGo/6j/cQGo/1gAfAGw/1AAfAGP/wAAcQGo/1gAfAGP/wAAcQGD/wAAcQEAAH0AfAEAAHEAfAGw/1AAcQEAAH0AfAGw/1AAcQGo/1gAcQFYAFgAfAFQAFAAfAEAAHEAcQFYAFgAfAEAAHEAcQEAAH0AcQF9AAAAfAFxAAAAfAFQAFAAcQF9AAAAfAFQAFAAcQFYAFgAmP6j/6P/mP4AAH3/mP4AAHT/mP4AAIwAmP5jAGMAmP5dAF0AmP4AAIwAmP5dAF0AmP4AAIMAmP6j/6P/mP4AAHT/mP6d/53/mP59/wAAmP6j/6P/mP6d/53/mP6d/2MAmP4AAIwAmP4AAIMAmP6d/2MAmP4AAIMAmP6j/10AmP59/wAAmP6d/53/mP50/wAAmP6d/2MAmP6j/10AmP59/wAAmP59/wAAmP50/wAAmP6d/2MAfAFJALf/fAFnAAAAfAFxAAAAfAGw/7D/fAGP/wAAfAGZ/wAAfAGw/7D/fAGZ/wAAfAG3/7f/fAFJALf/fAFxAAAAfAFQALD/fAGw/7D/fAG3/7f/fAEAAJn/fAEAAJn/fAFJALf/fAFQALD/fAEAAI//fAGw/7D/fAEAAJn/fAEAAJn/fAFQALD/fAEAAI//jv4AANT/jv7h/+H/jv7g/+D/jv4gAOD/jv4uAAAAjv4sAAAAjv4gAOD/jv4sAAAAjv4fAOH/jv4AANT/jv7g/+D/jv4AANL/jv4gAOD/jv4fAOH/jv4AANT/jv4AANL/jv4gAOD/jv4AANT/fAEAAJn/lP8AAJn/lP9JALf/fAEAAJn/lP9JALf/fAFJALf/hP4AANL/hP7g/+D/hP6d/53/hP6d/53/hP4AAHT/hP5jAJ3/hP5jAJ3/hP6MAAAAhP5jAGMAhP5jAGMAhP4gACAAhP4uAAAAhP4gAOD/hP4AANL/hP6d/53/hP5jAGMAhP4uAAAAhP4gAOD/hP4gAOD/hP6d/53/hP5jAJ3/hP4gAOD/hP5jAJ3/hP5jAGMAfAFJAEkAlP9JAEkAlP8AAGcAfAFJAEkAlP8AAGcAfAEAAGcAfAFnAAAAlP9nAAAAlP9JAEkAfAFnAAAAlP9JAEkAfAFJAEkAfAFJALf/lP9JALf/lP9nAAAAfAFJALf/lP9nAAAAfAFnAAAAhP4AAC4AhP4gACAAhP5jAGMAhP5jAGMAhP4AAIwAhP6d/2MAhP6d/2MAhP50/wAAhP6d/53/hP6d/53/hP7g/+D/hP7S/wAAhP7g/yAAhP4AAC4AhP5jAGMAhP6d/53/hP7S/wAAhP7g/yAAhP7g/yAAhP5jAGMAhP6d/2MAhP6d/2MAhP6d/53/hP7g/yAAfAEAAGcAlP8AAGcAlP+3/0kAfAEAAGcAlP+3/0kAfAG3/0kAjv7h/x8AiP7h/x8AiP4AACwAjv7h/x8AiP4AACwAjv4AACwAhP7S/wAAjv7S/wAAjv7g/yAAhP7S/wAAjv7g/yAAhP7g/yAAhP4AANL/jv4AANL/jv7g/+D/hP4AANL/jv7g/+D/hP7g/+D/hP4uAAAAjv4uAAAAjv4gAOD/hP4uAAAAjv4gAOD/hP4gAOD/hP4gACAAjv4gACAAjv4uAAAAhP4gACAAjv4uAAAAhP4uAAAAhP7g/yAAjv7g/yAAjv4AAC4AhP7g/yAAjv4AAC4AhP4AAC4AhP7g/+D/jv7g/+D/jv7S/wAAhP7g/+D/jv7S/wAAhP7S/wAAhP4gAOD/jv4gAOD/jv4AANL/hP4gAOD/jv4AANL/hP4AANL/fAG3/0kAfAGZ/wAAfAGP/wAAfAFQAFAAfAFxAAAAfAFnAAAAfAFQAFAAfAFnAAAAfAFJAEkAfAG3/0kAfAGP/wAAfAGw/1AAfAFQAFAAfAFJAEkAfAEAAGcAfAEAAGcAfAG3/0kAfAGw/1AAfAEAAHEAfAFQAFAAfAEAAGcAfAEAAGcAfAGw/1AAfAEAAHEAlP9YAKj/lP99AAAAlP+DAAAAlP8AAIMAlP9dAF0AlP9YAFgAlP8AAIMAlP9YAFgAlP8AAH0AlP9YAKj/lP+DAAAAlP9dAKP/lP8AAIP/lP9YAKj/lP9dAKP/lP+j/10AlP8AAIMAlP8AAH0AlP+j/10AlP8AAH0AlP+o/1gAlP8AAIP/lP9dAKP/lP8AAH3/lP+o/6j/lP8AAIP/lP8AAH3/lP99/wAAlP+j/10AlP+o/1gAlP99/wAAlP+o/1gAlP+D/wAAlP+o/6j/lP8AAH3/lP+j/6P/lP99/wAAlP+D/wAAlP+o/6j/lP+o/6j/lP+j/6P/lP99/wAAjv4fAB8Ajv4sAAAAjv4uAAAAjv7S/wAAjv7g/+D/jv7h/+H/jv7S/wAAjv7h/+H/jv7U/wAAjv4fAB8Ajv4uAAAAjv4gACAAjv4AACwAjv4fAB8Ajv4gACAAjv7g/yAAjv7S/wAAjv7U/wAAjv7g/yAAjv7U/wAAjv7h/x8Ajv4AACwAjv4gACAAjv4AAC4Ajv7g/yAAjv7h/x8Ajv4AACwAjv4AAC4Ajv7g/yAAjv4AACwAjv4fAB8AiP4fAB8AiP4sAAAAjv4fAB8AiP4sAAAAjv4sAAAAjv7h/+H/iP7h/+H/iP7U/wAAjv7h/+H/iP7U/wAAjv7U/wAAhP4cAOT/hP4nAAAAhP4cABwAhP4cABwAhP4AACcAhP7k/xwAhP7k/xwAhP7Z/wAAhP7k/+T/hP7k/+T/hP4AANn/hP4cAOT/hP4cAOT/hP4cABwAhP7k/xwAhP7k/xwAhP7k/+T/hP4cAOT/jv4fAOH/iP4fAOH/iP4AANT/jv4fAOH/iP4AANT/jv4AANT/jv4AACwAiP4AACwAiP4fAB8Ajv4AACwAiP4fAB8Ajv4fAB8Ajv7U/wAAiP7U/wAAiP7h/x8Ajv7U/wAAiP7h/x8Ajv7h/x8Ajv4AANT/iP4AANT/iP7h/+H/jv4AANT/iP7h/+H/jv7h/+H/iP4sAAAAhP4nAAAAhP4cAOT/iP4sAAAAhP4cAOT/iP4fAOH/iP4fAOH/hP4cAOT/hP4AANn/iP4fAOH/hP4AANn/iP4AANT/iP4AANT/hP4AANn/hP7k/+T/iP4AANT/hP7k/+T/iP7h/+H/iP7h/+H/hP7k/+T/hP7Z/wAAiP7h/+H/hP7Z/wAAiP7U/wAAiP7U/wAAhP7Z/wAAhP7k/xwAiP7U/wAAhP7k/xwAiP7h/x8AiP7h/x8AhP7k/xwAhP4AACcAiP7h/x8AhP4AACcAiP4AACwAiP4AACwAhP4AACcAhP4cABwAiP4AACwAhP4cABwAiP4fAB8AiP4fAB8AhP4cABwAhP4nAAAAiP4fAB8AhP4nAAAAiP4sAAAAjv4sAAAAiP4sAAAAiP4fAOH/jv4sAAAAiP4fAOH/jv4fAOH/lP9JAEkAlP9nAAAAlP9JALf/lP9JALf/lP8AAJn/lP+3/7f/lP+3/7f/lP+Z/wAAlP+3/0kAlP+3/0kAlP8AAGcAlP9JAEkAlP9JAEkAlP9JALf/lP+3/7f/lP+3/7f/lP+3/0kAlP9JAEkA","fQCnAgAApwIAAOEDfQCnAgAA4QN9AOED7gKnAnECpwJxAuED7gKnAnEC4QPuAuEDcQKnAvQBpwL0AeEDcQKnAvQB4QNxAuED9AGnAncBpwJ3AeED9AGnAncB4QP0AeEDdwGnAvoApwL6AOEDdwGnAvoA4QN3AeED+gCnAn0ApwJ9AOED+gCnAn0A4QP6AOED6AOnAmsDpwJrA+ED6AOnAmsD4QPoA+EDawOnAu4CpwLuAuEDawOnAu4C4QNrA+ED+gBLAPoASwB2AX4A+gBLAHYBfgB2AX4AfgB+AH4AfgD6AEsAfgB+APoASwD6AEsAfQCnAn0ApwIAAKcCfQCnAgAApwIAAKcCfQAAAgAAAAIAAKcCfQAAAgAApwJ9AKcC+gAAAn0AAAJ9AKcC+gAAAn0ApwL6AKcCdwEAAvoAAAL6AKcCdwEAAvoApwJ3AacC9AEAAncBAAJ3AacC9AEAAncBpwL0AacCcQIAAvQBAAL0AacCcQIAAvQBpwJxAqcC7gIAAnECAAJxAqcC7gIAAnECpwLuAqcCawMAAu4CAALuAqcCawMAAu4CpwJrA6cC6AMAAmsDAAJrA6cC6AMAAmsDpwLoA6cC6AMAAn0AAAJ9AAACawMAAu4CAALuAgACawMAAu4CAAJrAwAC6AMAAn0AAAIAAAACawMAAmsDAALoAwAC6AMAAgAAAAJrAwACdgF+AHYBfgCpAfoAdgF+AKkB+gCpAfoAsAL6ALAC+gDCAiYBsAL6AMICJgHCAiYB6AP0AWsD9AFrAwAC6AP0AWsDAALoAwACawP0Ae4C9AHuAgACawP0Ae4CAAJrAwAC7gL0AXEC9AFxAgAC7gL0AXECAALuAgACcQL0AfQB9AH0AQACcQL0AfQBAAJxAgAC9AH0AXcB9AF3AQAC9AH0AXcBAAL0AQACdwH0AfoA9AH6AAACdwH0AfoAAAJ3AQAC+gD0AX0A9AF9AAAC+gD0AX0AAAL6AAACfQD0AQAA9AEAAAACfQD0AQAAAAJ9AAACpAGkAZMBkwH6ANMBpAGkAfoA0wH6AOoB6gH6ANMB+gCTAZMB6gH6AJMBkwGkAaQBpAFQAJMBYQDTAfoApAFQANMB+gDqAfoA+gAKAPoAIQCTAWEA+gAKAJMBYQCkAVAAUABQAGEAYQD6ACEAUABQAPoAIQD6AAoACgD6ACEA+gBhAGEACgD6AGEAYQBQAFAAUACkAWEAkwEhAPoAUACkASEA+gAKAPoA+gDqAfoA0wFhAJMB+gDqAWEAkwFQAKQBcQIAAu4CAALuAgAC+gAAAn0AAAJ9AAAC+gAAAn0AAAL6AAACcQIAAu4CAAJxAgAC9AEAAnECAAJxAgACdwEAAvoAAAL6AAACdwEAAvoAAAJ3AQAC9AEAAnECAAL0AQACdwEAAncBAAL0AQAC9AEAAvQBAAJ3AQACdgF2AfoAqQH6ANMBkwFhAPoAIQD6AEsAkwFhAPoASwB2AX4AdgF2AfoA0wGTAZMBkwFhAHYBfgCpAfoAqQH6AHYBdgGTAZMB0wH6AJMBYQCpAfoAqQH6AJMBkwHTAfoAKQP6ABgD0AAaA84AGgMmAe4COAHuAjUBGgMmAe4CNQEYAyQBKQP6ABoDzgAsA/oAGgMmARgDJAEpA/oALAP6ABoDJgEpA/oAqQH6AKkB+gB2AXYBqQH6AHYBdgF2AXYBLAP6ABoDzgCYA1AAmANQAN4D+gCYA6QBmAOkAe4C6gFEAqQBRAKkAcICJgHuAjgBGgMmASwD+gCYA1AARAKkAe4COAEaAyYBGgMmAZgDUACYA6QBGgMmAZgDpAFEAqQBfgB2AX4AdgFLAPoAfgB2AUsA+gBLAPoA+gCpAfoAqQF+AHYB+gCpAX4AdgF+AHYBdgF2AXYBdgH6AKkBdgF2AfoAqQH6AKkBsAL6AMICJgFEAqQBRAKkAf4B+gBEAlAARAJQAO4CCgCYA1AAmANQABoDzgDuArwAwgLOALAC+gBEAqQBmANQAO4CvADCAs4AwgLOAEQCpAFEAlAARAJQAJgDUADCAs4ASwD6AEsA+gB+AH4ASwD6AH4AfgB+AH4AxALQAMQC0ACzAvoAxALQALMC+gCzAvoA7gK8AO4CvADCAs4A7gK8AMICzgDCAs4ALAP6ACwD+gAaA84ALAP6ABoDzgAaA84A7gI4Ae4COAEaAyYB7gI4ARoDJgEaAyYBwgImAcICJgHuAjgBwgImAe4COAHuAjgBwgLOAMICzgCwAvoAwgLOALAC+gCwAvoAGgPOABoDzgDuArwAGgPOAO4CvADuArwAGgMmARoDJgEsA/oAGgMmASwD+gAsA/oAfgB+APoASwD6ACEAYQCTAfoA0wH6AKkBYQCTAfoAqQF+AHYBfgB+APoAIQBhAGEAYQCTAX4AdgFLAPoASwD6AH4AfgBhAGEAIQD6AGEAkwFLAPoASwD6AGEAYQAhAPoAawOnAugDpwLoA6cC+gCnAn0ApwJ9AKcC+gCnAn0ApwL6AKcCawOnAugDpwJrA6cC7gKnAmsDpwJrA6cCdwGnAvoApwL6AKcCdwGnAvoApwJ3AacC7gKnAmsDpwLuAqcCcQKnAu4CpwLuAqcC9AGnAncBpwJ3AacC9AGnAncBpwL0AacCcQKnAu4CpwJxAqcC9AGnAvQBpwJxAqcCcQKnAnECpwL0AacCxAIkAe4CNQHuAjgB7gK8ABoDzgAYA9AA7gK8ABgD0ADuAr8AxAIkAe4COAHCAiYBswL6AMQCJAHCAiYBwgLOAO4CvADuAr8AwgLOAO4CvwDEAtAAswL6AMICJgGwAvoAwgLOAMQC0ACzAvoAsAL6AMICzgCzAvoAxAIkAcQCJAHuAjUBxAIkAe4CNQHuAjUBGAPQABgD0ADuAr8AGAPQAO4CvwDuAr8AEwMfAe4CLwHJAh8ByQIfAbkC+gDJAtUAyQLVAO4CxQATA9UAEwPVACMD+gATAx8BEwMfAckCHwHJAtUAyQLVABMD1QATAx8BGAMkARgDJAEpA/oAGAMkASkD+gApA/oAswL6ALMC+gDEAiQBswL6AMQCJAHEAiQB7gK/AO4CvwDEAtAA7gK/AMQC0ADEAtAAKQP6ACkD+gAYA9AAKQP6ABgD0AAYA9AA7gI1Ae4CLwETAx8B7gI1ARMDHwEYAyQBGAMkARMDHwEjA/oAGAMkASMD+gApA/oAKQP6ACMD+gATA9UAKQP6ABMD1QAYA9AAGAPQABMD1QDuAsUAGAPQAO4CxQDuAr8A7gK/AO4CxQDJAtUA7gK/AMkC1QDEAtAAxALQAMkC1QC5AvoAxALQALkC+gCzAvoAswL6ALkC+gDJAh8BswL6AMkCHwHEAiQBxAIkAckCHwHuAi8BxAIkAe4CLwHuAjUB7gI1Ae4CNQEYAyQB7gI1ARgDJAEYAyQBfgB2AfoAqQF2AXYBdgF2AakB+gB2AX4AdgF+APoASwB+AH4AfgB+AEsA+gB+AHYBfgB2AXYBdgF2AX4AdgF+AH4AfgB+AHYB"],["body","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+feb/zX+t/dlAH7++fdlADX+J/Wb/9v93fWb/1n+3fVlAFn+3fVlAFn+J/VlANv95/QAAK393fVlAFn+5/QAAK39J/Wb/9v9ePyb/1H92vub/wH92vtlAAH9ePyb/1H92vtlAAH9ePxlAFH9HPhlAEP+PPhlAJb+PPib/5b+HPhlAEP+PPib/5b+HPib/0P+gfeb/9b+gfdlANb+FvdlAOP+gfeb/9b+FvdlAOP+Fveb/+P+Fveb/+P+FvdlAOP+3fVlAFn+Fveb/+P+3fVlAFn+3fWb/1n+2vub/wH98vmb/+r88vllAOr82vub/wH98vllAOr82vtlAAH95/QAAK39+fQAAI39N/Wb/7r95/QAAK39N/Wb/7r9J/Wb/9v9J/VlANv9N/VlALr9+fQAAI39J/VlANv9+fQAAI395/QAAK39wvyb/3D+x/yb/8n9x/xlAMn9wvyb/3D+x/xlAMn9wvxlAHD+9fllAA/9APllAD79APmb/z799fllAA/9APmb/z799fmb/w/9TfxlAAf/Tfyb/wf/1/ub/0//TfxlAAf/1/ub/0//1/tlAE//pPxlANT9YPxlAG39YPyb/239pPxlANT9YPyb/239pPyb/9T9","XQL6AHECAAFxAvQBcQL0AXEC9AF3AfQBdwH6AF0C+gBxAvQBcQL0AXEC9AF3AfQBdwG/AXcB+gBxAvQBcQL0AXcB9AF3Ab8BcQJkAncBZAJ3AWQCcQJkAncBZAJxAmQCcQJlAnECZAJxAmQCcQJkAnECcQJxAmQCcQJkAnECZAJxAmUCcQJlAnECZQJxAmQCcQJkAnECZAJxAmUCdwGKAF0CigBdAvoAdwGKAF0C+gB3AfoAdwGKAHcB+gBdAvoAdwGKAF0C+gBdAooAcQL0AXECZAJxAmQCcQL0AXECZAJxAvQBcQJxAncBcQJ3AWQCcQJxAncBZAJxAmQCcQL0AXECZAJxAmQCcQL0AXECZAJxAvQBpgJkAqYCZAKmAmQCpgJkAqYCZAKmAmQCcQL0AXEC9AFxAmQCcQL0AXECZAJxAmQCcQL0AXECAAFdAvoAXQL6AHcB+gB3Ab8BdwG/AXcB9AFxAvQBdwG/AXEC9AFxAvQBcQL0AV0C+gB3Ab8BdwG/AXEC9AFxAvQBdwFkAncBZAJ3AWQCdwFkAncBcQJ3AWQCdwFkAncBZAJ3AWQCdwFkAncB9AFCAfQBQgH0AUIBZAJCAWQCQgFkAkIB9AF3AfQBdwFkAncBZAJ3AWQCQgFkAncB9AF3AWQCdwFkAkIB9AFCAWQCdwFkAncBZAJ3AWQCdwFkAkIBZAJ3AWQCdwFkAnECZAJxAmQCdwFkAnECZAJ3AWQCcQJkAnECZAKmAmQCpgJkAqYCZAJxAmQCpgJkAnECZAJxAmQCpgJkAqYCZAJ/ArEAfwKxAF0CigB9AGQCfQBkAskAZAKmAmQCpgJkAvoAZAJCAWQCfwKxAH0AZAKmAmQCpgJkAkIBZAKmAmQCfwKxAKYCZAKmAmQCpgJkAqYCZAJ/ArEAfwKxAKYCZAKmAmQCcQL0AXEC9AFxAmQCcQL0AXECZAJxAmQCcQJkAnECZAKmAmQCpgJkAqYCZAJxAmQCpgJkAnECZAJxAmQCcQJkAnECZQJxAmUCcQJkAnECZQJxAmQCpgJkAqYCcQKmAmQCpgJkAqYCZAKmAmQCpgJkAqYCZAKmAmQCpgJkAqYCZAKmAmQCpgJkAqYCZAKmAmQCpgJkAqYCZAKmAmQCpgJkAqYCZAKmAmQCpgJkAqYCZAKmAmQCpgJkAqYCZAKmAmQCZQP0AXEC9AFxAmQCpgJkAmUDZAJlA/QBcQJkAqYCZAJlA/QBQgFkAkIBZAKmAmQCQgFkAqYCZAKmAmQCfwKxAKYCZAKmAmQCpgJkAkIBZAL6AGQCfwKxAKYCZAKmAmQCfQBkAl0CigB/ArEApgJkAskAZAJ9AGQCpgJkAvoAZAKmAmQCpgJkAn0AZAJ/ArEAfwKxAKYCZAKmAmQCpgJkAqYCZAJ/ArEAdwH0AXcBZAJxAmQCdwH0AXECZAJxAvQBcQJlAnECZAJxAmQCcQJlAnECZAJxAmUCcQKKAHEC+gBdAvoAcQKKAF0C+gBdAooAcQJlAnECZAJxAmQCcQJlAnECZAJxAmUCcQKKAF0CigBdAvoAcQKKAF0C+gBxAvoAcQJkAnECZAJxAmUCdwH0AXEC9AFxAmQCdwH0AXECZAJ3AWQCcwJmAnECZAKmAmQCpgJkAqYCcQKCAnECpgJkAoICcQJ/AmoCeQJoAnMCZgKmAmQCpgJkAn8CagJ5AmgCQgFkAkIB9AF9APQBfQD0AX0AZALJAGQCyQBkAn0AZAJ9APQByQBkAn0A9AFCAfQBQgH0AUIBZAL6AGQC+gBkAkIBZAJ9APQByQBkAkIB9AH6AGQC+gBkAn0A9AHJAGQCyQBkAskAZAL6AGQCyQBkAvoAZAL6AGQCdwFkAncBZAJxAmQCdwFkAnECZAJxAmQCpgJkAnECZAJzAmYCpgJkAnMCZgJ5AmgCggJxAqYCcQKmAmQCpgJkAnkCaAJ/AmoCfwJqAoICcQKmAmQCcQJkAnEC9AFlA/QBZQP0AWUDZAKmAmQCZQP0AaYCZAJxAmQCcQJkAnECZAJ3AWQCcQJkAncBZAJ3AWQCcQJkAnECZQJxAmQCcQJkAnECZQJxAmUCcQJkAnECZQJxAmQCcQJxAnECZAJ3AWQCcQJxAncBZAJ3AXECpgJkAskAZALJAGQCpgJkAskAZAKmAmQCpgJkAnECZAJxAmQCcQJkAnECZAKmAmQCcQJkAqYCZAKmAmQCpgJkAnECZAJxAmQCcQJkAnECZAKmAmQCcQJkAqYCZAKmAmQCcQJlAnECZAJxAmQCcQJlAnECZAJxAmUCcQJkAnECZQJxAmUCcQJkAnECZQJxAmQCcQJlAnECZQJxAmUCcQJlAnECZQJxAmUCcQJlAnECZQJxAmUCcQJlAnECZQJxAmUCcQJlAnECZQJxAmUCcQJlAnECZQJxAmUCcQJlAnECZQJxAmUCcQJlAnECZAJxAmQCcQJlAnECZAJxAmUCcQJkAnECZQJxAmUCcQJkAnECZQJxAmQC+gBkAqYCZAKmAmQC+gBkAqYCZAL6AGQC6AP0AegD6ANrA+gD6AP0AWsD6ANrA/QBawP0AWsD6APuAugDawP0Ae4C6APuAvQB7gL0Ae4C6ANxAugD7gL0AXEC6ANxAvQBcQL0AXEC6AP0AegDcQL0AfQB6AP0AfQB9AH0AfQB6AN3AegD9AH0AXcB6AN3AfQBdwH0AXcB6AP6AOgDdwH0AfoA6AP6APQB6gH6AKQBpAH6AOoB+gDqAVAApAEKAPoACgD6AFAAUAD6AAoA+gAKAKQBUADqAfoA6gH6APoA6gEKAPoACgD6APoACgDqAfoA+gD0AfoA6AN9AOgD+gD0AX0A6AN9APQBfQD0AX0A6AMAAOgDfQD0AQAA6AMAAPQBRAKkAe4C6gGYA6QBmAOkAd4D+gCYA1AAmANQAO4CCgBEAlAARAJQAP4B+gBEAqQBRAKkAZgDpAGYA1AAmANQAEQCUABEAqQBcQL0AXEC7gJxAu4CcQL0AXEC7gJxAvQBawP0AWsD9AFrA+4CawP0AWsD7gJrA+4CcQLuAnEC7gJxAvQBcQLuAnEC9AFxAvQBawPuAmsD9AFrA/QBawPuAmsD9AFrA+4CcQLuAnEC7gJxAvQBcQLuAnEC9AFxAvQBawP0AWsD9AFrA+4CawP0AWsD7gJrA+4CawP0AWsD7gJrA+4CawP0AWsD7gJrA/QBawP0AWsD9AFrA+4CawP0AWsD7gJrA+4CcQL0AXEC7gJrA+4CcQL0AWsD7gJrA/QBcQLuAnEC7gJxAvQBcQLuAnEC9AFxAvQBcQLuAnEC7gJxAvQBcQLuAnEC9AFxAvQBawPuAmsD9AFrA/QBawPuAmsD9AFrA+4CawP0AWsD9AFrA+4CawP0AWsD7gJrA+4CcQLuAnEC7gJxAvQBcQLuAnEC9AFxAvQBawPuAmsD7gJrA/QBawP0AWsD9AFrA3ECawP0AWsDcQJrA+4CcQLuAnEC7gJxAvQBcQLuAnEC9AFxAvQBawP0AWsD9AFrA+4CawP0AWsD7gJrA+4CawP0AWsD9AFrA+4CawP0AWsD7gJrA+4CcQL0AWsD9AFrA+4CcQL0AWsD7gJxAu4CcQL0AXEC7gJxAu4CcQL0AXEC7gJxAvQBcQLuAnEC7gJrA+4CawPuAmsD7gJxAu4CcQLuAnEC7gJxAu4CcQLuAnEC7gJxAu4CawPuAmsD7gJrA+4CawPuAnEC7gJxAu4CawPuAmsD7gJxAu4CawPuAnEC7gJxAu4CawPuAnEC7gJxAu4CawPuAmsD7gJxAu4CawPuAnEC7gJxAu4CawPuAmsD7gJxAu4CawPuAnEC7gJxAu4CcQLuAmsD7gJxAu4CawPuAmsD7gJxAu4CawPuAmsD7gJxAu4CawPuAnEC7gJxAu4CcQLuAmsD7gJrA+4CcQLuAnEC7gJrA+4CawPuAmsD7gJxAu4CawPuAnEC7gJxAu4CcQLuAmsD7gJrA+4CcQLuAnEC7gJrA+4CawPuAmsD7gJxAu4CawPuAnEC7gJxAu4CcQLuAmsD7gJrA+4CcQLuAnEC7gJrA+4CawPuAmsD7gJxAu4CawPuAnEC7gJxAu4CcQLuAmsD7gJrA+4CawPuAmsD7gJxAu4CcQLuAnEC7gJrA+4CcQLuAmsD7gJrA+4CcQL0AXEC9AFrA/QBawP0AWsD9AFxAvQBcQL0AXEC9AFxAvQBcQL0AXEC9AFxAvQBcQL0AWsD9AFrA/QBcQL0AXEC9AFrA/QBcQL0AWsD9AFxAvQBcQL0AXEC9AFxAvQBcQL0AWsD9AFrA/QBcQL0AWsD9AFrA/QBcQL0AXEC9AFxAvQBcQL0AXEC9AFrA/QBcQL0AWsD9AFrA/QBawP0AXEC9AFxAvQBcQL0AWsD9AFrA/QBawP0AWsD9AFxAvQBcQL0AXEC9AFrA/QBcQL0AXEC9AFrA/QBawP0AWsD9AFxAvQBawP0AXEC9AFxAvQBcQL0AWsD9AFrA/QBcQL0AXEC9AFrA/QBawP0AWsD9AFxAvQBawP0AXEC9AFxAvQBcQL0AWsD9AFrA/QBcQL0AXEC9AFrA/QBawP0AWsD9AFxAvQBawP0AXEC9AFxAvQBcQL0AWsD9AFrA/QBawP0AXEC9AFxAvQBcQL0AXEC9AFrA/QBawP0AWsD9AFxAvQBcQL0AWsD9AFrA/QBawP0AWsD9AFrA+4CawP0AWsD7gJrA+4CcQLuAnEC7gJxAvQBcQLuAnEC9AFxAvQBawPuAmsD9AFrA/QBawPuAmsD9AFrA+4CawP0AWsD9AFrA+4CawP0AWsD7gJrA+4CcQL0AXEC9AFxAu4CcQLuAnEC7gJxAnECcQLuAnECcQJxAvQBawP0AWsD9AFrA+4CawP0AWsD7gJrA+4CcQLuAnEC7gJxAvQBcQLuAnEC9AFxAvQBcQL0AXEC7gJxAu4CcQL0AXEC7gJxAvQBcQL0AXEC7gJxAu4CcQL0AXEC7gJxAvQBawP0AWsD9AFrA+4CawP0AWsD7gJrA+4CcQJxAmsDcQJrA/QBcQJxAmsD9AFxAvQBcQLuAmsD7gJrA3ECcQLuAmsDcQJxAnECawP0AWsD9AFrA+4CawP0AWsD7gJrA+4CcQLuAnEC7gJxAvQBcQLuAnEC9AFxAvQBcQLuAnEC9AFxAvQBcQLuAnEC9AFxAu4CcQLuAnEC7gJxAvQBcQLuAnEC9AFxAvQB"],["stock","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qPA4/+77YvI4/1D7YvJD/1D7qPA4/+77YvJD/1D7qPBD/+77UfQ4/9b9kPU4/8D+kPVD/8D+UfQ4/9b9kPVD/8D+UfRD/9b9kPU4/8D++PY4/3f/+PZD/3f/kPU4/8D++PZD/3f/kPVD/8D+UfTJANb9EfPJAIv8EfO+AIv8UfTJANb9EfO+AIv8UfS+ANb98PXJAOf/+PbJAHf/+Pa+AHf/8PXJAOf/+Pa+AHf/8PW+AOf/+PY4/3f/8PU4/+f/8PVD/+f/+PY4/3f/8PVD/+f/+PZD/3f/8/TJAA8A8PXJAOf/8PW+AOf/8/TJAA8A8PW+AOf/8/S+AA8A8PU4/+f/8/Q4/w8A8/RD/w8A8PU4/+f/8/RD/w8A8PVD/+f/YvI4/1D7EfM4/4v8EfND/4v8YvI4/1D7EfND/4v8YvJD/1D7/fHJAAL/KPPJAGj/KPO+AGj//fHJAAL/KPO+AGj//fG+AAL/EfM4/4v8UfQ4/9b9UfRD/9b9EfM4/4v8UfRD/9b9EfND/4v8KPM4/2j//fE4/wL//fFD/wL/KPM4/2j//fFD/wL/KPND/2j/2fDJAOf9/fHJAAL//fG+AAL/2fDJAOf9/fG+AAL/2fC+AOf9","9AHuAhMC7gITAvQB9AHuAhMC9AH0AfQBMgL0ATIC7gJxAu4CMgL0AXEC7gJxAvQBdwFrAHcBfQB3AY8AEwLuAvQB7gJ3Ae4CdwHuAncB7gJ3AckDdwHJA3cB6AN3AegDdwHoA3EC6ANxAu4CcQLuAjIC7gITAu4CEwLuAncB7gJ3AckDdwHJA3cB6ANxAu4CdwHJA3EC7gITAu4CEwLuAjIC7gIyAvQBEwLuAjIC9AETAvQBcQLuAmsD7gJrA/QBcQLuAmsD9AFxAvQBdwH0AfQB9AETAvQBEwL0ATIC9AFxAvQBcQL0AXEC+gD0AfoA9AH6AHcB+gB3ARkBdwEZAXcB9AF3AfQBdwH0ARMC9AFxAvQBcQL0AfQB+gB3ARkBcQL0AXcBGQF3AfQBdwEAAHcBAAB3AR4AdwEAAHcBHgB3AR4AnAD0AX0A9AF9ABICnAD0AX0AEgKcABICnADQAn0A0AJ9AO4CnADQAn0A7gKcAO4CnADQApwA7gJ3Ae4CnADQAncB7gJ3AdACnABfApwAXwKcAHECnABfApwAcQKcAHECmQDQApkA0AKZANACmQDQApoA0AJ/ANACmQDQAn8A0AKBANACnQC7ApkA0AKZANACmQDQApkA0AKBANACgQDQAn0A0AKEAMUCmQDQAoEA0AKBANACmQC4Ap0AuwKZANACmQC4ApkA0AKBANACgQDQAoQAxQKGAMsCjQDFApkAuAKBANACgQDQAoYAywKNAMUCdwHuAvQB7gL0AfQBdwHuAvQB9AF3AfQBnAD0AZwAEgJ3ARICnAD0AXcBEgJ3AfQBdwHcAHcB3AB3AfoAdwHcAHcB+gB3AfoAdwGPAHcBawB3AWsAdwGPAHcBawB3AY8AdwGPAHcBawB3AWsAdwGPAHcBawB3AY8AdwESAncBXwJ3AYMCdwHQAncB7gJ3Ae4CdwESAncBgwJ3AdACdwH0AXcB9AF3ARICdwHQAncB7gJ3AfQBdwESAncB0AJ3AfQBnABfApwAXwKcAHECnABfApwAcQKcAHECdwFfApwAXwKcAHECdwGPAHcBawB3AWsAdwGPAHcBawB3AY8AdwF9AHcBfQB3AY8AdwF9AHcBjwB3AY8AnABxApwAcQKcAIMCnABxApwAgwKcAIMCdwFrAHcBawB3AX0AdwFrAHcBfQB3AX0AWgEFAWYB9ACsAPwBrAD8AbYA7gG3AOwBuADsAbUA7wHPAMsBrAD8AbcA7AG4AOwBWAEIAVoBBQGsAPwBZgH0AHcB3ABYAQgBTQEZAWYB9ABYAQgBWAEIAawA/AG4AOwBuADsAc8AywEBAYYBMAFDAU0BGQFYAQgBWAEIAbgA7AEBAYYBWAEIAQEBhgEwAUMBnABfApwAXwKcAHECnABfApwAcQKcAHECrAD8AWYB9ABmAfQArAD8AWYB9ACsAPwBZgH0ADkBNgF3AY8AdwGPAHcBjwB3AdwAdwGPAHcB3ABmAfQAdwGPAHcBawB3AWsAdwGPAHcBawB3AY8AnABxApwAcQKcAIMCnABxApwAgwKcAIMC9AEeAPQBawD0AdwA9AHcAPQB+gBxAvoA9AEeAPQB3AD0AdwAcQIAAPQBAAD0AR4A9AHcAHEC+gBxAgAA9AEeAPQB3ABxAgAAnABxApwAcQKcAIMCnABxApwAgwKcAIMCdwEeAHcBawB3AWsAdwFrAHcBHgB3AR4AdwFrAHcBHgB3AR4AHAFuATgBywB3AR4A1ADQAncB0AJ3AYMCdwGDApwAgwKZANACdwGDApkA0ALUANAC6QD5AbUA7wGcAF8CnABfAncBXwJ3ARICnABfAncBEgLpAPkBdwGPAHcBjwBMATgBdwEeAHcBawB3AWsAdwEeAHcBawB3AR4AdwEeAHcBawB3AWsAdwEeAHcBawB3AR4ATAE4AXcBjwB3AY8ATAE4AXcBjwBEATABRAEwAXcBjwB3AY8ARAEwAXcBjwA5ATYBWgEFAXcBjwB3AY8AWgEFAXcBjwBmAfQAnACDApkA0AKZANACnACDApkA0AKcAIMCuADsAZwAXwKcAF8CuADsAZwAXwK1AO8BdwEeAHcBawB3AR4AnACDApkA0AKZANACnACDApkA0AKcAIMCtgDuAZwAXwKcAF8CtgDuAZwAXwK3AOwBnACDApkA0AKZANACnACDApkA0AKcAIMCtwDsAZwAXwKcAF8CtwDsAZwAXwK4AOwBrAD8AZwAXwKcAF8CrAD8AZwAXwK2AO4BnACDApoA0AKZANACnACDApkA0AKcAIMCdwEeAHcBawB3AWsAdwEeAHcBawB3AR4AdwGPAHcBjwBaAQUBdwFrAHcBawB3AX0AnABxApwAcQKcAIMCnABxApwAgwKcAIMCdwF9AHcBjwB3AY8AnABfApwAXwKcAHECnABfApwAcQKcAHECdwEeAHcBawB3AY8AdwGPAHcB3AB3AY8AdwGPAHcBawB3AR4AdwGPAHcBjwB3AR4AnACDAncBgwKcAHECdwFfApwAcQJ3AYMCnACDApwAcQKcAHECnACDApwAcQKcAIMCfwDQApoA0AKaANACfwDQApoA0AJ/ANACnABxApwAXwKcAF8CnABxApwAXwKcAHECmgDQApwAgwKcAIMCmgDQApwAgwKaANACZgH0AHcBjwB3AY8AZgH0AHcBjwBmAfQAdwF9AHcBawB3AWsAdwF9AHcBawB3AX0AdwFrAHcBHgB3AR4AdwFrAHcBHgB3AWsAnABfAqwA/AGsAPwBnABfAqwA/AGcAF8CdwGPAHcBfQB3AX0AdwGPAHcBfQB3AY8AnACDApwAcQKcAHECnACDApwAcQKcAIMCnACDApwAcQKcAHECnACDApwAcQKcAIMCdwGPAHcBfQB3AX0AdwGPAHcBfQB3AY8AnABfAqwA/AGsAPwBnABfAqwA/AGcAF8CdwFrAHcBHgB3AR4AdwFrAHcBHgB3AWsAdwF9AHcBawB3AWsAdwF9AHcBawB3AX0AZgH0AHcBjwB3AY8AZgH0AHcBjwBmAfQAmgDQApwAgwKcAIMCmgDQApwAgwKaANACnABxApwAXwKcAF8CnABxApwAXwKcAHECfwDQApoA0AKaANACfwDQApoA0AJ/ANACrAD8AWYB9ABmAfQArAD8AWYB9ACsAPwBrAD8AWYB9ABmAfQArAD8AWYB9ACsAPwBdwFrAHcBHgB3AR4AdwFrAHcBHgB3AWsAfwDQApoA0AKaANACfwDQApoA0AJ/ANACnABxApwAXwKcAF8CnABxApwAXwKcAHECmgC3ApwAhwKcAHECnABxApwAWwKaACsCmgArAn8AKwJ+AFsCfgBbAn0AcQJ+AIcCfgCHAn8AtwKaALcCmgC3ApwAcQKaACsCmgArAn4AWwJ+AIcCmgArAn4AhwKaALcCdwGPAHcBfQB3AX0AdwGPAHcBfQB3AY8AnABfAqwA/AGsAPwBnABfAqwA/AGcAF8CdwF9AHcBawB3AWsAdwF9AHcBawB3AX0AmgDQApwAgwKcAIMCmgDQApwAgwKaANACfwASAn0AWgJ+AFsCfwASAn4AWwJ/ACsCfQCIAn8A0AJ/ALcCfQCIAn8AtwJ+AIcCmgDQApwAgwKcAIcCmgDQApwAhwKaALcCnABfApoAEgKaACsCnABfApoAKwKcAFsCnABxApwAhwKcAIMCnABxApwAgwKcAHECmgC3An8AtwJ/ANACmgC3An8A0AKaANACfgCHAn0AcQJ9AHECfgCHAn0AcQJ9AIMCmgASAoAAEgJ/ACsCmgASAn8AKwKaACsCnABbApwAcQKcAHECnABbApwAcQKcAF8CfQBxAn4AWwJ9AF8CfQBxAn0AXwJ9AHECZgH0AHcBjwB3AY8AZgH0AHcBjwBmAfQAFgGlA6oBWAWa/3IGmv9yBr7++wXo/ZUE6P2VBNb9jwJ1/h0Bdf4dAWH/3P5eABD+XgAQ/qoBdv0jAWj/7wBdARYBpQOa/3IGXgAQ/iMBaP/vAF0B6P2VBHX+HQFeABD+7wBdAZr/cgbo/ZUE6P2VBF4AEP7vAF0BMAFDAQEBhgEBAYYBMAFDAQEBhgEwAUMBdwHcAEwBOAFGAVEBFwG+AekA+QF3ARICdwHcAHcB3ABGAVEBFwG+AXcBEgKcABICfQASAncB3ABGAVEBFwG+AZwAEgJ9ABICRgFRARcBvgF9ABICnQC7ApkAuAKZALgCnQC7ApkAuAKdALsCdwHQAtQA0AIFAUgCRgEiARwBbgF3AR4AnADQAncB0AIFAUgCdwEeAHcBHgB3AR4AdwEeAJwA0AIFAUgCRgEiAXcBHgB3AR4ABQFIAkYBIgF3AR4A3wQdAX8FjwJtBZUEbQWVBJYE+wW7A3IGuwNyBqsBWAU/AqUDuwNyBj8CpQNlAl0B3wQdAW0FlQS7A3IG9gIQ/vQD3P7fBB0BMgJo/6sBdv32AhD+uwNyBmUCXQEyAmj/9gIQ/t8EHQG7A3IGuwNyBjICaP/2AhD+TAE4AUQBMAFEATABTAE4AUQBMAFMATgBtQDvAekA+QHpAPkBtQDvAekA+QG1AO8BmQC4Ao0AxQKNAMUCmQC4Ao0AxQKZALgCTQEZATABQwEwAUMBTQEZATABQwFNARkBOQE2AWYB9ABmAfQAOQE2AWYB9AA5ATYBjQDFAoYAywKGAMsCjQDFAoYAywKNAMUCZgH0AE0BGQFNARkBZgH0AE0BGQFmAfQARgFRAUwBOAFMATgBRgFRAUwBOAFGAVEB1ADQApkA0AKZANAC1ADQApkA0ALUANAChgDLAoQAxQKEAMUChgDLAoQAxQKGAMsCdwEeAHcBHgB3AR4AdwEeAHcBHgB3AR4AHAFuAUYBIgFGASIBHAFuAUYBIgEcAW4BRAEwATkBNgE5ATYBRAEwATkBNgFEATABFwG+AUYBUQFGAVEBFwG+AUYBUQEXAb4BRgEiAQUBSAIFAUgCRgEiAQUBSAJGASIB6QD5ARcBvgEXAb4B6QD5ARcBvgHpAPkBBQFIAtQA0ALUANACBQFIAtQA0AIFAUgCdwEeAHcBHgB3AR4AdwEeAHcBHgB3AR4AzwDLAbUA7wG1AO8BzwDLAbUA7wHPAMsBdwEeAHcBHgB3AR4AdwEeAHcBHgB3AR4AmQDQAp0AuwKdALsCmQDQAp0AuwKZANACAQGGAc8AywHPAMsBAQGGAc8AywEBAYYB"],["barrel","hANd//wAPCtd//wAPCuN/3ABPCuN/3ABhAON/3ABhANo/xcBPCuN/3ABhANo/xcBhANd//wAPCtoAK0BhANoAK0BhAN0AOoBPCtoAK0BhAN0AOoBPCt0AOoBhAOZ/60BhAON/3ABPCuN/3ABhAOZ/60BPCuN/3ABPCuZ/60BPCsAAFkAhAMAAFkAhAN0AIkAPCsAAFkAhAN0AIkAPCt0AIkAPCt0AHABPCukAPwAhAOkAPwAhAOZABcBhAN0AHABPCt0AHABhAOkAPwAhAOZABcBPCt0AHABNwJo/+r/9gFo/4L/SQJo/4L/zgJo/1wAhANo/1wAhANo/+IANwJo/+r/SQJo/4L/zgJo/1wAQQJo//n/NwJo/+r/zgJo/1wAzgJo/1wAhANo/+IAhANo/xcBhANo/xcBhANo/3ABJQNo/3AB9gJo/yEBhAJo/xkBigJo/woBhANo/xcBJQNo/3AB9gJo/yEBQQJo//n/zgJo/1wAhANo/xcBWAJo/78AQgJo/2oAVQJo/xoAVQJo/xoAQQJo//n/hANo/xcB9gJo/yEBigJo/woB7AJo/xAB1wJo/+4AlwJo/+0AWAJo/78AhANo/xcB9gJo/yEB7AJo/xAB1wJo/+4AWAJo/78AVQJo/xoAhANo/xcB7AJo/xAB1wJo/+4AhANo/xcB1wJo/+4AVQJo/xoAbSfd/yoDGivd/zcDif7d/zcDif7d/zcDif7d/yQDhAPd//IChAPd//ICGivd//ICbSfd//8ChAPd//ICbSfd//8ClCbd//8ClCbd/yoDbSfd/yoDif7d/zcD5SXd/yoDlCbd/yoDif7d/zcDhAPd//IClCbd//8C5SXd//8ChAPd//IC5SXd//8CDCXd//8CDCXd/yoD5SXd/yoDif7d/zcDXCTd/yoDDCXd/yoDif7d/zcDhAPd//ICDCXd//8CXCTd//8ChAPd//ICXCTd//8CgyPd//8CgyPd/yoDXCTd/yoDif7d/zcD0yLd/yoDgyPd/yoDif7d/zcDhAPd//ICgyPd//8C0yLd//8ChAPd//IC0yLd//8C+iHd//8C+iHd/yoD0yLd/yoDif7d/zcDSiHd/yoD+iHd/yoDif7d/zcDhAPd//IC+iHd//8CSiHd//8ChAPd//ICSiHd//8CcSDd//8CcSDd/yoDSiHd/yoDif7d/zcDwh/d/yoDcSDd/yoDif7d/zcDhAPd//ICcSDd//8Cwh/d//8ChAPd//ICwh/d//8C6R7d//8C6R7d/yoDwh/d/yoDif7d/zcDOR7d/yoD6R7d/yoDif7d/zcDhAPd//IC6R7d//8COR7d//8ChAPd//ICOR7d//8CYB3d//8CYB3d/yoDOR7d/yoDif7d/zcDsBzd/yoDYB3d/yoDif7d/zcDhAPd//ICYB3d//8CsBzd//8ChAPd//ICsBzd//8C1xvd//8C1xvd/yoDsBzd/yoDif7d/zcDJxvd/yoD1xvd/yoDif7d/zcDhAPd//IC1xvd//8CJxvd//8ChAPd//ICJxvd//8CThrd//8CThrd/yoDJxvd/yoDif7d/zcDnxnd/yoDThrd/yoDif7d/zcDhAPd//ICThrd//8Cnxnd//8ChAPd//ICnxnd//8Cxhjd//8Cxhjd/yoDnxnd/yoDif7d/zcDFhjd/yoDxhjd/yoDif7d/zcDhAPd//ICxhjd//8CFhjd//8ChAPd//ICFhjd//8CPRfd//8CPRfd/yoDFhjd/yoDif7d/zcDjRbd/yoDPRfd/yoDif7d/zcDhAPd//ICPRfd//8CjRbd//8ChAPd//ICjRbd//8CtBXd//8CtBXd/yoDjRbd/yoDif7d/zcDBBXd/yoDtBXd/yoDif7d/zcDhAPd//ICtBXd//8CBBXd//8ChAPd//ICBBXd//8CKxTd//8CKxTd/yoDBBXd/yoDif7d/zcDfBPd/yoDKxTd/yoDif7d/zcDhAPd//ICKxTd//8CfBPd//8ChAPd//ICfBPd//8CoxLd//8CoxLd/yoDfBPd/yoDif7d/zcD8xHd/yoDoxLd/yoDif7d/zcDhAPd//ICoxLd//8C8xHd//8ChAPd//IC8xHd//8CGhHd//8CGhHd/yoD8xHd/yoDif7d/zcDahDd/yoDGhHd/yoDif7d/zcDhAPd//ICGhHd//8CahDd//8ChAPd//ICahDd//8CkQ/d//8CkQ/d/yoDahDd/yoDif7d/zcD4Q7d/yoDkQ/d/yoDif7d/zcDhAPd//ICkQ/d//8C4Q7d//8ChAPd//IC4Q7d//8CCA7d//8CCA7d/yoD4Q7d/yoDif7d/zcDWQ3d/yoDCA7d/yoDif7d/zcDhAPd//ICCA7d//8CWQ3d//8ChAPd//ICWQ3d//8CgAzd//8CgAzd/yoDWQ3d/yoDif7d/zcD0Avd/yoDgAzd/yoDif7d/zcDhAPd//ICgAzd//8C0Avd//8ChAPd//IC0Avd//8C9wrd//8C9wrd/yoD0Avd/yoDif7d/zcDhAPd//IC9wrd//8C9wrd/yoDif7d/zcDhAPd//IC9wrd/yoD5SXd//8ClCbd//8ClCbd/yoD5SXd//8ClCbd/yoD5SXd/yoDXCTd//8CDCXd//8CDCXd/yoDXCTd//8CDCXd/yoDXCTd/yoDgAzd//8CgAzd/yoD0Avd/yoDgAzd//8C0Avd/yoD0Avd//8CGivd//ICGivd/zcDbSfd/yoDGivd//ICbSfd/yoDbSfd//8CfBPd//8CKxTd//8CKxTd/yoDfBPd//8CKxTd/yoDfBPd/yoDoxLd//8CoxLd/yoD8xHd/yoDoxLd//8C8xHd/yoD8xHd//8CGhHd//8CGhHd/yoDahDd/yoDGhHd//8CahDd/yoDahDd//8CkQ/d//8CkQ/d/yoD4Q7d/yoDkQ/d//8C4Q7d/yoD4Q7d//8Cnxnd//8CThrd//8CThrd/yoDnxnd//8CThrd/yoDnxnd/yoDFhjd//8Cxhjd//8Cxhjd/yoDFhjd//8Cxhjd/yoDFhjd/yoDPRfd/yoDjRbd/yoDjRbd//8CPRfd/yoDjRbd//8CPRfd//8CtBXd/yoDBBXd/yoDBBXd//8CtBXd/yoDBBXd//8CtBXd//8CCA7d/yoDWQ3d/yoDWQ3d//8CCA7d/yoDWQ3d//8CCA7d//8CgyPd/yoD0yLd/yoD0yLd//8CgyPd/yoD0yLd//8CgyPd//8C+iHd/yoDSiHd/yoDSiHd//8C+iHd/yoDSiHd//8C+iHd//8CcSDd/yoDwh/d/yoDwh/d//8CcSDd/yoDwh/d//8CcSDd//8C6R7d/yoDOR7d/yoDOR7d//8C6R7d/yoDOR7d//8C6R7d//8CYB3d/yoDsBzd/yoDsBzd//8CYB3d/yoDsBzd//8CYB3d//8C1xvd/yoDJxvd/yoDJxvd//8C1xvd/yoDJxvd//8C1xvd//8ChANo/1wAzgJo/1wAiAKV/+j/hANo/1wAiAKV/+j/hAOV/+j/PCsAAH0APCtbAKIAn/5bAKIAPCsAAH0An/5bAKIAn/4AAH0A7f6kAND/oP6kAND/oP5d/9D/7f6kAND/oP5d/9D/7f5d/9D/hAOkAPwAPCukAPwAPCt0AIkAPCt0AIkAhAN0AIkAhAOZAOIAPCt0AIkAhAOZAOIAhAOkAPwANwJd/+r/NwJo/+r/DAJo/3cANwJd/+r/DAJo/3cADAJd/3cAhAOZAFwAhANsAOj/iAJsAOj/hAOZAFwAiAJsAOj/zgKZAFwAhANsAOj/hAMAALj/awIAALj/hANsAOj/awIAALj/iAJsAOj/n/50//wAif50//wAif5m//wAif5m//wAvf5m//wAvf6B//wAvf6B//wAn/6B//wAn/50//wAn/50//wAif5m//wAvf6B//wAif6TAHABif6kAHABif6kACQAif5d/yQAif5d/3ABif5m/3ABif5m//wAif50//wAif6d/5kAif5d/yQAif5m/3ABif5m//wAif4AAIkBif4AAK0Bif6TAHABif5kAGABif4AAIkBif6TAHABif5d/yQAif5m//wAif6d/5kAif5d/yQAif6d/5kAif4AAHAAif6NAPwAif5kAGABif6TAHABif5d/yQAif4AAHAAif5kAJkAif6NAPwAif6TAHABif6kACQAif6kACQAif5d/yQAif5kAJkAif6kACQAif5kAJkAif6NAPwAsyrs/zcD7Srs/zcD7Srs/2AD7Srs/2AD0Crs/24Dsyrs/2AD7Srs/2ADsyrs/2ADsyrs/zcD7f5d/9D/oP5d/9D/vv5d/4L/vv5d/4L/EQBd/4L/EQBd/yMA7f5d/9D/vv5d/4L/EQBd/yMAif5d/3ABif5d/yQA7f5d/yQA7f5d/yQA7f5d/9D/EQBd/yMA7f5d/yQAEQBd/yMAzgBd/yMAJQNd/3ABif5d/3AB7f5d/yQAhAJd/xkB9gJd/yEBJQNd/3ABhAJd/xkBJQNd/3AB7f5d/yQAhAJd/xkB7f5d/yQAzgBd/yMAMAJd/+EAhAJd/xkBzgBd/yMA7QBd//z/0QBd/4L/9gFd/4L/MAJd/+EAzgBd/yMA7QBd//z/9gFd/4L/NwJd/+r/DAJd/3cADAJd/3cAMAJd/+EA7QBd//z/7QBd//z/9gFd/4L/DAJd/3cAPCum/7cCn/6m/7cCn/4AAN0CPCum/7cCn/4AAN0CPCsAAN0CPCuN/+oBPCtd/10ChANd/10CPCuN/+oBhANd/10ChAON/+oBPCtbAAMCvf5bAAMCvf4AAN0BPCtbAAMCvf4AAN0BPCsAAN0BPCuN/4kAPCtd//wAhANd//wAhANo/+IAhAON/4kAPCuN/4kAhANd//wAhANo/+IAPCuN/4kAhAOTAK0BhAOkAK0BhAOkAF0ChAOkAF0ChAN0AOoBhANoAK0BhANoAK0BhAN0AHABhAOZABcBhAOZABcBhAOZAHABhAOTAHABhAOTAK0BhAOkAF0ChANoAK0BhANoAK0BhAOZABcBhAOTAHABhAOTAK0BhANoAK0BhAOTAHABhAON/9ECif6A//UCif5d/10ChANd/10CPCtd/10CPCuN/9EChAON/9ECif5d/10ChANd/10ChAON/9EChANd/10CPCuN/9EChAOV/+j/iAKV/+j/awIAALj/hAOV/+j/awIAALj/hAMAALj/PCsAAFkAPCuN/4kAhAON/4kAPCsAAFkAhAON/4kAhAMAAFkAvv5d/4L/oP5d/9D/oP6kAND/vv5d/4L/oP6kAND/vv6kAIL/lwJo/+0AlwJd/+0AWAJd/78AlwJo/+0AWAJd/78AWAJo/78AlwKZAO0AWAKZAL8AWAKkAL8AlwKZAO0AWAKkAL8AlwKkAO0ANwKkAOr/NwKZAOr/9gGZAIL/NwKkAOr/9gGZAIL/9gGkAIL/DAKkAHcAMAKkAOEAMAKZAOEADAKkAHcAMAKZAOEADAKZAHcANwKkAOr/DAKkAHcADAKZAHcANwKkAOr/DAKZAHcANwKZAOr/hAKkABkB9gKkACEB9gKZACEBhAKkABkB9gKZACEBhAKZABkB7f6kACQA7f6kAND/7f5d/9D/7f6kACQA7f5d/9D/7f5d/yQAPCt0AOoBhAN0AOoBhAOkAF0CPCt0AOoBhAOkAF0CPCukAF0CHgJd/3IAQQJd//n/VQJd/xoAHgJd/3IAVQJd/xoAQgJd/2oAigJd/woBPQJd/9YAHgJd/3IA1wJd/+4A7AJd/xABigJd/woBlwJd/+0A1wJd/+4AigJd/woBHgJd/3IAQgJd/2oAWAJd/78AWAJd/78AlwJd/+0AigJd/woBWAJd/78AigJd/woBHgJd/3IAPCsAAN0Cn/4AAN0Cn/5bALcCPCsAAN0Cn/5bALcCPCtbALcCNwJd/+r/9gFd/4L/9gFo/4L/NwJd/+r/9gFo/4L/NwJo/+r/7QBd//z/7QCkAPz/0QCkAIL/7QBd//z/0QCkAIL/0QBd/4L/n/4AAHAAif4AAHAAif6d/5kAn/4AAHAAif6d/5kAn/6d/5kAhAJd/xkBhAJo/xkB9gJo/yEBhAJd/xkB9gJo/yEB9gJd/yEBPQKkANYAigKkAAoB7AKkABAB7AKkABAB1wKkAO4AlwKkAO0APQKkANYA7AKkABABlwKkAO0AQQKkAPn/HgKkAHIAPQKkANYAQgKkAGoAVQKkABoAQQKkAPn/PQKkANYAlwKkAO0AWAKkAL8AQgKkAGoAQQKkAPn/PQKkANYAWAKkAL8AQgKkAGoAPQKkANYAPCum/wMCn/6m/wMCn/6B/10CPCum/wMCn/6B/10CPCuB/10ChANsAOj/hAOZAFwAhAOZAOIAhANsAOj/hAOZAOIAhAN0AIkAhAOV/+j/hAMAALj/hANsAOj/hANo/+IAhANo/1wAhAOV/+j/hAON/4kAhANo/+IAhAOV/+j/hAOV/+j/hANsAOj/hAN0AIkAhAMAAFkAhAON/4kAhAOV/+j/hAN0AIkAhAMAAFkAhAOV/+j/vv6kAIL/EQCkAIL/EQBd/4L/vv6kAIL/EQBd/4L/vv5d/4L/n/4AAHAAn/5kAJkAif5kAJkAn/4AAHAAif5kAJkAif4AAHAAMAJo/+EAhAJo/xkBhAJd/xkBMAJo/+EAhAJd/xkBMAJd/+EAvf6bAK0Bif6bAK0Bif6kAK0Bif6kAK0BhAOkAK0BhAOTAK0BhAOTAK0Bvf6TAK0Bvf6bAK0Bvf6bAK0Bif6kAK0BhAOTAK0Bvf5m//wAif5m//wAif5m/3ABvf5m//wAif5m/3ABvf5m/3AB7QCkAPz/7QBd//z/zgBd/yMA7QCkAPz/zgBd/yMAzgCkACMAEQBd/yMAEQCkACMAzgCkACMAEQBd/yMAzgCkACMAzgBd/yMAPCtbAFcBn/5bAFcBn/6AAPwAPCtbAFcBn/6AAPwAPCuAAPwAiAKV/+j/zgJo/1wASQJo/4L/SQKZAIL/zgKZAFwAiAJsAOj/awIAALj/iAKV/+j/SQJo/4L/SQKZAIL/iAJsAOj/awIAALj/SQJo/4L/SQKZAIL/awIAALj/PCt0AIkAPCukAPwAPCuAAPwAPCt0AIkAPCuAAPwAPCtbAKIAPCuB//wAPCtd//wAPCuN/4kAPCum/6IAPCuB//wAPCuN/4kAPCsAAFkAPCt0AIkAPCtbAKIAPCsAAH0APCum/6IAPCuN/4kAPCsAAFkAPCtbAKIAPCsAAH0APCsAAH0APCuN/4kAPCsAAFkAvf4AAN0Bn/4AAN0Bn/6m/wMCn/6m/wMCPCum/wMCPCsAAN0Bvf4AAN0Bn/6m/wMCPCsAAN0Bvf4AAK0Bif4AAK0Bif4AANABn/4AANABn/4AAN0Bvf4AAN0Bvf4AAK0Bif4AANABn/4AANABn/4AANABvf4AAN0Bvf4AAK0Bn/5kAMACn/6NAF0Cn/6AAF0Cn/5kAMACn/6AAF0Cn/5bALcCn/4AAN0Bn/4AANABn/6d//oBn/6m/wMCn/4AAN0Bn/6d//oBn/4AAOoCn/5kAMACn/5bALcCn/4AAOoCn/5bALcCn/4AAN0Cn/6m/wMCn/6d//oBn/50/10Cn/6B/10Cn/6m/wMCn/50/10Cn/6d/8ACn/4AAOoCn/4AAN0Cn/6m/7cCn/6B/10Cn/50/10Cn/6d/8ACn/4AAN0Cn/6m/7cCn/6m/7cCn/50/10Cn/6d/8ACHgJd/3IAHgJo/3IAQQJo//n/HgJd/3IAQQJo//n/QQJd//n/PQJo/9YAigJo/woBhAJo/xkBDAJo/3cANwJo/+r/QQJo//n/DAJo/3cAQQJo//n/HgJo/3IAPQJo/9YAhAJo/xkBMAJo/+EADAJo/3cAHgJo/3IAPQJo/9YAPQJo/9YAMAJo/+EADAJo/3cAPCsAAHwBvf4AAHwBn/4AAHwBn/4AAHwBn/5bAFcBPCtbAFcBn/4AAHwBPCtbAFcBPCsAAHwBn/6d/8ACif6d/8ACif4AAOoCn/6d/8ACif4AAOoCn/4AAOoCPCuB//wAvf6B//wAvf6m/1cBPCuB//wAvf6m/1cBPCum/1cBJQNo/3ABJQNd/3AB9gJd/yEBJQNo/3AB9gJd/yEB9gJo/yEBigKkAAoBPQKkANYAPQKZANYAigKkAAoBPQKZANYAigKZAAoBQgKZAGoAVQKZABoAVQKkABoAQgKZAGoAVQKkABoAQgKkAGoAMAKZAOEAMAKkAOEAhAKkABkBMAKZAOEAhAKkABkBhAKZABkB7AKZABAB1wKZAO4A1wKkAO4A7AKZABAB1wKkAO4A7AKkABABWAKZAL8AQgKZAGoAQgKkAGoAWAKZAL8AQgKkAGoAWAKkAL8A1wKZAO4AlwKZAO0AlwKkAO0A1wKZAO4AlwKkAO0A1wKkAO4AhANo/+IAhANd//wAhANo/xcB7AKkABABigKkAAoBigKZAAoB7AKkABABigKZAAoB7AKZABABVQKZABoAQQKZAPn/QQKkAPn/VQKZABoAQQKkAPn/VQKkABoAHgKkAHIAQQKkAPn/QQKZAPn/HgKkAHIAQQKZAPn/HgKZAHIAPQKkANYAHgKkAHIAHgKZAHIAPQKkANYAHgKZAHIAPQKZANYAn/50/10Cif50/10Cif6d/8ACn/50/10Cif6d/8ACn/6d/8ACQgJo/2oAQgJd/2oAVQJd/xoAQgJo/2oAVQJd/xoAVQJo/xoAigJd/woBigJo/woBPQJo/9YAigJd/woBPQJo/9YAPQJd/9YA7AJo/xAB7AJd/xAB1wJd/+4A7AJo/xAB1wJd/+4A1wJo/+4AWAJo/78AWAJd/78AQgJd/2oAWAJo/78AQgJd/2oAQgJo/2oA1wJo/+4A1wJd/+4AlwJd/+0A1wJo/+4AlwJd/+0AlwJo/+0AEQBd/yMAEQBd/4L/EQCkAIL/EQBd/yMAEQCkAIL/EQCkACMAPCuZ/60BPCuN/+oBhAON/+oBPCuZ/60BhAON/+oBhAOZ/60BDAJd/3cADAJo/3cAMAJo/+EADAJd/3cAMAJo/+EAMAJd/+EAVQJo/xoAVQJd/xoAQQJd//n/VQJo/xoAQQJd//n/QQJo//n/PQJd/9YAPQJo/9YAHgJo/3IAPQJd/9YAHgJo/3IAHgJd/3IAn/5kAGABn/4AAIkBif4AAIkBn/5kAGABif4AAIkBif5kAGABn/4AANABif4AANABif6d//oBn/4AANABif6d//oBn/6d//oB7AJd/xAB7AJo/xABigJo/woB7AJd/xABigJo/woBigJd/woBn/6d//oBif6d//oBif50/10Cn/6d//oBif50/10Cn/50/10ChAN0ANECPCt0ANECPCukAF0ChAOkAF0Cif6kAF0Cif6BAPUChAN0ANECPCukAF0ChAOkAF0ChAN0ANEChAOkAF0Cif6BAPUChANoAK0BPCtoAK0BPCt0AHABhANoAK0BPCt0AHABhAN0AHABn/6NAF0Cn/5kAMACif5kAMACn/6NAF0Cif5kAMACif6NAF0Cn/5kAMACn/4AAOoCif4AAOoCn/5kAMACif4AAOoCif5kAMACn/6d/5kAif6d/5kAif50//wAn/6d/5kAif50//wAn/50//wAn/6NAPwAn/5kAGABif5kAGABn/6NAPwAif5kAGABif6NAPwAn/5kAJkAn/6NAPwAif6NAPwAn/5kAJkAif6NAPwAif5kAJkAvf6TAHABhAOTAHABhAOZAHABJQOZAHABJQOkAHABif6kAHABvf6TAHABhAOZAHABJQOZAHABif6kAHABif6TAHABvf6TAHABvf6TAHABJQOZAHABif6kAHABhANd/10Cif5d/10Cif5d/60BhANd/10Cif5d/60BhANd/60Bif4AAK0Bvf4AAK0Bvf6TAHABif4AAK0Bvf6TAHABif6TAHABvf5m/3ABif5m/3ABif5d/3ABif5d/3ABJQNd/3ABJQNo/3ABJQNo/3ABhANo/3ABhANu/3ABhANu/3ABvf5u/3ABvf5m/3ABvf5m/3ABif5d/3ABJQNo/3ABvf5m/3ABJQNo/3ABhANu/3ABvf5u/60BhANu/60BhANd/60Bif5d/60Bif4AAK0Bvf4AAK0Bvf5u/60BhANd/60Bif5d/60Bif5d/60Bvf4AAK0Bvf5u/60BPCtbALcCn/5bALcCn/6AAF0Cvf6AAF0CPCuAAF0CPCtbALcCn/6AAF0Cvf6AAF0CPCtbALcCPCuB/10Cn/6B/10Cn/6m/7cCPCuB/10Cn/6m/7cCPCum/7cCHgKZAHIAQQKZAPn/NwKZAOr/hAKZABkB9gKZACEB7AKZABABhAKZABkB7AKZABABigKZAAoBHgKZAHIANwKZAOr/DAKZAHcAhAKZABkBigKZAAoBPQKZANYAPQKZANYAHgKZAHIADAKZAHcAMAKZAOEAhAKZABkBPQKZANYADAKZAHcAMAKZAOEAPQKZANYAPCuAAPwAn/6AAPwAn/5bAKIAPCuAAPwAn/5bAKIAPCtbAKIAPCum/6IAn/6m/6IAn/6B//wAn/6B//wAvf6B//wAPCuB//wAn/6B//wAPCuB//wAPCum/6IAPCum/1cBvf6m/1cBvf4AAHwBPCum/1cBvf4AAHwBPCsAAHwBPCsAAH0An/4AAH0An/6m/6IAPCsAAH0An/6m/6IAPCum/6IAhAOkAPwAhAOZAOIAhAOZABcBPCtbAAMCPCuAAF0Cvf6AAF0CPCtbAAMCvf6AAF0Cvf5bAAMCif6kACQA7f6kACQA7f5d/yQAif6kACQA7f5d/yQAif5d/yQADAKkAHcANwKkAOr/9gGkAIL/9gGkAIL/0QCkAIL/7QCkAPz/9gGkAIL/7QCkAPz/zgCkACMADAKkAHcA9gGkAIL/zgCkACMAEQCkACMAEQCkAIL/vv6kAIL/DAKkAHcAzgCkACMAEQCkACMAMAKkAOEADAKkAHcAEQCkACMAvv6kAIL/oP6kAND/7f6kAND/7f6kACQAif6kACQAif6kAHABEQCkACMAvv6kAIL/7f6kAND/7f6kACQAif6kAHABJQOkAHABEQCkACMA7f6kAND/7f6kACQAhAKkABkBMAKkAOEAEQCkACMAJQOkAHAB9gKkACEBhAKkABkBEQCkACMA7f6kACQAJQOkAHABEQCkACMAJQOkAHABhAKkABkBhAOTAK0BhAOTAHABvf6TAHABhAOTAK0Bvf6TAHABvf6TAK0BhANu/3ABhANu/60Bvf5u/60BhANu/3ABvf5u/60Bvf5u/3ABhAOkAK0Bif6kAK0Bif6kAF0ChAOkAK0Bif6kAF0ChAOkAF0Cvf5u/3ABvf5u/60Bvf4AAK0Bvf4AAK0Bvf4AAHwBvf6m/1cBvf6m/1cBvf6B//wAvf5m//wAvf5m//wAvf5m/3ABvf5u/3ABvf5u/3ABvf4AAK0Bvf6m/1cBvf6m/1cBvf5m//wAvf5u/3ABvf4AAK0Bif4AAK0Bif4AAIkBn/4AAIkBn/4AAHwBvf4AAHwBvf4AAK0Bif4AAIkBn/4AAIkBn/4AAIkBvf4AAHwBvf4AAK0B9gFo/4L/9gFd/4L/0QBd/4L/0QBd/4L/0QCkAIL/9gGkAIL/9gGZAIL/SQKZAIL/SQJo/4L/0QBd/4L/9gGkAIL/9gGZAIL/9gGZAIL/SQJo/4L/9gFo/4L/9gFo/4L/0QBd/4L/9gGZAIL/if5d/60Bif5d/10Cif6A//UCif7d/yQDif7d/zcDif4kADcDif4AANABif4AAK0Bif5d/60Bif6d//oBif4AANABif5d/60Bif6A//UCif7d/yQDif4kADcDif4kACQDif6BAPUCif6kAF0Cif6A//UCif4kADcDif4kACQDif50/10Cif6d//oBif5d/60Bif50/10Cif5d/60Bif6A//UCif6kAF0Cif6kAK0Bif6bAK0Bif6bAF0Cif6NAF0Cif5kAMACif6kAF0Cif6bAK0Bif6bAF0Cif6d/8ACif50/10Cif6A//UCif4AAOoCif6d/8ACif6A//UCif6kAF0Cif6bAF0Cif5kAMACif4AAOoCif6A//UCif4kACQDif4kACQDif6kAF0Cif5kAMACif4kACQDif5kAMACif4AAOoCif6bAK0Bvf6bAK0Bvf6bAF0Cif6bAK0Bvf6bAF0Cif6bAF0Cvf6TAHABvf4AAK0Bvf4AAN0Bvf5bAAMCvf6AAF0Cvf6bAF0Cvf6TAHABvf4AAN0Bvf5bAAMCvf6bAF0Cvf6bAK0Bvf6TAK0Bvf6TAK0Bvf6TAHABvf5bAAMCvf5bAAMCvf6bAF0Cvf6TAK0BJQOZAHAB9gKZACEB9gKkACEBJQOZAHAB9gKkACEBJQOkAHABhAN0ANECif6BAPUCif4kACQDhAN0ANECif4kACQDhAMkAPICGivd//IChAPd//IChAON/9ECPCuN/9ECPCsAAAADGisAAAADGivd//IChAON/9ECPCuN/9ECGivd//ICPCuN/9ECGisAAAADhAPd//ICif7d/yQDif6A//UChAPd//ICif6A//UChAON/9EChANu/3ABhANo/3ABhANo/xcBhANo/xcBhAON/3ABhAOZ/60BhAOZ/60BhAON/+oBhANd/10ChANd/10ChANd/60BhANu/60BhANu/3ABhANo/xcBhAOZ/60BhAOZ/60BhANd/10ChANu/60BhANu/3ABhAOZ/60BhANu/60BsyoVADcD7SoVADcDGiskADcDGiskADcDif4kADcDif7d/zcDif7d/zcDGivd/zcD7Srs/zcDif7d/zcD7Srs/zcDsyrs/zcDsyoVADcDGiskADcDif7d/zcDsyoVADcDif7d/zcDsyrs/zcDhAOZAOIAhAOZAFwAzgKZAFwAzgKZAFwASQKZAIL/9gGZAIL/zgKZAFwA9gGZAIL/NwKZAOr/hAOZABcBhAOZAOIAzgKZAFwAJQOZAHABhAOZAHABhAOZABcB9gKZACEBJQOZAHABhAOZABcBhAOZABcBzgKZAFwANwKZAOr/hAOZABcBNwKZAOr/QQKZAPn/7AKZABAB9gKZACEBhAOZABcBWAKZAL8AlwKZAO0A1wKZAO4A1wKZAO4A7AKZABABhAOZABcBhAOZABcBQQKZAPn/VQKZABoAVQKZABoAQgKZAGoAWAKZAL8AWAKZAL8A1wKZAO4AhAOZABcBhAOZABcBVQKZABoAWAKZAL8A4Q4kACoDkQ8kACoDkQ8kAP8C4Q4kACoDkQ8kAP8C4Q4kAP8CWQ0kACoDCA4kACoDCA4kAP8CWQ0kACoDCA4kAP8CWQ0kAP8C0AskACoDgAwkACoDgAwkAP8C0AskACoDgAwkAP8C0AskAP8CBBUkACoDtBUkACoDtBUkAP8CBBUkACoDtBUkAP8CBBUkAP8CfBMkACoDKxQkACoDKxQkAP8CfBMkACoDKxQkAP8CfBMkAP8C8xEkACoDoxIkACoDoxIkAP8C8xEkACoDoxIkAP8C8xEkAP8CPRckAP8CjRYkAP8CjRYkACoDPRckAP8CjRYkACoDPRckACoDlCYkAP8CbSckAP8CGiskAPIChAMkAPICif4kACQDif4kADcDif4kADcDGiskADcDbSckACoDif4kADcDbSckACoDlCYkACoDlCYkAP8CGiskAPIChAMkAPIC5SUkAP8ClCYkAP8ChAMkAPICif4kADcDlCYkACoD5SUkACoDif4kADcD5SUkACoDDCUkACoDDCUkAP8C5SUkAP8ChAMkAPICXCQkAP8CDCUkAP8ChAMkAPICif4kADcDDCUkACoDXCQkACoDif4kADcDXCQkACoDgyMkACoDgyMkAP8CXCQkAP8ChAMkAPIC0yIkAP8CgyMkAP8ChAMkAPICif4kADcDgyMkACoD0yIkACoDif4kADcD0yIkACoD+iEkACoD+iEkAP8C0yIkAP8ChAMkAPICSiEkAP8C+iEkAP8ChAMkAPICif4kADcD+iEkACoDSiEkACoDif4kADcDSiEkACoDcSAkACoDcSAkAP8CSiEkAP8ChAMkAPICwh8kAP8CcSAkAP8ChAMkAPICif4kADcDcSAkACoDwh8kACoDif4kADcDwh8kACoD6R4kACoD6R4kAP8Cwh8kAP8ChAMkAPICOR4kAP8C6R4kAP8ChAMkAPICif4kADcD6R4kACoDOR4kACoDif4kADcDOR4kACoDYB0kACoDYB0kAP8COR4kAP8ChAMkAPICsBwkAP8CYB0kAP8ChAMkAPICif4kADcDYB0kACoDsBwkACoDif4kADcDsBwkACoD1xskACoD1xskAP8CsBwkAP8ChAMkAPICJxskAP8C1xskAP8ChAMkAPICif4kADcD1xskACoDJxskACoDif4kADcDJxskACoDThokACoDThokAP8CJxskAP8ChAMkAPICnxkkAP8CThokAP8ChAMkAPICif4kADcDThokACoDnxkkACoDif4kADcDnxkkACoDxhgkACoDxhgkAP8CnxkkAP8ChAMkAPICFhgkAP8CxhgkAP8ChAMkAPICif4kADcDxhgkACoDFhgkACoDif4kADcDFhgkACoDPRckACoDPRckAP8CFhgkAP8ChAMkAPICjRYkAP8CPRckAP8ChAMkAPICif4kADcDPRckACoDjRYkACoDif4kADcDjRYkACoDtBUkACoDtBUkAP8CjRYkAP8ChAMkAPICBBUkAP8CtBUkAP8ChAMkAPICif4kADcDtBUkACoDBBUkACoDif4kADcDBBUkACoDKxQkACoDKxQkAP8CBBUkAP8ChAMkAPICfBMkAP8CKxQkAP8ChAMkAPICif4kADcDKxQkACoDfBMkACoDif4kADcDfBMkACoDoxIkACoDoxIkAP8CfBMkAP8ChAMkAPIC8xEkAP8CoxIkAP8ChAMkAPICif4kADcDoxIkACoD8xEkACoDif4kADcD8xEkACoDGhEkACoDGhEkAP8C8xEkAP8ChAMkAPICahAkAP8CGhEkAP8ChAMkAPICif4kADcDGhEkACoDahAkACoDif4kADcDahAkACoDkQ8kACoDkQ8kAP8CahAkAP8ChAMkAPIC4Q4kAP8CkQ8kAP8ChAMkAPICif4kADcDkQ8kACoD4Q4kACoDif4kADcD4Q4kACoDCA4kACoDCA4kAP8C4Q4kAP8ChAMkAPICWQ0kAP8CCA4kAP8ChAMkAPICif4kADcDCA4kACoDWQ0kACoDgAwkACoD0AskACoD0AskACoDif4kADcDWQ0kACoDgAwkACoDgAwkAP8CWQ0kAP8ChAMkAPIC0AskAP8CgAwkAP8ChAMkAPICif4kADcDgAwkACoD0AskACoDif4kADcD0AskACoD9wokACoD9wokAP8C0AskAP8ChAMkAPICif4kADcD9wokACoD9wokAP8ChAMkAPICif4kADcD9wokAP8CsBwkACoDYB0kACoDYB0kAP8CsBwkACoDYB0kAP8CsBwkAP8CJxskACoD1xskACoD1xskAP8CJxskACoD1xskAP8CJxskAP8CnxkkACoDThokACoDThokAP8CnxkkACoDThokAP8CnxkkAP8CbSckACoDGiskADcDGiskAPICbSckACoDGiskAPICbSckAP8ClCYkAP8C5SUkAP8C5SUkACoDlCYkAP8C5SUkACoDlCYkACoDDCUkAP8CXCQkAP8CXCQkACoDDCUkAP8CXCQkACoDDCUkACoDgyMkAP8C0yIkAP8C0yIkACoDgyMkAP8C0yIkACoDgyMkACoD+iEkAP8CSiEkAP8CSiEkACoD+iEkAP8CSiEkACoD+iEkACoDcSAkAP8Cwh8kAP8Cwh8kACoDcSAkAP8Cwh8kACoDcSAkACoD6R4kAP8COR4kAP8COR4kACoD6R4kAP8COR4kACoD6R4kACoDFhgkACoDxhgkACoDxhgkAP8CFhgkACoDxhgkAP8CFhgkAP8CGhEkAP8CahAkAP8CahAkACoDGhEkAP8CahAkACoDGhEkACoDGiskAPICGiskADcDGivd/zcDGivd/zcDGivd//ICGisAAAADGivd/zcDGisAAAADGiskAPICvf6bAF0Cvf6AAF0Cn/6AAF0Cn/6NAF0Cif6NAF0Cif6bAF0Cvf6bAF0Cn/6AAF0Cn/6NAF0Cn/6NAF0Cif6bAF0Cvf6bAF0C0Crs/24D7Srs/2AD7SoVAGAD0Crs/24D7SoVAGAD0CoVAG4DPCuN/9ECPCtd/10CPCuB/10CPCuN/9ECPCuB/10CPCum/7cCPCuAAF0CPCukAF0CPCt0ANECPCtbALcCPCuAAF0CPCt0ANECPCsAAAADPCuN/9ECPCum/7cCPCsAAN0CPCtbALcCPCt0ANECPCsAAAADPCum/7cCPCsAAN0CPCsAAN0CPCt0ANECPCsAAAAD7Srs/zcDGivd/zcDGiskADcD7Srs/zcDGiskADcD7SoVADcDGiskAPICGisAAAADPCsAAAADPCt0ANEChAN0ANEChAMkAPICGiskAPICPCsAAAADPCt0ANECGiskAPICPCt0ANEChAMkAPICsyoVADcDsyrs/zcDsyrs/2ADsyoVADcDsyrs/2ADsyoVAGAD7Srs/zcD7SoVADcD7SoVAGAD7Srs/zcD7SoVAGAD7Srs/2AD7SoVADcDsyoVADcDsyoVAGADsyoVAGAD0CoVAG4D7SoVAGADsyoVAGAD7SoVAGAD7SoVADcDsyrs/2AD0Crs/24D0CoVAG4Dsyrs/2AD0CoVAG4DsyoVAGADn/6d/5kAn/50//wAn/6B//wAn/6d/5kAn/6B//wAn/6m/6IAn/4AAHwBn/4AAIkBn/5kAGABn/5bAFcBn/4AAHwBn/5kAGABn/4AAHAAn/6d/5kAn/6m/6IAn/4AAHAAn/6m/6IAn/4AAH0An/5bAFcBn/5kAGABn/6NAPwAn/6AAPwAn/5bAFcBn/6NAPwAn/5kAJkAn/4AAHAAn/4AAH0An/5bAKIAn/6AAPwAn/6NAPwAn/5kAJkAn/4AAH0An/5bAKIAn/5bAKIAn/6NAPwAn/5kAJkAPCt0AOoBPCukAF0CPCuAAF0CPCt0AOoBPCuAAF0CPCtbAAMCPCtoAK0BPCt0AOoBPCtbAAMCPCtoAK0BPCtbAAMCPCsAAN0BPCuAAPwAPCukAPwAPCt0AHABPCt0AHABPCtoAK0BPCsAAN0BPCum/wMCPCuB/10CPCtd/10CPCt0AHABPCsAAN0BPCum/wMCPCtbAFcBPCuAAPwAPCt0AHABPCsAAHwBPCtbAFcBPCt0AHABPCum/wMCPCtd/10CPCuN/+oBPCsAAHwBPCt0AHABPCum/wMCPCtd//wAPCuB//wAPCum/1cBPCum/1cBPCsAAHwBPCum/wMCPCum/wMCPCuN/+oBPCuZ/60BPCuN/3ABPCtd//wAPCum/1cBPCum/1cBPCum/wMCPCuZ/60BPCuZ/60BPCuN/3ABPCum/1cBbSckAP8CbSfd//8CbSfd/yoDbSckAP8CbSfd/yoDbSckACoDlCbd/yoDlCbd//8ClCYkAP8ClCbd/yoDlCYkAP8ClCYkACoDlCYkAP8ClCbd//8CbSfd//8ClCYkAP8CbSfd//8CbSckAP8CbSckACoDbSfd/yoDlCbd/yoDbSckACoDlCbd/yoDlCYkACoD5SUkAP8C5SXd//8C5SXd/yoD5SUkAP8C5SXd/yoD5SUkACoDDCXd/yoDDCXd//8CDCUkAP8CDCXd/yoDDCUkAP8CDCUkACoDDCUkAP8CDCXd//8C5SXd//8CDCUkAP8C5SXd//8C5SUkAP8C5SUkACoD5SXd/yoDDCXd/yoD5SUkACoDDCXd/yoDDCUkACoDXCQkAP8CXCTd//8CXCTd/yoDXCQkAP8CXCTd/yoDXCQkACoDgyPd/yoDgyPd//8CgyMkAP8CgyPd/yoDgyMkAP8CgyMkACoDgyMkAP8CgyPd//8CXCTd//8CgyMkAP8CXCTd//8CXCQkAP8CXCQkACoDXCTd/yoDgyPd/yoDXCQkACoDgyPd/yoDgyMkACoD0yIkAP8C0yLd//8C0yLd/yoD0yIkAP8C0yLd/yoD0yIkACoD+iHd/yoD+iHd//8C+iEkAP8C+iHd/yoD+iEkAP8C+iEkACoD+iEkAP8C+iHd//8C0yLd//8C+iEkAP8C0yLd//8C0yIkAP8C0yIkACoD0yLd/yoD+iHd/yoD0yIkACoD+iHd/yoD+iEkACoDSiEkAP8CSiHd//8CSiHd/yoDSiEkAP8CSiHd/yoDSiEkACoDcSDd/yoDcSDd//8CcSAkAP8CcSDd/yoDcSAkAP8CcSAkACoDcSAkAP8CcSDd//8CSiHd//8CcSAkAP8CSiHd//8CSiEkAP8CSiEkACoDSiHd/yoDcSDd/yoDSiEkACoDcSDd/yoDcSAkACoDwh8kAP8Cwh/d//8Cwh/d/yoDwh8kAP8Cwh/d/yoDwh8kACoD6R7d/yoD6R7d//8C6R4kAP8C6R7d/yoD6R4kAP8C6R4kACoD6R4kAP8C6R7d//8Cwh/d//8C6R4kAP8Cwh/d//8Cwh8kAP8Cwh8kACoDwh/d/yoD6R7d/yoDwh8kACoD6R7d/yoD6R4kACoDOR4kAP8COR7d//8COR7d/yoDOR4kAP8COR7d/yoDOR4kACoDYB3d/yoDYB3d//8CYB0kAP8CYB3d/yoDYB0kAP8CYB0kACoDYB0kAP8CYB3d//8COR7d//8CYB0kAP8COR7d//8COR4kAP8COR4kACoDOR7d/yoDYB3d/yoDOR4kACoDYB3d/yoDYB0kACoDsBwkAP8CsBzd//8CsBzd/yoDsBwkAP8CsBzd/yoDsBwkACoD1xvd/yoD1xvd//8C1xskAP8C1xvd/yoD1xskAP8C1xskACoD1xskAP8C1xvd//8CsBzd//8C1xskAP8CsBzd//8CsBwkAP8CsBwkACoDsBzd/yoD1xvd/yoDsBwkACoD1xvd/yoD1xskACoDJxskAP8CJxvd//8CJxvd/yoDJxskAP8CJxvd/yoDJxskACoDThrd/yoDThrd//8CThokAP8CThrd/yoDThokAP8CThokACoDThokAP8CThrd//8CJxvd//8CThokAP8CJxvd//8CJxskAP8CJxskACoDJxvd/yoDThrd/yoDJxskACoDThrd/yoDThokACoDnxkkAP8Cnxnd//8Cnxnd/yoDnxkkAP8Cnxnd/yoDnxkkACoDxhjd/yoDxhjd//8CxhgkAP8Cxhjd/yoDxhgkAP8CxhgkACoDxhgkAP8Cxhjd//8Cnxnd//8CxhgkAP8Cnxnd//8CnxkkAP8CnxkkACoDnxnd/yoDxhjd/yoDnxkkACoDxhjd/yoDxhgkACoDFhgkAP8CFhjd//8CFhjd/yoDFhgkAP8CFhjd/yoDFhgkACoDPRfd/yoDPRfd//8CPRckAP8CPRfd/yoDPRckAP8CPRckACoDPRckAP8CPRfd//8CFhjd//8CPRckAP8CFhjd//8CFhgkAP8CFhgkACoDFhjd/yoDPRfd/yoDFhgkACoDPRfd/yoDPRckACoDjRYkAP8CjRbd//8CjRbd/yoDjRYkAP8CjRbd/yoDjRYkACoDtBXd/yoDtBXd//8CtBUkAP8CtBXd/yoDtBUkAP8CtBUkACoDtBUkAP8CtBXd//8CjRbd//8CtBUkAP8CjRbd//8CjRYkAP8CjRYkACoDjRbd/yoDtBXd/yoDjRYkACoDtBXd/yoDtBUkACoDBBUkAP8CBBXd//8CBBXd/yoDBBUkAP8CBBXd/yoDBBUkACoDKxTd/yoDKxTd//8CKxQkAP8CKxTd/yoDKxQkAP8CKxQkACoDKxQkAP8CKxTd//8CBBXd//8CKxQkAP8CBBXd//8CBBUkAP8CBBUkACoDBBXd/yoDKxTd/yoDBBUkACoDKxTd/yoDKxQkACoDfBMkAP8CfBPd//8CfBPd/yoDfBMkAP8CfBPd/yoDfBMkACoDoxLd/yoDoxLd//8CoxIkAP8CoxLd/yoDoxIkAP8CoxIkACoDoxIkAP8CoxLd//8CfBPd//8CoxIkAP8CfBPd//8CfBMkAP8CfBMkACoDfBPd/yoDoxLd/yoDfBMkACoDoxLd/yoDoxIkACoD8xEkAP8C8xHd//8C8xHd/yoD8xEkAP8C8xHd/yoD8xEkACoDGhHd/yoDGhHd//8CGhEkAP8CGhHd/yoDGhEkAP8CGhEkACoDGhEkAP8CGhHd//8C8xHd//8CGhEkAP8C8xHd//8C8xEkAP8C8xEkACoD8xHd/yoDGhHd/yoD8xEkACoDGhHd/yoDGhEkACoDahAkAP8CahDd//8CahDd/yoDahAkAP8CahDd/yoDahAkACoDkQ/d/yoDkQ/d//8CkQ8kAP8CkQ/d/yoDkQ8kAP8CkQ8kACoDkQ8kAP8CkQ/d//8CahDd//8CkQ8kAP8CahDd//8CahAkAP8CahAkACoDahDd/yoDkQ/d/yoDahAkACoDkQ/d/yoDkQ8kACoD4Q4kAP8C4Q7d//8C4Q7d/yoD4Q4kAP8C4Q7d/yoD4Q4kACoDCA7d/yoDCA7d//8CCA4kAP8CCA7d/yoDCA4kAP8CCA4kACoDCA4kAP8CCA7d//8C4Q7d//8CCA4kAP8C4Q7d//8C4Q4kAP8C4Q4kACoD4Q7d/yoDCA7d/yoD4Q4kACoDCA7d/yoDCA4kACoDWQ0kAP8CWQ3d//8CWQ3d/yoDWQ0kAP8CWQ3d/yoDWQ0kACoDgAzd/yoDgAzd//8CgAwkAP8CgAzd/yoDgAwkAP8CgAwkACoDgAwkAP8CgAzd//8CWQ3d//8CgAwkAP8CWQ3d//8CWQ0kAP8CWQ0kACoDWQ3d/yoDgAzd/yoDWQ0kACoDgAzd/yoDgAwkACoD0AskACoD0AskAP8C0Avd//8C0Avd//8C0Avd/yoD0AskACoD0Avd//8C0AskACoD0AskACoD9wrd/yoD9wrd//8C9wokAP8C9wrd/yoD9wokAP8C9wokACoD0Avd//8C0AskAP8C9wokAP8C0Avd//8C9wokAP8C9wrd//8C0AskACoD0Avd/yoD9wrd/yoD0AskACoD9wrd/yoD9wokACoD9g8O/+YB9g/yAOYBzQ/yANYB9g8O/+YBzQ/yANYBzQ8O/9YBzQ8O/9YBzQ/yANYBvA/yAK0BzQ8O/9YBvA/yAK0BvA8O/60BvA8O/60BvA/yAK0BzQ/yAIQBvA8O/60BzQ/yAIQBzQ8O/4QBzQ8O/4QBzQ/yAIQB9g/yAHMBzQ8O/4QB9g/yAHMB9g8O/3MB9g8O/3MB9g/yAHMBHhDyAIQB9g8O/3MBHhDyAIQBHhAO/4QBHhAO/4QBHhDyAIQBLxDyAK0BHhAO/4QBLxDyAK0BLxAO/60BvA/yAK0BzQ/yANYB9g/yAOYB9g/yAOYBHhDyANYBLxDyAK0BLxDyAK0BHhDyAIQB9g/yAHMB9g/yAHMBzQ/yAIQBvA/yAK0BvA/yAK0B9g/yAOYBLxDyAK0BLxDyAK0B9g/yAHMBvA/yAK0BLxAO/60BLxDyAK0BHhDyANYBLxAO/60BHhDyANYBHhAO/9YBHhAO/9YBHhDyANYB9g/yAOYBHhAO/9YB9g/yAOYB9g8O/+YBHhAO/9YB9g8O/+YBzQ8O/9YBzQ8O/9YBvA8O/60BzQ8O/4QBzQ8O/4QB9g8O/3MBHhAO/4QBHhAO/4QBLxAO/60BHhAO/9YBHhAO/9YBzQ8O/9YBzQ8O/4QBzQ8O/4QBHhAO/4QBHhAO/9YBdAgO/+YBdAjyAOYBTAjyANYBdAgO/+YBTAjyANYBTAgO/9YBTAgO/9YBTAjyANYBOwjyAK0BTAgO/9YBOwjyAK0BOwgO/60BOwgO/60BOwjyAK0BTAjyAIQBOwgO/60BTAjyAIQBTAgO/4QBTAgO/4QBTAjyAIQBdAjyAHMBTAgO/4QBdAjyAHMBdAgO/3MBdAgO/3MBdAjyAHMBnQjyAIQBdAgO/3MBnQjyAIQBnQgO/4QBnQgO/4QBnQjyAIQBrgjyAK0BnQgO/4QBrgjyAK0BrggO/60BOwjyAK0BTAjyANYBdAjyAOYBdAjyAOYBnQjyANYBrgjyAK0BrgjyAK0BnQjyAIQBdAjyAHMBdAjyAHMBTAjyAIQBOwjyAK0BOwjyAK0BdAjyAOYBrgjyAK0BrgjyAK0BdAjyAHMBOwjyAK0BrggO/60BrgjyAK0BnQjyANYBrggO/60BnQjyANYBnQgO/9YBnQgO/9YBnQjyANYBdAjyAOYBnQgO/9YBdAjyAOYBdAgO/+YBnQgO/9YBdAgO/+YBTAgO/9YBTAgO/9YBOwgO/60BTAgO/4QBTAgO/4QBdAgO/3MBnQgO/4QBnQgO/4QBrggO/60BnQgO/9YBnQgO/9YBTAgO/9YBTAgO/4QBTAgO/4QBnQgO/4QBnQgO/9YB","9AGuA/QB9AF3AfQBdwH0AXcBuwPXAbEDdwH0AdcBsQP0Aa4D9AH0AfQBsANxArAD9AH0AXECsANxAvQB9AGwA3cBuwN3AfQB9AGwA3cB9AH0AfQB7gL0Ae4CrgNxAq4D7gL0AXECrgNxAvQBdwH0AfQB9AH0Aa4D1wGxA3cBuwN3AfQB9AGuA9cBsQN3AfQBawK4A3ECuANxArYD9AGzA/QBrgP0Aa4DawK4A3ECtgP0AbMDZQK4A2sCuAP0AbMD9AGzA/QBrgP0Aa4D9AGuA/QBrgP0AbUD9AG1A/QBvAP0AbsD9AGuA/QBtQP0AbUDZQK4A/QBswP0Aa4D9AG6A/QBugNZArgDWQK4A2UCuAP0Aa4D9AG1A/QBuwP6AbYD9AG1A/QBuQP0AboD9AGuA/QBtQP6AbYD9AG1A/QBugNZArgD9AGuA/oBtgP0AbUD9AGuA/QBtQNZArgDGQErAhkBAwIWAegDFgHoAxYB6AMZAcwDGQHMAxkBAQIZASwCGQHMAxkBLAIZATYCGQE1AhkBKwIWAegDGQE8AhkBNQIWAegDGQHMAxkBNgIZAT0CGQHMAxkBPQIZAUcCGQFFAhkBPAIWAegDGQFNAhkBRQIWAegDGQHMAxkBRwIZAU8CGQHMAxkBTwIZAVkCGQFWAhkBTQIWAegDGQFeAhkBVgIWAegDGQHMAxkBWQIZAWECGQHMAxkBYQIZAWoCGQFnAhkBXgIWAegDGQFvAhkBZwIWAegDGQHMAxkBagIZAXICGQHMAxkBcgIZAXwCGQF4AhkBbwIWAegDGQGAAhkBeAIWAegDGQHMAxkBfAIZAYQCGQHMAxkBhAIZAY0CGQGJAhkBgAIWAegDGAGRAhkBiQIWAegDGQHMAxkBjQIZAZUCGQHMAxkBlQIZAZ8CGAGaAhgBkQIWAegDGAGiAhgBmgIWAegDGQHMAxkBnwIZAacCGQHMAxkBpwIZAbECGAGrAhgBogIWAegDGAGyAhgBqwIWAegDGQHMAxkBsQIZAbgCGQHMAxkBuAIZAcICGAG8AhgBsgIWAegDGAHDAhgBvAIWAegDGQHMAxkBwgIZAcoCGQHMAxkBygIZAdQCGAHNAhgBwwIWAegDGAHUAhgBzQIWAegDGQHMAxkB1AIZAdwCGQHMAxkB3AIZAeUCGAHeAhgB1AIWAegDGAHlAhgB3gIWAegDGQHMAxkB5QIZAe0CGQHMAxkB7QIZAfcCGAHuAhgB5QIWAegDGAH2AhgB7gIWAegDGQHMAxkB9wIZAf8CGQHMAxkB/wIZAQgDGAH/AhgB9gIWAegDGAEHAxgB/wIWAegDGQHMAxkBCAMZARADGQHMAxkBEAMZARoDGAEQAxgBBwMWAegDGAEYAxgBEAMWAegDGQHMAxkBGgMZASIDGQHMAxkBIgMZASwDGAEhAxgBGAMWAegDGAEpAxgBIQMWAegDGQHMAxkBLAMZATMDGQHMAxkBMwMZAT0DGAEyAxgBKQMWAegDGAE6AxgBMgMWAegDGQHMAxkBPQMZAUUDGQHMAxkBRQMZAU8DGAFDAxgBOgMWAegDGAFLAxgBQwMWAegDGQHMAxkBTwMZAVcDGQHMAxkBVwMZAWADFwFUAxgBSwMWAegDFwFbAxcBVAMWAegDGQHMAxkBYAMZAWgDGQHMAxkBaAMZAXIDFwFlAxcBWwMWAegDGQHMAxkBcgMXAWUDFgHoAxkBzAMXAWUDGQE9AhkBNgIZATUCGQE9AhkBNQIZATwCGQFPAhkBRwIZAUUCGQFPAhkBRQIZAU0CGQFgAxcBVAMXAVsDGQFgAxcBWwMZAWgDGQEBAhkBAwIZASsCGQEBAhkBKwIZASwCGQEQAxkBCAMYAf8CGQEQAxgB/wIYAQcDGQEaAxgBEAMYARgDGQEaAxgBGAMZASIDGQEsAxgBIQMYASkDGQEsAxgBKQMZATMDGQE9AxgBMgMYAToDGQE9AxgBOgMZAUUDGQHKAhkBwgIYAbwCGQHKAhgBvAIYAcMCGQHcAhkB1AIYAc0CGQHcAhgBzQIYAdQCGAHeAhgB5QIZAe0CGAHeAhkB7QIZAeUCGAHuAhgB9gIZAf8CGAHuAhkB/wIZAfcCGAFDAxgBSwMZAVcDGAFDAxkBVwMZAU8DGQFWAhkBXgIZAWECGQFWAhkBYQIZAVkCGQFnAhkBbwIZAXICGQFnAhkBcgIZAWoCGQF4AhkBgAIZAYQCGQF4AhkBhAIZAXwCGQGJAhgBkQIZAZUCGQGJAhkBlQIZAY0CGAGaAhgBogIZAacCGAGaAhkBpwIZAZ8CGAGrAhgBsgIZAbgCGAGrAhkBuAIZAbEC9AGuA/QBswNxArYD9AGuA3ECtgNxAq4DqwO6AHQDWwB0A1sAqwO6AHQDWwCrA7oA9AHhA/QB5gP0AeYD9AHhA/QB5gP0AeED9AGuA/QB9AFxAvQBcQL0AXECrgMRAq4DcQL0ARECrgP0Aa4D9AG1A/QBtQP0Ab4D9AG1A/QBvgP0Ab4D9AGuA3ECrgNxArYD9AGuA3ECtgP0AbMDcQKuA+4CrgPuArcDcQKuA+4CtwNxArYD+gAKAPoACgD6AAoA+gAKAPoACgDwAiYA8AImAPACJgD6AAoA+gAKAPoACgDwAiYAdwHoA3cB6AP6AAoA+gAKAHcB6AN3AegD+gAKAPoACgD6AAoA+gAKAHcB6AP6AAoAUABQAPoAUAB3AegDUABQAFAAUAB3AegD+gAKAPoACgD6AAoA+gAKAPoACgD6AAoA9AHoA1AAUAB3AegD+gAKAPoACgD6AAoA9AHoA3cB6AP6AAoA+gAKAPoACgD6AAoA+gAKAPoACgD0AegDGQEFAhkBAwIZAQMCGQEDAhkBBAIZAQUCGQEDAhkBBQIZAQUC9AHhA/QB5gP0AeQD9AHkA/QB0AP0AdMD9AHhA/QB5AP0AdMDdwHoA/QB6AP0AeID9AHiA/QB4QP0AdMD9AHiA/QB0wP0AcUDdwG/A3cB6AP0AeID9AG8A/QBtQN3Ab8D9AG8A3cBvwP0AeID9AG8A/QB4gP0AcUD9AG/A/QBvAP0AcUD9AHCA/QBvwP0AbUD9AG/A/QBxQP0AcID9AG1A/QBtQP0Ab4D9AG+A/QBvwP0AcID9AHCA/QBtQP0Ab4DXgJXAF4CVwAoArcAXgJXACgCtwAoArcAcQL0AfQB9AH0AbADcQL0AfQBsANxArAD4wIRAOMCEQDkAhAA4wIRAOQCEADkAhAAcQL0AfQB9AH0Aa4DEQKuA3ECrgNxAvQB9AGuAxECrgNxAvQBcQKwA3ECsAP0AbAD9AGwA3ECsAP0AbAD9AGwA3cBuwP0Aa4D9AGuA/QBrgP0AbADcQKwA/QBsAP0AbAD9AGwA/QBrgP0AbADcQKwA/QBsAP0AbADdwHMA3cB6AP0AegD9AGwA/QB9AF3AfQBdwHMA/QB6AP0AbADdwHMA/QBsAN3AfQBcQKuA3ECtgPuArcDcQKuA+4CtwPuAq4D7gL0AXEC9AFxAq4D7gL0AXECrgPuAq4D9AHkA/QB5gP0AeYD9AHkA/QB5gP0AeQD9AG5A/QBuQP0AboD9AG5A/QBugP0AboD9AG5A/QBugP0AboD9AG5A/QBugP0AbkD9AG1A2sCuANxArgD9AG1A3ECuAP0AbUD9AG+A/QBvwP0Ab8D9AG+A/QBvwP0Ab4D9AG1A/QBvgP0Ab4D9AG1A/QBvgP0AbUD9AG8A/QBtQP0AbUD9AG8A/QBtQP0AbwD9AHiA/QB4QP0AeED9AHiA/QB4QP0AeIDcQL0AXECsAP0AbADcQL0AfQBsAP0AfQB9AG8A/QBtQP0AbUD9AG8A/QBtQP0AboD9AG7A/QBvQP0AbwD9AG1A/QBtQP0AbsD9AG5A/QBtQP0AbsD9AG8A/QBugP0AboD9AG6A/QBuQP0AbsD9AG6A/QBuwP0AbwDKAK3ACgCtwBeAlcAKAK3AF4CVwBeAlcA9AG1A/QBtQNxArgD9AG1A3ECuANrArgD9AG/A/QBvwP0Ab8D9AG/A/QBvwP0Ab8DqwO6AKsDugB0A1sAqwO6AHQDWwB0A1sA9AG8A/QBvAP0AbUD9AG8A/QBtQP0AbUD9AG9A/QBuwP0AbUD9AG1A/QBtQP0AbkD9AG9A/QBtQP0AbkD9AG1A/QBvAP0Ab0D9AG6A/QBtQP0AbUD9AG9A/QBuQP0AboD9AG6A/QBtQP0Ab0D9AG6A/QBugP0Ab0D4wIRAOMCEQDQAhoA4wIRANACGgDQAhoAcQKuA/QBrgP0Aa4DcQKuA/QBrgNxAq4DcQKuA+4CrgNxAq4D9AGuA/QBrgNxAq4DcQKuA/QBrgNxAq4DcQKuA3ECrgNxAq4D7gKuA3ECrgNxAq4DcQKuA+4CrgNxAq4D9AHkA/QB0AP0AdAD9AHkA/QB0AP0AeQDqwO6AHQDWwB0A1sAqwO6AHQDWwCrA7oA9AG/A/QBvAP0AbwD9AG/A/QBvAP0Ab8DcQLMA3EC6ANxAugDcQLoA3ECsANxArADcQKwA3ECzANxAswDcQLMA3EC6ANxArAD+gAKAPoACgB3AegD+gAKAHcB6AN3AdQD9AG/A/QBvwP0Ab8D9AG/A/QBvwP0Ab8D9AG/A/QBvwP0Ab8D9AG/A/QBvwP0Ab8DcgJJAHICSQDwAiYAcgJJAPACJgDwAiYAcQK2A/QBswNxArYDcQK2A/QBswNxArYD7gK3A3ECtgNxArYDcQK2A3ECtgPuArcDcQK2A3ECtgPuArcDmANQAO4CCgDwAiYAmANQAPACJgB0A1sA8AImAO4CCgCYA1AAdANbAPACJgCYA1AA3gP6AJgDUAB0A1sAqwO6AHQDWwCYA1AA3gP6AHQDWwCrA7oAqwO6AJgDUADeA/oA5AIQAOQCEADjAhEA4wIRAOMCEQDkAhAA5AIQAOMCEQDkAhAA+gBQAPoAUACkAVAA5AIQAOQCEADkAhAA+gBQAKQBUADkAhAA5AIQAOQCEAD6AFAAXgJXANACGgDQAhoAXgJXANACGgBeAlcA5AIQAOQCEADjAhEA4wIRAOQCEADjAhEAKAK3AF4CVwBeAlcAKAK3AF4CVwAoArcA4wIRAOMCEQDQAhoA0AIaAOMCEQDQAhoAXgJXACgCtwAoArcAXgJXANACGgDQAhoAXgJXACgCtwBeAlcAXgJXANACGgBeAlcA9AG8A/QBvAP0AbUD9AG8A/QBtQP0AbUD9AG9A/QBuwP0AbwD9AG+A/QBtQP0AbUD9AG+A/QBtQP0AbwD9AG9A/QBvAP0Ab8D9AG+A/QBvAP0Ab0D9AG9A/QBvwP0Ab4DYAJPAGACTwBgAk8AYAJPAHICSQByAkkAYAJPAHICSQBgAk8AXgJXAF4CVwAoArcAXgJXACgCtwAoArcA8AImAPACJgByAkkA8AImAHICSQByAkkAdwG/A3cBvwP0AbUDdwG/A/QBtQP0AbUD9AG7A/QBvQP0Ab0D9AG7A/QBvQP0AbsD9AG6A/QBtQP0AbUD9AG6A/QBtQP0AboD9AG/A/QBvwP0AbwD9AG/A/QBvAP0AbwD+gG2AwgCtgMIArYD+gG2AwgCtgP6AbYD9AG6A/QBugP0AboD9AG6A/QBugP0AboD9AG1A/QBuQP0AbkD9AG1A/QBuQP0AbUDEQKuA/QBrgPXAbED9AG1A/QBuwP0AbsD9AG1A/QBuwP0AbUDWQK4A2UCuANlArgDWQK4A2UCuANZArgD9AG8A/QBtQP0AbUD9AG8A/QBtQP0AbwD9AG9A/QBvAP0AbwD9AG9A/QBvAP0Ab0D0AIaANACGgBeAlcA0AIaAF4CVwBeAlcA9AG6A/QBugP0AbUD9AG6A/QBtQP0AbUD9AG7A/QBuwP0Ab0D9AG7A/QBvQP0Ab0D+gG2A/oBtgMIArYD+gG2AwgCtgMIArYD9AG6A/QBugP0AboD9AG6A/QBugP0AboD9AG1A/QBtQP0AbkD9AG1A/QBuQP0AbkD9AG/A/QBvwP0Ab8D9AG/A/QBvwP0Ab8D9AH0AXEC9AFxArAD9AH0AXECsAP0AbAD9AG+A/QBvgP0Ab8D9AG+A/QBvwP0Ab8DWQK4A1kCuANlArgDWQK4A2UCuANlArgD9AG9A/QBvQP0AbwD9AG9A/QBvAP0AbwDcgJJAGACTwBgAk8AcgJJAGACTwByAkkA5AIQAOQCEADjAhEA5AIQAOMCEQDjAhEA9AG1A/QBtQP0AbsD9AG1A/QBuwP0AbsD4wIRAOMCEQDQAhoA4wIRANACGgDQAhoAdwHMA3cB9AH0AfQB9AGwA/QB6AN3AegDdwHMA/QB9AH0AbADdwHMA/QBsAN3AegD9AGwA/QB9AF3AfQB9AGwA3cB9AF3AbsD0AIaAF4CVwBeAlcA0AIaAF4CVwDQAhoAXgJXACgCtwAoArcAXgJXACgCtwBeAlcAdANbAHQDWwDwAiYAdANbAPACJgDwAiYA8AImAHICSQByAkkA8AImAHICSQDwAiYAdANbAPACJgDwAiYAdANbAPACJgB0A1sAlgHOA7YBtQP0Aa4D9AG1A3cBvwN3AegDlgHOA/QBrgP0AbUDdwHoA3cB6AOWAc4DlgHOA/QBtQN3AegD9AGwA/QB6ANxAugD9AGwA3EC6ANxArADAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAdwHUA3cB6AN3AegDdwHoA3cBvwN3Ab8DdwG/A/QBrgO2AbUDtgG1A3cB1AN3AdQDdwHUA3cB6AN3Ab8DdwHUA3cBvwO2AbUDcQLMA3ECsANxArADcQLoA/oAUAD6AFAAcQLMA3ECsANxAugDcQLoA/oAUABxAswDXgJXAF4CVwDQAhoA0AIaANACGgBeAlcA0AIaANACGgBeAlcA0AIaANACGgBeAlcA0AIaAF4CVwBeAlcA9AG8A/QBtQP0AbUD9AG8A/QBtQP0AbUD9AG8A/QBtQP0AbsD9AG8A/QBtQP0Ab4D9AG8A/QBuwP0Ab0D9AG9A/QBvAP0Ab4D9AG/A/QBvAP0Ab0D9AG+A/QBvwP0Ab0D8AImAPACJgB0A1sA8AImAHQDWwB0A1sAdANbAHQDWwDwAiYA8AImAPACJgDwAiYA8AImAPACJgB0A1sAcgJJAHICSQBgAk8AcgJJAGACTwBgAk8AqwO6AKsDugB0A1sAqwO6AHQDWwB0A1sA9AGuAxECrgPXAbED4wIRANACGgDQAhoA4wIRANACGgDjAhEA+gAKAPQB4gP0AeID+gAKAPQB4gP6AAoA9AG+A/QBtQP0AbUD9AG1A/QBvwP0AcID9AG1A/QBwgP0AcUD9AG+A/QBtQP0AcUD9AHTA/QB0AP0AeQD9AG+A/QBxQP0AdMD9AG/A/QBvgP0AdMD9AHkA/QB5gP0AeED9AHiA/QB6AN3AegD9AHTA/QB5AP0AeED9AHiA3cB6AN3Ab8D9AHTA/QB4QP0AeID9AG8A/QBvwP0AdMDdwG/A/QBtQP0AbwD9AHTA/QB4gN3Ab8D9AHTA3cBvwP0AbwDcQKwA/QBsAP0AcwDcQKwA/QBzANxAswDdwG7A/QBsAP0AcwDdwG7A/QBzAN3AdQDcQKwA3EC6AP0AegDcQKwA/QB6AP0AbADdwHUA/QBzAP6AFAA+gBQAGACTwByAkkAcgJJAPACJgD6AAoA+gAKAHcB1AN3AdQDdwHUA/oAUAByAkkAcgJJAPoACgB3AdQDAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAcQK4A/QBtQP0Ab8D9AG/A/QBvwP0AbUDcQK4A3ECtgNxArYD9AG/A/QBtQNxArgDcQK4A3ECtgNxArgDcQK4A/QBvwNxArgDcQLoA/QB6AN3AegDFgHoAxYB6AMWAegDpAFQAPoAUABxAugDpAFQAKQBUABxAugDdwHoAxYB6AMWAegDFgHoA3cB6AP0AegDdwHoAxYB6AMWAegD9AHoA6QBUABxAugD9AHoA3EC6AN3AegD9AHoA3EC6ANxAugD9AHoA/QB6AN3AegD9AHoA3EC6AP0AegDdwHoA/QB6AN3AegD+gDoA3cB6AN3AegD9AHoA/QB6AN3AegD+gDoA3cB6AMWAegDFgHoA/QB6AN3AegDFgHoA3cB6AP6AOgDcQLoA3ECzAP0AegDcQLoA/QB6AP0AegDAAAAAPoAUADkAhAA4wIRANACGgD0AegDAAAAAOQCEADjAhEA9AHoA3ECzANxAswDcQLMAwAAAADjAhEA4wIRAPQB6ANxAswD9AG1A/QBtQP0AbUD9AG1A/QBtQN3Ab8DdwHMA3cB6AMWAegDdwHMAxYB6AMZAcwDGQEBAhkBzAN3AcwDdwH0AfoA9AH6AAECGQEBAncBzAN3AfQBGQEBAncB9AH6AAECGQHMAxYB6AN3AegDGQHMA3cB6AN3AcwDtgG1A/QBrgP0Aa4D9AGuA3cBuwP0AbAD9AGwA3ECsAP0AbAD9AGwA3ECsAP0AbADtgG1A/QBrgP0AbAD9AGwA/QBsAP0AbADtgG1A/QBsAP0AbADGQEFAhkBAwIZAQMCGQEDAhYB6AMWAegDFgHoAxkBAwIZAQMCFgHoAxkBAwIZAQUCGQEFAhkBAwIWAegDGQEFAhYB6AMZAQUC9AGuA/QBrgP0AbMD9AGzA3ECtgNxArgD9AGzA3ECuANrArgD9AGuA/QBrgP0AbMD9AG1A/QBrgP0Aa4D9AG1A/QBtQP0Aa4D9AGuA/QBswNrArgD9AGuA2sCuANlArgD+gG2A/QBtQP0Aa4D9AG6A/QBuQMIArYDCAK2A/oBtgP0Aa4D9AGuA2UCuAP0AbUD9AG1A/QBugP0AboD9AG6AwgCtgP0Aa4D9AGuA/QBtQP0AboDGAE5AxgBMgMZAT0DGAE5AxkBPQMZAUUDGAFKAxgBQwMZAU8DGAFKAxkBTwMZAVYDFwFbAxcBUwMZAWADFwFbAxkBYAMZAWgDGAH1AhgB7gIZAfcCGAH1AhkB9wIZAf8CGAEGAxgB/wIZAQgDGAEGAxkBCAMZARADGAEXAxgBEAMZARoDGAEXAxkBGgMZASIDGQHlAhkB7QIYAeQCGQHlAhgB5AIYAd0CGQE1AhkBLAIZAQECGQHMAxYB6AMWAegDFgHoAxkBAQIZASoCFgHoAxkBKgIZATMCGQE1AhkBAQIZAcwDGQE9AhkBNQIZAcwDFgHoAxkBMwIZATsCFgHoAxkBOwIZAUQCGQFHAhkBPQIZAcwDGQFPAhkBRwIZAcwDFgHoAxkBRAIZAUwCFgHoAxkBTAIZAVUCGQFYAhkBTwIZAcwDGQFgAhkBWAIZAcwDFgHoAxkBVQIZAV0CFgHoAxkBXQIZAWYCGQFqAhkBYAIZAcwDGQFyAhkBagIZAcwDFgHoAxkBZgIZAW4CFgHoAxkBbgIZAXcCGQF8AhkBcgIZAcwDGQGDAhkBfAIZAcwDFgHoAxkBdwIZAX8CFgHoAxkBfwIZAYgCGQGNAhkBgwIZAcwDGQGVAhkBjQIZAcwDFgHoAxkBiAIZAZACFgHoAxkBkAIYAZkCGQGfAhkBlQIZAcwDGQGnAhkBnwIZAcwDFgHoAxgBmQIYAaECFgHoAxgBoQIYAaoCGQGwAhkBpwIZAcwDGQG4AhkBsAIZAcwDFgHoAxgBqgIYAbICFgHoAxgBsgIYAbsCGQHCAhkBuAIZAcwDGQHKAhkBwgIZAcwDFgHoAxgBuwIYAcMCFgHoAxgBwwIYAcwCGQHTAhkBygIZAcwDGQHbAhkB0wIZAcwDFgHoAxgBzAIYAdMCFgHoAxgB0wIYAd0CGQHlAhkB2wIZAcwDGQHtAhkB5QIZAcwDFgHoAxgB3QIYAeQCFgHoAxgB5AIYAe4CGQH3AhkB7QIZAcwDGQH/AhkB9wIZAcwDFgHoAxgB7gIYAfUCFgHoAxgB9QIYAf8CGQEIAxkB/wIZAcwDGQEQAxkBCAMZAcwDFgHoAxgB/wIYAQYDFgHoAxgBBgMYARADGQEaAxkBEAMZAcwDGQEiAxkBGgMZAcwDFgHoAxgBEAMYARcDFgHoAxgBFwMYASEDGQErAxkBIgMZAcwDGQEzAxkBKwMZAcwDFgHoAxgBIQMYASgDFgHoAxgBKAMYATIDGQE9AxkBMwMZAcwDGQFFAxkBPQMZAcwDFgHoAxgBMgMYATkDFgHoAxgBOQMYAUMDGQFPAxkBRQMZAcwDGQFWAxkBTwMZAcwDFgHoAxgBQwMYAUoDFwFTAxcBWwMXAVsDFgHoAxgBSgMXAVMDGQFgAxkBVgMZAcwDGQFoAxkBYAMZAcwDFgHoAxcBUwMXAVsDFgHoAxcBWwMXAWQDGQFyAxkBaAMZAcwDFgHoAxcBZAMZAXIDGQHMAxYB6AMZAXIDGAGhAhgBmQIZAZ8CGAGhAhkBnwIZAacCGAGyAhgBqgIZAbACGAGyAhkBsAIZAbgCGAHDAhgBuwIZAcICGAHDAhkBwgIZAcoCGQEqAhkBAQIZAQECGQEqAhkBAQIZASwCGQE1AhkBPQIZATsCGQE1AhkBOwIZATMCGQFHAhkBTwIZAUwCGQFHAhkBTAIZAUQCGQFYAhkBYAIZAV0CGQFYAhkBXQIZAVUCGQFqAhkBcgIZAW4CGQFqAhkBbgIZAWYCGQF8AhkBgwIZAX8CGQF8AhkBfwIZAXcCGQGNAhkBlQIZAZACGQGNAhkBkAIZAYgCGAHTAhgBzAIZAdMCGAHTAhkB0wIZAdsCGQErAxkBMwMYASgDGQErAxgBKAMYASEDGQEBAhkBAQIZAQECGQEBAhkBAQL6AAECGQEBAvoAAQIZAQEC9AHoA9ACGgDQAhoA9AHoA/QB6AP0AegD9AHoA9ACGgD0AegD9AHoA/QB6AP0AegDGQEEAhkBAwIZAQMCGQEEAhkBAwIZAQQCRAJQAO4CCgDQAhoARAJQANACGgBeAlcA0AIaAO4CCgBEAlAAXgJXANACGgBEAlAA/gH6AEQCUABeAlcAKAK3AF4CVwBEAlAA/gH6AF4CVwAoArcAKAK3AEQCUAD+AfoAGQEDAhkBAQIZAQECGQEDAhkBAQIZAQMCGQEBAvoAAQL6APQBdwH0AXcBzAMZAcwDGQEBAvoA9AF3AfQBGQEBAncB9AEZAcwDGQEFAhkBBQIZAQUCGQEFAhkBBQIZAQUCGQEDAhkBAwIZAQMCGQEDAhkBAwIZAQMCGQEDAhkBBQIZAQUCGQEFAhkBBAIZAQMCGQEFAhkBAwIZAQMCGQEFAhkBBAIZAQQCGQEFAhkBBAIZAQUCdANbAPACJgDwAiYAdANbAPACJgB0A1sAYAJPAGACTwByAkkAcgJJAGACTwByAkkAqwO6AHQDWwB0A1sAqwO6AHQDWwCrA7oAcgJJAHICSQDwAiYA8AImAHICSQDwAiYAdANbAKsDugCrA7oAdANbAPACJgDwAiYAdANbAKsDugB0A1sAdANbAPACJgB0A1sA7gIKAO4CCgDQAhoA7gIKANACGgDjAhEA7gJQAO4CCgDjAhEA7gJQAOMCEQDkAhAA8AImAO4CCgBEAlAARAJQAO4CUADkAhAA4wIRANACGgDuAgoARAJQAOQCEADjAhEAcgJJAPACJgBEAlAAYAJPAHICSQBEAlAA4wIRAO4CCgDuAgoAYAJPAEQCUADjAhEA7gIKAPACJgByAkkAcgJJAGACTwDjAhEA4wIRAO4CCgDuAlAARAJQAO4CCgByAkkAcgJJAOMCEQDuAlAA7gJQAEQCUAByAkkAdwFcAHcBngB3AZ4AdwFcAHcBngB3AVwAdwFQAncBUAJ3AZICdwFQAncBkgJ3AZICfQCSAn0AUAJ9AFACfQCSAn0AUAJ9AJICcQKSAnECUAJxAlACcQKSAnECUAJxApICdwFcAHcBngB3AZ4AdwFcAHcBngB3AVwAdwFQAncBUAJ3AZICdwFQAncBkgJ3AZICfQCSAn0AUAJ9AFACfQCSAn0AUAJ9AJICcQKSAnECUAJxAlACcQKSAnECUAJxApICdwFcAHcBngB3AZ4AdwFcAHcBngB3AVwAdwFQAncBUAJ3AZICdwFQAncBkgJ3AZICfQCSAn0AUAJ9AFACfQCSAn0AUAJ9AJICcQKSAnECUAJxAlACcQKSAnECUAJxApICdwFcAHcBngB3AZ4AdwFcAHcBngB3AVwAdwFQAncBUAJ3AZICdwFQAncBkgJ3AZICfQCSAn0AUAJ9AFACfQCSAn0AUAJ9AJICcQKSAnECUAJxAlACcQKSAnECUAJxApICdwFcAHcBngB3AZ4AdwFcAHcBngB3AVwAdwFQAncBUAJ3AZICdwFQAncBkgJ3AZICfQCSAn0AUAJ9AFACfQCSAn0AUAJ9AJICcQKSAnECUAJxAlACcQKSAnECUAJxApICdwFcAHcBngB3AZ4AdwFcAHcBngB3AVwAdwFQAncBUAJ3AZICdwFQAncBkgJ3AZICfQCSAn0AUAJ9AFACfQCSAn0AUAJ9AJICcQKSAnECUAJxAlACcQKSAnECUAJxApICdwFcAHcBngB3AZ4AdwFcAHcBngB3AVwAdwFQAncBUAJ3AZICdwFQAncBkgJ3AZICfQCSAn0AUAJ9AFACfQCSAn0AUAJ9AJICcQKSAnECUAJxAlACcQKSAnECUAJxApICdwFcAHcBngB3AZ4AdwFcAHcBngB3AVwAdwFQAncBUAJ3AZICdwFQAncBkgJ3AZICfQCSAn0AUAJ9AFACfQCSAn0AUAJ9AJICcQKSAnECUAJxAlACcQKSAnECUAJxApICdwFcAHcBngB3AZ4AdwFcAHcBngB3AVwAdwFQAncBUAJ3AZICdwFQAncBkgJ3AZICfQCSAn0AUAJ9AFACfQCSAn0AUAJ9AJICcQKSAnECUAJxAlACcQKSAnECUAJxApICdwFcAHcBngB3AZ4AdwFcAHcBngB3AVwAdwFQAncBUAJ3AZICdwFQAncBkgJ3AZICfQCSAn0AUAJ9AFACfQCSAn0AUAJ9AJICcQKSAnECUAJxAlACcQKSAnECUAJxApICdwFcAHcBngB3AZ4AdwFcAHcBngB3AVwAdwFQAncBUAJ3AZICdwFQAncBkgJ3AZICfQCSAn0AUAJ9AFACfQCSAn0AUAJ9AJICcQKSAnECUAJxAlACcQKSAnECUAJxApICdwFcAHcBngB3AZ4AdwFcAHcBngB3AVwAdwFQAncBUAJ3AZICdwFQAncBkgJ3AZICfQCSAn0AUAJ9AFACfQCSAn0AUAJ9AJICcQKSAnECUAJxAlACcQKSAnECUAJxApICdwFcAHcBngB3AZ4AdwFcAHcBngB3AVwAdwFQAncBUAJ3AZICdwFQAncBkgJ3AZICfQCSAn0AUAJ9AFACfQCSAn0AUAJ9AJICcQKSAnECUAJxAlACcQKSAnECUAJxApICdwFcAHcBngB3AZ4AdwFcAHcBngB3AVwAdwFQAncBUAJ3AZICdwFQAncBkgJ3AZICfQCSAn0AUAJ9AFACfQCSAn0AUAJ9AJICcQKSAnECUAJxAlACcQKSAnECUAJxApICdwFcAHcBngB3AZ4AdwFcAHcBngB3AVwAdwFQAncBUAJ3AZICdwFQAncBkgJ3AZICfQCSAn0AUAJ9AFACfQCSAn0AUAJ9AJICcQKSAnECUAJxAlACcQKSAnECUAJxApICdwFcAHcBngB3AZ4AdwFcAHcBngB3AVwAdwFQAncBUAJ3AZICdwFQAncBkgJ3AZICfQCSAn0AUAJ9AFACfQCSAn0AUAJ9AJICcQKSAnECUAJxAlACcQKSAnECUAJxApICdwFcAHcBngB3AZ4AdwFcAHcBngB3AVwAdwFQAncBUAJ3AZICdwFQAncBkgJ3AZICfQCSAn0AUAJ9AFACfQCSAn0AUAJ9AJICcQKSAnECUAJxAlACcQKSAnECUAJxApICdwFcAHcBngB3AZ4AdwFcAHcBngB3AVwAdwFQAncBUAJ3AZICdwFQAncBkgJ3AZICfQCSAn0AUAJ9AFACfQCSAn0AUAJ9AJICcQKSAnECUAJxAlACcQKSAnECUAJxApICdwFcAHcBXAB3AZ4AdwGeAHcBngB3AVwAdwGeAHcBXAB3AVwAdwFQAncBUAJ3AZICdwFQAncBkgJ3AZICfQBQAn0AkgJ9AJICfQBQAn0AkgJ9AFACcQKSAnECUAJxAlACcQKSAnECUAJxApIC6AP0AegD6ANrA+gD6AP0AWsD6ANrA/QBawP0AWsD6APuAugDawP0Ae4C6APuAvQB7gL0Ae4C6ANxAugD7gL0AXEC6ANxAvQBcQL0AXEC6AP0AegDcQL0AfQB6AP0AfQB9AH0AfQB6AN3AegD9AH0AXcB6AN3AfQBdwH0AXcB6AP6AOgDdwH0AfoA6AP6APQB6gH6AKQBpAH6AOoB+gDqAVAApAEKAPoACgD6AFAAUAD6AAoA+gAKAKQBUADqAfoA6gH6APoA6gEKAPoACgD6APoACgDqAfoA+gD0AfoA6AN9AOgD+gD0AX0A6AN9APQBfQD0AX0A6AMAAOgDfQD0AQAA6AMAAPQBRAKkAe4C6gGYA6QBmAOkAd4D+gCYA1AAmANQAO4CCgBEAlAARAJQAP4B+gBEAqQBRAKkAZgDpAGYA1AAmANQAEQCUABEAqQB6AP0AegD6ANrA+gD6AP0AWsD6ANrA/QBawP0AWsD6APuAugDawP0Ae4C6APuAvQB7gL0Ae4C6ANxAugD7gL0AXEC6ANxAvQBcQL0AXEC6AP0AegDcQL0AfQB6AP0AfQB9AH0AfQB6AN3AegD9AH0AXcB6AN3AfQBdwH0AXcB6AP6AOgDdwH0AfoA6AP6APQB6gH6AKQBpAH6AOoB+gDqAVAApAEKAPoACgD6AFAAUAD6AAoA+gAKAKQBUADqAfoA6gH6APoA6gEKAPoACgD6APoACgDqAfoA+gD0AfoA6AN9AOgD+gD0AX0A6AN9APQBfQD0AX0A6AMAAOgDfQD0AQAA6AMAAPQBRAKkAe4C6gGYA6QBmAOkAd4D+gCYA1AAmANQAO4CCgBEAlAARAJQAP4B+gBEAqQBRAKkAZgDpAGYA1AAmANQAEQCUABEAqQB"],["forend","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hhDdAFUArQXdAAgAHAfdAN4AHAfdAN4AxQjdADwB1wzdAE8B1wzdAE8Bow7dABcBhhDdAFUAHAfdAN4A1wzdAE8BhhDdAFUAVwUAAEj/lREAAJb/lRFi/8H/VwUAAEj/lRFi/8H/WQVi/27/rQUk/wgAhhAk/1UAow4k/xcBow4k/xcB1wwk/08BxQgk/zwBxQgk/zwBHAck/94ArQUk/wgAow4k/xcBxQgk/zwBrQUk/wgAVwUAADr/WQWmAG7/WQWeAG7/VwUAADr/WQWeAG7/VwUAAEj/ow4Z/xcB1wwZ/08B1wwk/08Bow4Z/xcB1wwk/08Bow4k/xcBWQWmAG7/rQXnAAgArQXdAAgAWQWmAG7/rQXdAAgAWQWeAG7/hhAZ/1UAow4Z/xcBow4k/xcBhhAZ/1UAow4k/xcBhhAk/1UAhhDnAFUAlRGmAMH/lRGeAMH/hhDnAFUAlRGeAMH/hhDdAFUAWQVb/27/VwUAADr/VwUAAEj/WQVb/27/VwUAAEj/WQVi/27/rQXnAAgAHAfnAN4AHAfdAN4ArQXnAAgAHAfdAN4ArQXdAAgArQUZ/wgAWQVb/27/WQVi/27/rQUZ/wgAWQVi/27/rQUk/wgAHAfnAN4AxQjnADwBxQjdADwBHAfnAN4AxQjdADwBHAfdAN4AlRFb/8H/hhAZ/1UAhhAk/1UAlRFb/8H/hhAk/1UAlRFi/8H/xQjnADwB1wznAE8B1wzdAE8BxQjnADwB1wzdAE8BxQjdADwBHAcZ/94ArQUZ/wgArQUk/wgAHAcZ/94ArQUk/wgAHAck/94A","fQBxAn0AhwJ9AIcCfQBxAn0AhwJ9AHECcQLoA2AC6ANiAu4CcQLoA2IC7gJxAu4CcwFbAnMBhwJ3AXECcQIZAnECDQJrAw0CcQIZAmsDDQJrAxkCawPJAmsD1QJxAtUCawPJAnEC1QJxAskCIwGHAnMBhwJzAYcCIwFbAnMBWwJ3AXECIwFbAncBcQJHAXECOwKpAk0CrwJxAskCcQLJAnEC1QJiAu4CYgLuAjIC7gIyAqwCMgKsAjsCqQJxAskCcQLJAmIC7gIyAqwCTQIzAjsCOQIyAjYCMgI2AjIC9AFiAvQBYgL0AXECDQJxAhkCcQIZAk0CMwIyAjYCMgI2AmIC9AFxAhkCGAK7ADICtgAyAvoAMgL6AM4B+gB3AZMAdwGTAHcBfQB3AWcAdwFnAM4BAAAyAgAAMgIAADICRAAYAj8AMgIAABgCPwDjASkA4wHRABgCuwAyAvoA4wHRADIC+gB3AZMAdwFnADICAADjASkAdwFnAOMBKQCoAVgAqAGiAOMB0QB3AZMAdwFnAKgBWACWAX0AlgF9AKgBogB3AZMAdwGTAHcBZwCWAX0A9AH+AvQBrgN3AboD9AH+AncBugN3AQcDIwGHAnMBhwJqAe4CIwGHAmoB7gIjAe4CcwFbAiMBWwIjAfQBcwFbAiMB9AFqAfQBfQCHAosA7gJ9AO4CfQCHAn0AhwJ9AO4CfQCHAn0A7gJ9AO4CfQD0AX0A9AF9AFsCfQD0AX0AWwJ9AFsCcQL0AWIC9AFgAvoAcQL0AWAC+gBxAvoASQI/ADQCRQAyAkQAMgJEADICAABgAgAAYAIAAHECGQBxAiUAcQIlAEkCPwAyAkQAMgJEAGACAABxAiUASQK7AHEC1QBxAuEAcQLhAGAC+gAyAvoAMgL6ADICtgA0ArUANAK1AEkCuwBxAuEAcQLhADIC+gA0ArUAYgLuAmAC6AMyAugDMgLoA84B6APCAegDwgHoA8EB2gMEArQDMgLoA8IB6AMEArQDMgLuAmIC7gIyAugDtwFCA7cB7gIyAu4C9wFGA7cBRwO3AUID9wFGA7cBQgMyAu4CMgLoAwQCtAMYApYDFQJYA/cBRgMyAu4CMgLoAxgClgMVAlgDMgLoAxUCWAMyAu4CMgL6AGAC+gBiAvQBMgL0AbcB9AG3AaABMgL6AGIC9AEyAvQBwgH6AM4B+gAyAvoABAIuAcEBCAHCAfoABAIuAcIB+gAyAvoAMgL0AbcBoAG3AZsBMgL0AbcBmwH3AZwBGAJMAQQCLgEyAvoAMgL0AfcBnAEVAooBFQKKARgCTAEyAvoAMgL0ARUCigEyAvoAfQBbAn0AcQJ9AHECfQBbAn0AcQJ9AFsCIwFbAnMBWwJzAVsCGAJMARUCigEVAooBGAJMARUCigEYAkwBcQIEA3ECrwP0Aa8DcQIEA/QBrwP0AQED9AEBA+gBAgN3AQcDdwEHA3cBugO5AbQDuQG0A/QBrwP0AQEDdwEHA7kBtAP0AQEDcQL9AnECrgPuAq4DcQL9Au4CrgPuAvwC9AH+AvQBrgNxAq4D9AH+AnECrgNxAv0C9QGvA/UBCgNxAgQD9QGvA3ECBANxAq8D9AGuA/QB/gJxAv0C9AGuA3EC/QJxAq4D9AGuA/QB/gJ3AQcD9AGuA3cBBwN3AboD9QGvA3ECrwNxAgQD9QGvA3ECBAP1AQoD9AEBA/QBrwNxAq8D9AEBA3ECrwNxAgQD6AECA/QBAQP0Aa8DuQG0A3cBugN3AQcD6AECA/QBrwO5AbQDuQG0A3cBBwPoAQIDMgKsAjIC7gK3Ae4CcwGHAnMBhwJzAVsCIgKwAjICrAK3Ae4CFALEAiICsAK3Ae4CtwHuAnMBhwJzAVsCcwFbArcB9AEyAvQBlwGiAhQCxAK3Ae4CggFxApcBogK3Ae4CMgL0ATICNgIiAjICMgL0ASICMgIUAh4CcwFbAjIC9AEUAh4CcwFbAhQCHgKBAWICggFxArcB7gJzAVsCcwFbAoEBYgKCAXECcwFbAnMBWwKCAXECxwbKBej96fwk/zD9xwbKBST/MP3/BhIFBAK0A8EB2gPBAdoDBAK0A8EB2gMEArQDHgHuAiMBhwIiAe4CRwFxAncBcQJzAYcCRwFxAnMBhwIjAYcCfQCHAn0AhwJ9AHECfQBxAn0AWwJ9AFsCfQBxAn0AhwJ9AHECfQBxAn0AWwJ9AHEC7gKuA3ECrgNxAv0C7gKuA3EC/QLuAvwCFQKKAfcBnAH3AZwBFQKKAfcBnAEVAooBHgH0ASIB9AEjAVsCiwD0AX0AWwJ9APQBGAKWAwQCtAMEArQDGAKWAwQCtAMYApYDygXHBun86P1p/Wn9ygXHBmn9af1LBksGMP0k/+n86P3KBccGMP0k/8oFxwYSBf8GMP0k/xIF/wZwA4UGcAOFBv0BjAUQ/5ICEP+SAvX9FAEw/ST/cAOFBhD/kgIw/ST/SwZLBmn9af3o/en8SwZLBuj96fzHBsoF/wYSBST/MP0UAfX9FAH1/ZICEP+MBf0BjAX9AYUGcAP/BhIFFAH1/YwF/QH/BhIFRwFxAiMBhwIjAYcCRwFxAiMBhwJHAXECBAIuARgCTAEYAkwBBAIuARgCTAEEAi4BIwGHAh4B7gIeAe4CIwGHAh4B7gIjAYcCwQEIAQQCLgEEAi4BwQEIAQQCLgHBAQgBiwDuAn0AhwJ9AIcCiwDuAn0AhwKLAO4CIwFbAkcBcQJHAXECIwFbAkcBcQIjAVsCtwFHA/cBRgP3AUYDtwFHA/cBRgO3AUcDHgH0ASMBWwIjAVsCHgH0ASMBWwIeAfQB9wFGAxUCWAMVAlgD9wFGAxUCWAP3AUYDfQBbAosA9AGLAPQBfQBbAosA9AF9AFsCFQJYAxgClgMYApYDFQJYAxgClgMVAlgD9wGcAbcBmwG3AZsB9wGcAbcBmwH3AZwB"],["body","J/vl/8P+J/vl/wf/J/uQ/wf/J/vl/8P+J/uQ/wf/J/uQ/8P+evrR/2r/J/vR/2r/J/vR/wf/J/vR/wf/6vrR/8f+mvrR/8f+mvrR/8f+mvrR/3n+fvrR/1z+evrR/2r/J/vR/wf/mvrR/8f+mvrR/8f+fvrR/1z+evrR/2r/pvrl/z3+pvqQ/z3+dfqQ/+T9pvrl/z3+dfqQ/+T9dfrl/+T9J/vl/8P+J/uQ/8P+pvqQ/z3+J/vl/8P+pvqQ/z3+pvrl/z3+bPrl/4v9nPrl/zL9f/rl/yj9f/rl/yj9TPrl/4n9Rfrl/+v9Rfrl/+v9fvrl/1z+mvrl/3n+6vrl/8f+J/vl/wf/J/vl/8P+Rfrl/+v9mvrl/3n+6vrl/8f+bPrl/4v9f/rl/yj9Rfrl/+v9dfrl/+T9bPrl/4v9Rfrl/+v9Rfrl/+v96vrl/8f+J/vl/8P+pvrl/z3+dfrl/+T9Rfrl/+v9Rfrl/+v9J/vl/8P+pvrl/z3+evqj/2r/fvqj/1z+mvqj/3n+mvqj/8f+6vqj/8f+J/uj/wf/evqj/2r/mvqj/3n+mvqj/8f+J/uj/wf/J/uj/2r/evqj/2r/evqj/2r/mvqj/8f+J/uj/wf/evqj/2r/J/uj/2r/J/vR/2r/evqj/2r/J/vR/2r/evrR/2r/fvqQ/1z+fvrl/1z+Rfrl/+v9fvqQ/1z+Rfrl/+v9RfqQ/+v9nPqQ/zL9f/qQ/yj9f/rl/yj9nPqQ/zL9f/rl/yj9nPrl/zL9TPqQ/4n9TPrl/4n9f/rl/yj9TPqQ/4n9f/rl/yj9f/qQ/yj9bPrl/4v9bPqQ/4v9nPqQ/zL9bPrl/4v9nPqQ/zL9nPrl/zL9dfrl/+T9dfqQ/+T9bPqQ/4v9dfrl/+T9bPqQ/4v9bPrl/4v9RfqQ/+v9Rfrl/+v9TPrl/4n9RfqQ/+v9TPrl/4n9TPqQ/4n96vqQ/8f+mvqQ/3n+fvqQ/1z+fvqQ/1z+RfqQ/+v9TPqQ/4n9TPqQ/4n9f/qQ/yj9nPqQ/zL9TPqQ/4n9nPqQ/zL9bPqQ/4v9J/uQ/8P+J/uQ/wf/6vqQ/8f+pvqQ/z3+J/uQ/8P+6vqQ/8f+fvqQ/1z+TPqQ/4n9bPqQ/4v9dfqQ/+T9pvqQ/z3+6vqQ/8f+fvqQ/1z+bPqQ/4v9dfqQ/+T96vqQ/8f+fvqQ/1z+dfqQ/+T96vqQ/8f+J/uQ/wf/J/uj/wf/6vqQ/8f+J/uj/wf/6vqj/8f+J/uQ/wf/J/vl/wf/J/uj/wf/J/vl/wf/J/vR/wf/J/uj/wf/mvrl/3n+mvrR/3n+mvqj/3n+mvqj/3n+mvqQ/3n+6vqQ/8f+6vqj/8f+6vrR/8f+6vrl/8f+mvqj/3n+6vqQ/8f+6vqj/8f+6vrl/8f+mvrl/3n+mvqj/3n+mvqj/3n+6vqj/8f+6vrl/8f+mvrl/3n+fvrl/1z+fvrR/1z+mvrl/3n+fvrR/1z+mvrR/3n+fvqQ/1z+mvqQ/3n+mvqj/3n+fvqQ/1z+mvqj/3n+fvqj/1z+fvrl/1z+fvqQ/1z+fvqj/1z+fvrl/1z+fvqj/1z+fvrR/1z+J/vl/wf/6vrl/8f+6vrR/8f+J/vl/wf/6vrR/8f+J/vR/wf/J/uj/wf/J/vR/wf/J/vR/2r/J/uj/wf/J/vR/2r/J/uj/2r/evrR/2r/fvrR/1z+fvqj/1z+evrR/2r/fvqj/1z+evqj/2r/mvrR/8f+6vrR/8f+6vqj/8f+mvrR/8f+6vqj/8f+mvqj/8f+mvrR/3n+mvrR/8f+mvqj/8f+mvrR/3n+mvqj/8f+mvqj/3n+","dwEAAN0BAADdAfoAdwEAAN0B+gB3AfoAcQLuAnEC6APdAegD3QHoA3cBlQN3ARoDdwEaA3cBGQN3Ae4CcQLuAt0B6AN3ARoDdwEaA3cB7gJxAu4CdwEAAHcB+gB3AfoAdwEAAHcB+gB3AQAAdwEAAHcB+gB3AfoAdwEAAHcB+gB3AQAAdwHoA3cB6AN3Ae4CdwHuAncB7gJ3Ae4CdwHuAncB7gJ3ARkDdwGVA90B6AN3AegDdwHuAncBGQN3AZUDdwHoA3cB7gJ3Ae4CdwHoA3cB6AN3Ae4CdwHuAncBlQN3AegDdwHoA3cB6AN3Ae4CdwHuAncB6AN3AegDcQL0AXcB9AF3AckBdwHIAXcBTQHdAfoAcQL0AXcByQF3AcgB3QH6AHEC+gBxAvQBcQL0AXcByAHdAfoAcQL0AWsD9AFrA+4CcQL0AWsD7gJxAu4CdwH0AXcB7gJ3Ae4CdwH0AXcB7gJ3AfQBfQD0AXcB9AF3Ae4CfQD0AXcB7gJ9AO4CdwH0AXcB7gJ3Ae4CdwH0AXcB7gJ3AfQBdwEAAHcB+gB3AfoAdwEAAHcB+gB3AQAAdwEAAHcB+gB3AfoAdwEAAHcB+gB3AQAAdwH0AXcB7gJ3Ae4CdwH0AXcB7gJ3AfQBdwFNAXcByQF3AfQBdwH0AXcB9AF3AfQBdwH0AXcB9AF3AfoAdwH0AXcB+gB3AfoAdwH6AN0B+gB3AU0BdwH6AHcB+gB3AU0BdwH0AXcB9AF3AfoAdwH6AHcB+gB3AU0BdwH0AXcB+gB3AfoAdwFNAXcB9AF3AfoAdwFNAd0B+gDdAfoAdwFNAd0B+gB3AU0B3QH6AN0BAADdAfoA3QEAAN0BAADdAfoAdwEZA3cBGQN3AckBdwHJAXcByQF3AU0BdwFNAXcBlQN3AZUDdwHJAXcBTQF3AU0BdwGVA3cBGQN3AckBdwHJAXcBTQF3AZUDdwEZA3cB7gJ3Ae4CdwEZA3cB7gJ3ARkDdwH0AXcByQF3AckBdwH0AXcByQF3AfQBdwHuAncB9AF3AfQBdwHuAncB9AF3Ae4C3QHoA3cBlQN3AZUD3QHoA3cBlQPdAegD3QH6AN0BAABxAgAA3QH6AHECAABxAvoAcQLuAncB7gJ3AfQBcQLuAncB9AFxAvQBdwEaA3cBlQN3AU0BdwEaA3cBTQF3AcgBdwEZA3cBGgN3AcgBdwEZA3cByAF3AckB"],["barrel","if6TAHABif4AAK0Bif4AANABif5kAPoBif6NAF0Cif6bAF0Cif6TAHABif4AANABif5kAPoBif6kAK0Bif6kAHABif6TAHABif5kAPoBif6bAF0Cif6bAK0Bif6bAK0Bif6kAK0Bif6TAHABif5kAPoBif6bAK0Bif6TAHABhAOkAHABif6kAHABif6kAK0BhAOkAHABif6kAK0BhAOkAK0Bvf6TAK0Bvf6TAHABhAOTAHABvf6TAK0BhAOTAHABhAOTAK0Bif6bAK0Bif6bAF0Cvf6bAF0Cif6bAK0Bvf6bAF0Cvf6bAK0Bvf6bAK0Bvf6TAK0BhAOTAK0BhAOTAK0BhAOkAK0Bif6kAK0Bif6kAK0Bif6bAK0Bvf6bAK0Bvf6bAK0BhAOTAK0Bif6kAK0Bif4AAK0Bvf4AAK0Bvf4AAN0Bvf4AAN0Bn/4AAN0Bn/4AANABn/4AANABif4AANABif4AAK0Bvf4AAN0Bn/4AANABif4AAK0Bn/6NAF0Cif6NAF0Cif5kAPoBn/6NAF0Cif5kAPoBn/5kAPoBn/5kAPoBif5kAPoBif4AANABn/5kAPoBif4AANABn/4AANABvf5bAAMCn/5bAAMCn/4AAN0Bvf5bAAMCn/4AAN0Bvf4AAN0Bvf6AAF0Cn/6AAF0Cn/5bAAMCvf6AAF0Cn/5bAAMCvf5bAAMCn/6AAF0Cvf6AAF0Cvf6bAF0Cvf6bAF0Cif6bAF0Cif6NAF0Cn/6NAF0Cn/6AAF0Cvf6bAF0Cvf6bAF0Cif6NAF0Cn/6NAF0ChAOTAK0BhAOTAHABhAOkAHABhAOTAK0BhAOkAHABhAOkAK0Bvf6TAHABvf4AAK0Bif4AAK0Bvf6TAHABif4AAK0Bif6TAHABn/5bAAMCn/6AAF0Cn/6NAF0Cn/5kAPoBn/4AANABn/4AAN0Bn/5bAAMCn/6NAF0Cn/5kAPoBn/5kAPoBn/4AAN0Bn/5bAAMCvf6bAF0Cvf6AAF0Cvf5bAAMCvf5bAAMCvf4AAN0Bvf4AAK0Bvf4AAK0Bvf6TAHABvf6TAK0Bvf6TAK0Bvf6bAK0Bvf6bAF0Cvf5bAAMCvf4AAK0Bvf6TAK0Bvf5bAAMCvf6TAK0Bvf6bAF0ChAOkAHABhAOTAHABvf6TAHABvf6TAHABif6TAHABif6kAHABvf6TAHABif6kAHABhAOkAHABAAKkAI4BGwKkAK0BGwKyAK0BAAKkAI4BGwKyAK0BAAKyAI4BwASkAK0BwASyAK0BGwKyAK0BwASkAK0BGwKyAK0BGwKkAK0B3gOkAHAB3gOyAHABGwSyAEEB3gOkAHABGwSyAEEBGwSkAEEBbwKkAHABNwKkACcBNwKyACcBbwKkAHABNwKyACcBbwKyAHAB3gOkAHABbwKkAHABbwKyAHAB3gOkAHABbwKyAHAB3gOyAHABEwKkACcBAAKkAI4BAAKyAI4BEwKkACcBAAKyAI4BEwKyACcBEwKyACcBAAKyAI4BGwKyAK0BwASyAK0BwASyAEEBGwSyAEEBwASyAK0BGwSyAEEB3gOyAHABNwKyACcBEwKyACcBGwKyAK0BwASyAK0B3gOyAHABbwKyAHABbwKyAHABNwKyACcBGwKyAK0BGwKyAK0BwASyAK0BbwKyAHABGwSkAEEBGwSyAEEBwASyAEEBGwSkAEEBwASyAEEBwASkAEEBNwKyACcBNwKkACcBEwKkACcBNwKyACcBEwKkACcBEwKyACcBGwKkAK0BAAKkAI4BEwKkACcBEwKkACcBNwKkACcBbwKkAHAB3gOkAHABGwSkAEEBwASkAEEBGwKkAK0BEwKkACcBbwKkAHAB3gOkAHABwASkAEEBwASkAK0BGwKkAK0BbwKkAHAB3gOkAHAB3gOkAHABwASkAK0BGwKkAK0BwASyAEEBwASyAK0BwASkAK0BwASyAEEBwASkAK0BwASkAEEB","tgEiAfoAUABQAFAAdwHoA/QB6AP0AegDtgEiAVAAUAB3AegDdwH0AXEC9AG2ASIBdwHoA/QB6AN3AXECdwFxAncB9AG2ASIBdwHoA3cBcQK2ASIBcQL6AHEC9AF3AfQBcQL6AHcB9AF3AfoAdwH4AnEC+AJxAugDdwH4AnEC6AN3AegDdwHoA/QB6APwAiYAdwHoA/ACJgBtAXECbQFxAm0B7gJ9AO4CfQDuAn0A9AF3AfQBdwH0AXcBcQJtAXECbQFxAn0A7gJ3AfQB+gBQAPoAUABgAk8AYAJPAGACTwBQAFAAUABQAFAAUAD6AFAAYAJPAFAAUAD6AFAA8AImAPACJgByAkkA8AImAHICSQByAkkAcgJJAHICSQBgAk8AcgJJAGACTwBgAk8AcgJJAHICSQBgAk8AcgJJAGACTwBgAk8A8AImAPACJgByAkkA8AImAHICSQByAkkA8AImAPACJgDwAiYA8AImAPACJgDwAiYA8AImAPACJgDwAiYA8AImAPACJgDwAiYAdwEAAHECAABxAvoAdwEAAHEC+gB3AfoAewLuAvoAUAD6AFAAewLuAvoAUAC2ASIBcgJJAPACJgDwAiYAcgJJAGACTwBgAk8AcgJJAPACJgByAkkAcgJJAGACTwByAkkA8AImAPACJgByAkkAcgJJAGACTwD6AFAA+gBQAHsC7gJtAe4CbQHuAm0BcQLwAiYAcgJJAPoAUABtAe4CcgJJAG0B7gLwAiYAawP0AWsD7gJ7Au4CewLuArYBIgFxAvQBewLuAnEC9AFrA/QB9AGkAnECpAJxAu4C9AGkAnEC7gL0Ae4CawOkAmsD7gJxAu4CawOkAnEC7gJxAqQCfQCkAn0A7gJ9AO4CfQCkAn0A7gJ9AKQCSAGkAmcBpAJnAe4CSAGkAmcB7gJIAe4CfQCkAkgBpAJIAe4CfQCkAkgB7gJ9AO4CmQGkAvQBpAL0Ae4CmQGkAvQB7gKZAe4CmQHuAvQB7gJxAu4CcQLoA3cB6AN3AegDcQLoA3cB6AN3AegDdwH+ApkB7gJxAu4CcQLoA3cB6AN3AR0DdwEdA3cB/gJxAu4CcQLuAnEC6AN3AR0DfQCkAn0A7gJ9AO4CfQCkAn0A7gJ9AKQCZwHuAmcBpAKZAaQCZwHuApkBpAKZAe4CcQKkAvQBpAKZAaQCmQGkAmcBpAJIAaQCfQCkAn0ApAJ3AUoAcQKkApkBpAJIAaQCfQCkAncBSgBrA6QCcQKkAkgBpAJ9AKQCfQCkAmsDpAJxAqQCdwEAAHECAABxAkoAdwEAAHECSgB3AUoA"],["lever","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YvwmANIChvw1ANgChvw1AOUCYvwmANIChvw1AOUCYvwmAOUCYvzb/9ICUvwAAM8CUvwAAOUCYvzb/9ICUvwAAOUCYvzb/+UCq/zb/94ChvzL/9gChvzL/+UCq/zb/94ChvzL/+UCq/zb/+UCq/wmAN4CuvwAAOECuvwAAOUCq/wmAN4CuvwAAOUCq/wmAOUCUvwAAM8CYvwmANICYvwmAOUCUvwAAM8CYvwmAOUCUvwAAOUChvzL/9gCYvzb/9ICYvzb/+UChvzL/9gCYvzb/+UChvzL/+UCEPw1AK8CCvwAAMMC1fsAALECEPw1AK8C1fsAALEC3PtVAJAC","6AP0AegD6ANrA+gD6AP0AWsD6ANrA/QBawP0AWsD6APuAugDawP0Ae4C6APuAvQB7gL0Ae4C6ANxAugD7gL0AXEC6ANxAvQBcQL0AXEC6AP0AegDcQL0AfQB6AP0AfQB9AH0AfQB6AN3AegD9AH0AXcB6AN3AfQBfQDoA30A9AF9APQBfQDoA30A9AF9AOgDfQDoA30A6AN9AAUDfQAFA30ABQN9AAUDfQAFA30ABQN9AAUDfQAFA30A6AN9AAUDfQAFA30ABQN9AAUDfQD0AX0A6AMAAOgDfQD0AQAA6AMAAPQBawP6AEYDoQBGA6EAawP6AEYDoQBrA/oAdwHoA30A6AN9AAUDdwHoA30ABQN3AQUDfQDoA30A9AF9AAUDfQDoA30ABQN9AOgD/gH6AP4B+gBEAlAA/gH6AEQCUABEAlAAdwH0AXcB6AN3AegDdwH0AXcB6AN3AfQBdwH0AXcB6AN3AegDdwH0AXcB6AN3AfQBRAJQAEQCUAD+AfoAfQDoA30A9AF9APQBfQDoA30A9AF9AOgDdwH0AXcB6AN3AegDdwH0AXcB6AN3AQUDdwEFA30ABQN9AAUDdwEFA30ABQN3AQUD/gH6AEQCUABEAlAA/gH6AEQCUABEAlAA/gH6AEQCUAD+AfoAdwH0AXcB6AN3AegDdwH0AXcB6AN3AfQBfQDoA30A9AF9APQBfQDoA30A9AF9AOgDRAKkAf4B+gD+AfoARAKkAf4B+gBEAqQBRAJQAEQCUABEAqQBRAJQAEQCpAFEAqQBRAKkAUQCUABEAlAARAKkAUQCUABEAqQBdwEFA3cBBQN3AegDdwHoA3cB6AN3AQUDdwEFA3cBBQN3AQUDdwEFA3cBBQN3AegDdwHoA3cBBQN3AQUDRAKkAUQCUABEAlAARAKkAUQCUABEAqQBawP6AEYDUwGYA6QBmAOkAd4D+gCYA1AAmANQAO4CCgDuAnwAmANQAO4CfABGA6EAawP6AJgDpAGYA1AARgOhAGsD+gCYA1AAUACkAVAApAFQAFAAUACkAVAAUABQAFAAUACkAVAApAFQAKQBUACkAVAApAFQAFAAUABQAFAAUABQAFAAUACkAVAAUABQAFAAUABQAFAApAFQAKQBUABQAFAAUABQAKQBRAKkAUQCpAH+AfoARAKkAf4B+gBEAqQB+gDqAVAApAFQAKQBUACkAVAAUABQAFAAUABQAPoACgCkAVAApAFQAOoB+gCkAaQBpAGkAfoA6gFQAKQBUACkAVAAUACkAVAAUACkAaQBUACkAaQB/gH6AEQCUABEAqQB7gIKAEQCUAD+AfoA/gH6AEQCpAHuAuoB7gLqAZgDpAFGA1MB7gLqAUYDUwHuAngBlgKhAO4CfADuAgoAlgKhAO4CCgD+AfoA7gLqAe4CeAGWAlMBcQL6AJYCoQD+AfoA/gH6AO4C6gGWAlMB/gH6AJYCUwFxAvoAlgJTAe4CeAFGA1MBRgNTAWsD+gBGA6EARgOhAO4CfACWAqEAlgKhAHEC+gCWAlMBlgJTAUYDUwFGA6EARgOhAJYCoQCWAlMB7gJ4AUYDUwFGA1MB7gJ4AUYDUwHuAngBlgJTAe4CeAHuAngBlgJTAe4CeAGWAlMBlgKhAHEC+gBxAvoAlgKhAHEC+gCWAqEARgOhAO4CfADuAnwARgOhAO4CfABGA6EARgNTAWsD+gBrA/oARgNTAWsD+gBGA1MBcQL6AJYCUwGWAlMBcQL6AJYCUwFxAvoA7gJ8AJYCoQCWAqEA7gJ8AJYCoQDuAnwARAKkAf4B+gD+AfoARAKkAf4B+gBEAqQB"],["body","a/ptAMP+a/ptAAf/a/oYAAf/a/ptAMP+a/oYAAf/a/oYAMP+rPltAHf+rPkYAHf+HfkYABL+rPltAHf+HfkYABL+HfltABL+a/ptAMP+a/oYAMP+rPkYAHf+a/ptAMP+rPkYAHf+rPltAHf++/htAK/9GPltAFv9+/htAFD9+/htAFD92/htAK797vhtABn+7vhtABn+hPltAJf+a/ptAAf/a/ptAAf/a/ptAMP+rPltAHf+a/ptAAf/rPltAHf+HfltABL++/htAK/9+/htAFD97vhtABn+7vhtABn+a/ptAAf/HfltABL+HfltABL++/htAK/97vhtABn+a/paAAf/7vlaAMr+7vlaAGr/a/paAAf/7vlaAGr/a/paAGr/hPkYAJf+hPltAJf+7vhtABn+hPkYAJf+7vhtABn+7vgYABn+GPkYAFv9+/gYAFD9+/htAFD9GPkYAFv9+/htAFD9GPltAFv92/gYAK792/htAK79+/htAFD92/gYAK79+/htAFD9+/gYAFD9+/htAK/9+/gYAK/9GPkYAFv9+/htAK/9GPkYAFv9GPltAFv9HfltABL+HfkYABL++/gYAK/9HfltABL++/gYAK/9+/htAK/97vgYABn+7vhtABn+2/htAK797vgYABn+2/htAK792/gYAK79a/oYAMP+a/oYAAf/hPkYAJf+7vgYABn+2/gYAK79+/gYAFD9+/gYAFD9GPkYAFv9+/gYAK/97vgYABn++/gYAFD9+/gYAK/9rPkYAHf+a/oYAMP+hPkYAJf+7vgYABn++/gYAK/9HfkYABL+HfkYABL+rPkYAHf+hPkYAJf+hPkYAJf+7vgYABn+HfkYABL+a/oYAAf/a/ptAAf/a/osAAf/a/ptAAf/a/paAAf/a/osAAf/7vlaAMr+a/paAAf/a/ptAAf/hPkYAJf+a/oYAAf/a/osAAf/hPkYAJf+a/osAAf/7vksAMr+7vlaAMr+a/ptAAf/hPltAJf+hPkYAJf+7vksAMr+7vlaAMr+7vlaAMr+hPltAJf+hPkYAJf+a/osAAf/a/paAAf/a/paAGr/a/osAAf/a/paAGr/a/osAGr/7vksAMr+7vksAGr/7vlaAGr/7vksAMr+7vlaAGr/7vlaAMr+7vlaAGr/7vksAGr/a/osAGr/7vlaAGr/a/osAGr/a/paAGr/7vksAGr/7vksAMr+a/osAAf/7vksAGr/a/osAAf/a/osAGr/","dwEAAN0BAADdAfoAdwEAAN0B+gB3AfoAdwEAAHcB+gB3AfoAdwEAAHcB+gB3AQAAdwEAAHcB+gB3AfoAdwEAAHcB+gB3AQAAdwHoA3cB6AN3Ae4CdwHuAncB7gJ3Ae4CdwHuAncB7gLdAegD3QHoA3cB6AN3AegD3QHoA3cB6AN3AegDdwHoA3cB7gJ3Ae4CdwHuAt0B6AN3AegDdwHoA3cB6AN3Ae4C3QHoA6YBYANxAjMD3QHoA3ECMwNxAugDdwH0AXcB7gJ3Ae4CdwH0AXcB7gJ3AfQBfQD0AXcB9AF3Ae4CfQD0AXcB7gJ9AO4CdwH0AXcB7gJ3Ae4CdwH0AXcB7gJ3AfQBdwEAAHcB+gB3AfoAdwEAAHcB+gB3AQAAdwEAAHcB+gB3AfoAdwEAAHcB+gB3AQAAdwH0AXcB7gJ3Ae4CdwH0AXcB7gJ3AfQBdwH6AN0B+gB3AfQBdwH0AXcB9AF3AfQBdwH0AXcB+gB3AfoAdwH0AXcB9AF3AfoAdwH6AHcB+gB3AfQBdwH0AXcB+gB3AfoAdwH6AHcB+gB3AfQBdwH0AXcB9AF3AfoA3QH6AN0BAADdAfoA3QEAAN0BAADdAfoApgFgA90B6APdAegDdwH0Ad0B+gDdAfoAdwH0Ad0B+gCmAYIBpgFgA90B6AN3Ae4CdwH0AaYBggGmAWADpgFgA3cB7gJ3AfQB3QH6AN0BAABxAgAA3QH6AHECAABxAvoApgGCAXECrwG2Au4CpgGCAbYC7gKmAWADtgLuArYC9AFrA/QBtgLuAmsD9AFrA+4CcQKvAaYBggHdAfoAcQKvAd0B+gBxAvoA"],["barrel","if5d/60Bif4AAK0Bif4AAIkBif6d/2ABif50//wAif5m//wAif5d/60Bif4AAIkBif6d/2ABif5m/3ABif5d/3ABif5d/60Bif6d/2ABif5m//wAif5m/3ABif6d/2ABif5m/3ABif5d/60BhANd/60Bif5d/60Bif5d/3ABhANd/60Bif5d/3ABhANd/3ABvf5u/3ABvf5u/60BhANu/60Bvf5u/3ABhANu/60BhANu/3ABif5m/3ABif5m//wAvf5m//wAif5m/3ABvf5m//wAvf5m/3ABvf5m/3ABvf5u/3ABhANu/3ABhANu/3ABhANd/3ABif5d/3ABif5d/3ABif5m/3ABvf5m/3ABvf5m/3ABhANu/3ABif5d/3ABif4AAK0Bvf4AAK0Bvf4AAHwBvf4AAHwBn/4AAHwBn/4AAIkBn/4AAIkBif4AAIkBif4AAK0Bvf4AAHwBn/4AAIkBif4AAK0Bn/50//wAif50//wAif6d/2ABn/50//wAif6d/2ABn/6d/2ABn/6d/2ABif6d/2ABif4AAIkBn/6d/2ABif4AAIkBn/4AAIkBvf6m/1cBn/6m/1cBn/4AAHwBvf6m/1cBn/4AAHwBvf4AAHwBvf6B//wAn/6B//wAn/6m/1cBvf6B//wAn/6m/1cBvf6m/1cBn/6B//wAvf6B//wAvf5m//wAvf5m//wAif5m//wAif50//wAn/50//wAn/6B//wAvf5m//wAvf5m//wAif50//wAn/50//wAhANu/3ABhANu/60BhANd/60BhANu/3ABhANd/60BhANd/3ABn/6m/1cBn/6B//wAn/50//wAn/6d/2ABn/4AAIkBn/4AAHwBn/6m/1cBn/50//wAn/6d/2ABn/6d/2ABn/4AAHwBn/6m/1cBvf5m//wAvf6B//wAvf6m/1cBvf6m/1cBvf4AAHwBvf4AAK0Bvf4AAK0Bvf5u/60Bvf5u/3ABvf5u/3ABvf5m/3ABvf5m//wAvf6m/1cBvf4AAK0Bvf5u/3ABvf6m/1cBvf5u/3ABvf5m//wAhANd/60BhANu/60Bvf5u/60Bvf5u/60Bvf4AAK0Bif4AAK0Bif5d/60BhANd/60Bvf5u/60Bvf5u/60Bif4AAK0Bif5d/60BNwJd/ycBNwJP/ycBEwJP/ycBNwJd/ycBEwJP/ycBEwJd/ycBwARd/0EBwARd/60BwARP/60BwARd/0EBwARP/60BwARP/0EBbwJP/3ABNwJP/ycBNwJd/ycBbwJP/3ABNwJd/ycBbwJd/3ABGwRP/0EBGwRd/0EBwARd/0EBGwRP/0EBwARd/0EBwARP/0EB3gNP/3AB3gNd/3ABGwRd/0EB3gNP/3ABGwRd/0EBGwRP/0EBwARP/60BwARd/60BGwJd/60BwARP/60BGwJd/60BGwJP/60B3gNP/3ABbwJP/3ABbwJd/3AB3gNP/3ABbwJd/3AB3gNd/3ABAAJP/44BGwJP/60BGwJd/60BAAJP/44BGwJd/60BAAJd/44B3gNP/3ABGwRP/0EBwARP/0EBwARP/60BGwJP/60BAAJP/44BAAJP/44BEwJP/ycBNwJP/ycBAAJP/44BNwJP/ycBbwJP/3AB3gNP/3ABwARP/0EBwARP/60BAAJP/44BbwJP/3AB3gNP/3AB3gNP/3ABwARP/60BAAJP/44BEwJP/ycBAAJP/44BAAJd/44BEwJP/ycBAAJd/44BEwJd/ycBNwJd/ycBEwJd/ycBAAJd/44BAAJd/44BGwJd/60BwARd/60BwARd/60BwARd/0EBGwRd/0EBwARd/60BGwRd/0EB3gNd/3ABbwJd/3ABNwJd/ycBAAJd/44BwARd/60B3gNd/3ABbwJd/3ABAAJd/44BwARd/60BbwJd/3AB","cQL0AfoAUABQAFAAdwHoA/QB6AP0AegDcQL0AVAAUAB3AegDdwFxAncB9AFxAvQBdwHoA/QB6AN3AXECdwHoA3cBcQJxAvQBcQL6AHEC9AF3AfQBcQL6AHcB9AF3AfoAdwH4AnEC+AJxAugDdwH4AnEC6AN3AegDdwHoA/QB6APwAiYAdwHoA/ACJgBtAXECbQFxAm0B7gJ9AO4CfQDuAn0A9AF3AfQBdwH0AXcBcQJtAXECbQFxAn0A7gJ3AfQB+gBQAPoAUABgAk8AYAJPAGACTwBQAFAAUABQAFAAUAD6AFAAYAJPAFAAUAD6AFAA8AImAPACJgByAkkA8AImAHICSQByAkkAcgJJAHICSQBgAk8AcgJJAGACTwBgAk8AcgJJAHICSQBgAk8AcgJJAGACTwBgAk8A8AImAPACJgByAkkA8AImAHICSQByAkkA8AImAPACJgDwAiYA8AImAPACJgDwAiYA8AImAPACJgDwAiYA8AImAPACJgDwAiYAdwEAAHECAABxAvoAdwEAAHEC+gB3AfoAcgJJAPACJgDwAiYAcgJJAGACTwBgAk8AcgJJAPACJgByAkkAcgJJAGACTwByAkkA8AImAPACJgByAkkAcgJJAGACTwD6AFAA+gBQAHsC7gJtAe4CbQHuAm0BcQLwAiYAcgJJAPoAUABtAe4CcgJJAG0B7gLwAiYAawP0AWsD7gJ7Au4CewLuAvoAUAD6AFAAcQL0AWsD9AF7Au4CewLuAvoAUABxAvQBZwE+AmcB9AGZAfQBZwE+ApkB9AGZAT4CdwGwAHECsABxAvoAdwGwAHEC+gB3AfoASAH0AWcB9AFnAT4CSAH0AWcBPgJIAT4CfQD0AX0APgJ9AD4CfQD0AX0APgJ9APQBfQD0AX0APgJ9AD4CfQD0AX0APgJ9APQBawP0AWsDPgJxAj4CawP0AXECPgJxAvQBfQD0AUgB9AFIAT4CfQD0AUgBPgJ9AD4C9AH0AXEC9AFxAj4C9AH0AXECPgL0AT4CdwH6AHcB+gB3AfoAcQL6AHEC9AH0AfQB9AH0AZkB9AF3AeQB9AH0AXcB5AF3AcUBdwH6AHcB+gBxAvoA9AH0AXcBxQF3AfoAdwH6AHEC+gD0AfQBmQH0AfQB9AH0AT4CmQH0AfQBPgKZAT4CZwE+ApkBPgL0AT4C9AE+AnECPgJxArAAcQKwAH0APgJ9AD4CcQKwAH0APgJ9AD4CSAE+AmcBPgL0AT4CcQKwAH0APgJIAT4C9AE+AnECsABIAT4C"]];
let tozMats = null;
function tozMesh(pos, uv, kind) {
  const THREE = window.THREE;
  if (!tozMats) {
    const m = (o) => new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, flatShading: true, ...o });
    tozMats = [
      m({ color: 0x1b1e23, roughness: 0.32, metalness: 0.85 }),  // воронована сталь
      m({ map: procTextures.walnut, color: 0xd09a6a, roughness: 0.42, metalness: 0.05 }), // горіх
      m({ color: 0x141414, roughness: 0.9 }),                    // гума
      m({ color: 0xb3241b, roughness: 0.45 }),                   // пластик гільзи
      m({ color: 0xd8a93a, roughness: 0.25, metalness: 0.9 })    // латунь
    ];
  }
  const p = Array.from(new Int16Array(Uint8Array.from(atob(pos), (c) => c.charCodeAt(0)).buffer), (v) => v / 1000);
  const out = [], uvs = [], groups = [];
  // Blender (x вперед, z вгору) -> гра (-z вперед, y вгору); матеріал обираємо за місцем деталі
  for (let i = 0; i < p.length; i += 9) {
    const x = (p[i] + p[i + 3] + p[i + 6]) / 3, z = (p[i + 2] + p[i + 5] + p[i + 8]) / 3;
    const front = Math.max(p[i], p[i + 3], p[i + 6]);
    let mat = 0;
    if (kind === 'shell') mat = x < -0.18 ? 4 : 3;
    else if (kind === 'stock') mat = x < -7.6 ? 2 : 1;
    else if (kind === 'forend' || (kind === 'body' && x > -0.3 && z < 0.42)) mat = 1;
    groups.push(mat);
    for (let v = i; v < i + 9; v += 3) {
      out.push(-p[v + 1] * 0.065, p[v + 2] * 0.065, -p[v] * 0.065);
      uvs.push(p[v] * 0.2, (p[v + 2] + p[v + 1]) * 0.5);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(out, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  groups.forEach((mat, t) => geo.addGroup(t * 3, 3, mat));
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, tozMats);
  mesh.castShadow = true;
  return mesh;
}

// рука, що тримає набій двома пальцями: кисть лишається позаду гільзи
function createPinchHand() {
  const THREE = window.THREE;
  const g = new THREE.Group();
  const glove = new THREE.MeshStandardMaterial({ color: 0x2b3038, roughness: 0.6 });
  const sleeve = new THREE.MeshStandardMaterial({ map: procTextures.camo || null, color: 0x3b443b, roughness: 0.75 });
  const up = new THREE.Vector3(0, 1, 0);
  const chain = (pts, r, mat) => {
    const v = pts.map((q) => new THREE.Vector3(...q));
    v.forEach((q, i) => {
      const ball = new THREE.Mesh(new THREE.SphereGeometry(r[i], 14, 10), mat);
      ball.position.copy(q);
      g.add(ball);
      if (!i) return;
      const d = q.clone().sub(v[i - 1]);
      const m = new THREE.Mesh(new THREE.CylinderGeometry(r[i], r[i - 1], d.length(), 14), mat);
      m.position.copy(v[i - 1]).addScaledVector(d, 0.5);
      m.quaternion.setFromUnitVectors(up, d.normalize());
      g.add(m);
    });
  };
  chain([[0.028, 0.012, 0.072], [0.022, 0.018, 0.045], [0.012, 0.008, 0.022]], [0.012, 0.009, 0.007], glove); // вказівний
  chain([[0.028, -0.012, 0.07], [0.014, -0.018, 0.046], [0.006, -0.01, 0.022]], [0.013, 0.01, 0.0075], glove); // великий
  [0, 1, 2].forEach((i) => chain([[0.04, 0.004 - i * 0.014, 0.075], [0.046, -0.004 - i * 0.015, 0.048], [0.034, -0.012 - i * 0.015, 0.045]], [0.0095, 0.0085, 0.0075], glove));
  chain([[0.03, -0.004, 0.072], [0.05, -0.022, 0.11]], [0.022, 0.025], glove);
  chain([[0.05, -0.022, 0.11], [0.13, -0.12, 0.3]], [0.03, 0.05], sleeve);
  return g;
}

const REM_PARTS = [["body",[0.134,0.134,0.134],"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"],["bolt",[0.499,0.499,0.499],"AADB92IPxP/B90kPq//B9w0Pq//B9w0PxP/B99EOAADB97kOAADB97kOPADB99EOVQDB9w0PVQDB9w0PPADB90kPAADB92IPAADB92IPq//B9w0PAADB97kOAADB97kOVQDB9w0PAADB92IPAAAO+LkOPAAO+NEOPADB99EOAAAO+LkOPADB99EOAADB97kOVQAO+A0PPAAO+EkPPADB90kPVQAO+A0PPADB90kPVQDB9w0PAAAO+GIPxP8O+EkPxP/B90kPAAAO+GIPxP/B90kPAADB92IPxP8O+NEOAAAO+LkOAADB97kOxP8O+NEOAADB97kOxP/B99EOPAAO+NEOVQAO+A0PVQDB9w0PPAAO+NEOVQDB9w0PPADB99EOPAAO+EkPAAAO+GIPAADB92IPPAAO+EkPAADB92IPPADB90kPxP8O+EkPq/8O+A0Pq//B9w0PxP8O+EkPq//B9w0PxP/B90kPq/8O+A0PxP8O+NEOxP/B99EOq/8O+A0PxP/B99EOq//B9w0P"],["bolt",[0.134,0.134,0.134],"Vf/bAw0Ph//bA4cPAADbA7kPAADbA7kPeQDbA4cPqwDbAw0PqwDbAw0PeQDbA5QOAADbA2IOAADbA2IOh//bA5QOVf/bAw0PVf/bAw0PAADbA7kPqwDbAw0PqwDbAw0PAADbA2IOVf/bAw0PeQD++YcPeQDbA4cPAADbA7kPeQD++YcPAADbA7kPAAD++bkPeQD++ZQOeQDbA5QOqwDbAw0PeQD++ZQOqwDbAw0PqwD++Q0Ph//++ZQOh//bA5QOAADbA2IOh//++ZQOAADbA2IOAAD++WIOh//++YcPh//bA4cPVf/bAw0Ph//++YcPVf/bAw0PVf/++Q0PAAD++bkPAADbA7kPh//bA4cPAAD++bkPh//bA4cPh//++YcPqwD++Q0PqwDbAw0PeQDbA4cPqwD++Q0PeQDbA4cPeQD++YcPAAD++WIOAADbA2IOeQDbA5QOAAD++WIOeQDbA5QOeQD++ZQOVf/++Q0PVf/bAw0Ph//bA5QOVf/++Q0Ph//bA5QOh//++ZQOXf/++bAPXf+M+bAPAACM+fMPXf/++bAPAACM+fMPAAD++fMPeQD++YcPAAD++bkPAAD++fMPeQD++YcPAAD++fMPowD++bAPeQD++ZQOqwD++Q0P5gD++Q0PeQD++ZQO5gD++Q0PowD++WsOh//++ZQOAAD++WIOAAD++ScOh//++ZQOAAD++ScOXf/++WsOAAD++bkPh//++YcPXf/++bAPAAD++bkPXf/++bAPAAD++fMPqwD++Q0PeQD++YcPowD++bAPqwD++Q0PowD++bAP5gD++Q0PAAD++WIOeQD++ZQOowD++WsOAAD++WIOowD++WsOAAD++ScOVf/++Q0Ph//++ZQOXf/++WsOVf/++Q0PXf/++WsOGv/++Q0PAACM+ScOAABA+V0OhP9A+ZEOAACM+ScOhP9A+ZEOXf+M+WsOowD++bAPowCM+bAP5gCM+Q0PowD++bAP5gCM+Q0P5gD++Q0PowD++WsOowCM+WsOAACM+ScOowD++WsOAACM+ScOAAD++ScOXf/++WsOXf+M+WsOGv+M+Q0PXf/++WsOGv+M+Q0PGv/++Q0PAAD++fMPAACM+fMPowCM+bAPAAD++fMPowCM+bAPowD++bAP5gD++Q0P5gCM+Q0PowCM+WsO5gD++Q0PowCM+WsOowD++WsOAAD++ScOAACM+ScOXf+M+WsOAAD++ScOXf+M+WsOXf/++WsOGv/++Q0PGv+M+Q0PXf+M+bAPGv/++Q0PXf+M+bAPXf/++bAPAABA+b0PAAAC+L0PfAAC+IoPAABA+b0PfAAC+IoPfABA+YoPGv+M+Q0PUP9A+Q0PhP9A+YoPGv+M+Q0PhP9A+YoPXf+M+bAPXf+M+bAPhP9A+YoPAABA+b0PXf+M+bAPAABA+b0PAACM+fMPowCM+bAPfABA+YoPsABA+Q0PowCM+bAPsABA+Q0P5gCM+Q0PowCM+WsOfABA+ZEOAABA+V0OowCM+WsOAABA+V0OAACM+ScOXf+M+WsOhP9A+ZEOUP9A+Q0PXf+M+WsOUP9A+Q0PGv+M+Q0PAACM+fMPAABA+b0PfABA+YoPAACM+fMPfABA+YoPowCM+bAP5gCM+Q0PsABA+Q0PfABA+ZEO5gCM+Q0PfABA+ZEOowCM+WsOfAAC+JEOSwDT98MOAADT96QOfAAC+JEOAADT96QOAAAC+F0OsABA+Q0PsAAC+A0PfAAC+JEOsABA+Q0PfAAC+JEOfABA+ZEOAABA+V0OAAAC+F0OhP8C+JEOAABA+V0OhP8C+JEOhP9A+ZEOUP9A+Q0PUP8C+A0PhP8C+IoPUP9A+Q0PhP8C+IoPhP9A+YoPhP9A+YoPhP8C+IoPAAAC+L0PhP9A+YoPAAAC+L0PAABA+b0PfABA+YoPfAAC+IoPsAAC+A0PfABA+YoPsAAC+A0PsABA+Q0PfABA+ZEOfAAC+JEOAAAC+F0OfABA+ZEOAAAC+F0OAABA+V0OhP9A+ZEOhP8C+JEOUP8C+A0PhP9A+ZEOUP8C+A0PUP9A+Q0PAADT93cPtf/T91gPlv/T9w0Plv/T9w0Ptf/T98MOAADT96QOAADT96QOSwDT98MOagDT9w0PagDT9w0PSwDT91gPAADT93cPAADT93cPlv/T9w0PAADT96QOAADT96QOagDT9w0PAADT93cPhP8C+JEOtf/T98MOlv/T9w0PhP8C+JEOlv/T9w0PUP8C+A0PAAAC+L0PAADT93cPSwDT91gPAAAC+L0PSwDT91gPfAAC+IoPsAAC+A0PagDT9w0PSwDT98MOsAAC+A0PSwDT98MOfAAC+JEOAAAC+F0OAADT96QOtf/T98MOAAAC+F0Otf/T98MOhP8C+JEOUP8C+A0Plv/T9w0Ptf/T91gPUP8C+A0Ptf/T91gPhP8C+IoPhP8C+IoPtf/T91gPAADT93cPhP8C+IoPAADT93cPAAAC+L0PfAAC+IoPSwDT91gPagDT9w0PfAAC+IoPagDT9w0PsAAC+A0Ph//++YcPVf/++Q0PGv/++Q0Ph//++YcPGv/++Q0PXf/++bAPAADN+icOAAD++ScOXf/++WsOAADN+icOXf/++WsOXf/N+msOPP/N+mAPPP/++WAPXf/++bAPPP/N+mAPXf/++bAPXf+R+rAPAACR+vMPAAD++fMPowD++bAPAACR+vMPowD++bAPowCR+rAP5gDN+g0PtwDN+n4P6wDN+n4P5gDN+g0P6wDN+n4PGgHN+g0PowDN+msOowD++WsOAAD++ScOowDN+msOAAD++ScOAADN+icOXf/N+msOXf/++WsOGv/++Q0PXf/N+msOGv/++Q0PGv/N+g0PXf+R+rAPXf/++bAPAAD++fMPXf+R+rAPAAD++fMPAACR+vMPtwDN+n4PtwD++X4P6wD++X4PtwDN+n4P6wD++X4P6wDN+n4PowCR+rAPowD++bAPtwD++X4PowCR+rAPtwD++X4PtwDN+n4PGv/N+g0PGv/++Q0PPP/++WAPGv/N+g0PPP/++WAPPP/N+mAPAADN+mIOh//N+pQOh//++ZQOAADN+mIOh//++ZQOAAD++WIObf/N+kgPiv+R+ooPh//++YcPbf/N+kgPh//++YcPbf/++UgPAACR+rkPdgCR+osPeQD++YcPAACR+rkPeQD++YcPAAD++bkPhwDN+mYPqwDN+g0PqwD++Q0PhwDN+mYPqwD++Q0PhwD++WYPeQDN+pQOAADN+mIOAAD++WIOeQDN+pQOAAD++WIOeQD++ZQOh//N+pQOVf/N+g0PVf/++Q0Ph//N+pQOVf/++Q0Ph//++ZQOiv+R+ooPAACR+rkPAAD++bkPiv+R+ooPAAD++bkPh//++YcPqwDN+g0PeQDN+pQOeQD++ZQOqwDN+g0PeQD++ZQOqwD++Q0PdgCR+osPhwDN+mYPhwD++WYPdgCR+osPhwD++WYPeQD++YcPVf/N+g0Pbf/N+kgPbf/++UgPVf/N+g0Pbf/++UgPVf/++Q0PXf/++WsOAAD++ScOAAD++WIOXf/++WsOAAD++WIOh//++ZQOPP/N+mAPXf+R+rAPiv+R+ooPPP/N+mAPiv+R+ooPbf/N+kgPowDN+msOAADN+icOAADN+mIOowDN+msOAADN+mIOeQDN+pQOAAD++ScOowD++WsOeQD++ZQOAAD++ScOeQD++ZQOAAD++WIOXf/++bAPPP/++WAPbf/++UgPXf/++bAPbf/++UgPh//++YcP5gDN+g0PowDN+msOeQDN+pQO5gDN+g0PeQDN+pQOqwDN+g0PowD++WsO5gD++Q0PqwD++Q0PowD++WsOqwD++Q0PeQD++ZQOowCR+rAPtwDN+n4PhwDN+mYPowCR+rAPhwDN+mYPdgCR+osPAACR+vMPowCR+rAPdgCR+osPAACR+vMPdgCR+osPAACR+rkPtwD++X4PowD++bAPeQD++YcPtwD++X4PeQD++YcPhwD++WYPowD++bAPAAD++fMPAAD++bkPowD++bAPAAD++bkPeQD++YcPXf+R+rAPAACR+vMPAACR+rkPXf+R+rAPAACR+rkPiv+R+ooPAAD++fMPXf/++bAPh//++YcPAAD++fMPh//++YcPAAD++bkPtwDN+n4P5gDN+g0PqwDN+g0PtwDN+n4PqwDN+g0PhwDN+mYPGv/N+g0PPP/N+mAPbf/N+kgPGv/N+g0Pbf/N+kgPVf/N+g0PPP/++WAPGv/++Q0PVf/++Q0PPP/++WAPVf/++Q0Pbf/++UgP5gD++Q0PtwD++X4PhwD++WYP5gD++Q0PhwD++WYPqwD++Q0PXf/N+msOGv/N+g0PVf/N+g0PXf/N+msOVf/N+g0Ph//N+pQOGv/++Q0PXf/++WsOh//++ZQOGv/++Q0Ph//++ZQOVf/++Q0PAADN+icOXf/N+msOh//N+pQOAADN+icOh//N+pQOAADN+mIO6wDN+n4P6wD++X4PGgH++Q0P6wDN+n4PGgH++Q0PGgHN+g0PGgHN+g0PGgH++Q0P1gD++WsOGgHN+g0P1gD++WsO1gDN+msOtwD++X4P5gD++Q0PGgH++Q0PtwD++X4PGgH++Q0P6wD++X4P5gD++Q0PowD++WsO1gD++WsO5gD++Q0P1gD++WsOGgH++Q0PowD++WsOowDN+msO1gDN+msOowD++WsO1gDN+msO1gD++WsOowDN+msO5gDN+g0PGgHN+g0PowDN+msOGgHN+g0P1gDN+msODwH++WIOQAD++VYP8f/++RQPDwH++WIO8f/++RQPwAD++R8OwAD++R8O8f/++RQP8f/N+hQPwAD++R8O8f/N+hQPwADN+h8OwADN+h8O8f/N+hQPQADN+lYPwADN+h8OQADN+lYPDwHN+mIODwHN+mIOQADN+lYPQAD++VYPDwHN+mIOQAD++VYPDwH++WIOeQKz+bcMewGa+uINewHK+eINeQKz+bcMewHK+eINeQLk+LcMKgKz+XQMLAGa+qANewGa+uINKgKz+XQMewGa+uINeQKz+bcMKgLk+HQMLAHK+aANLAGa+qANKgLk+HQMLAGa+qANKgKz+XQMeQLk+LcMewHK+eINLAHK+aANeQLk+LcMLAHK+aANKgLk+HQMewGa+uINDwHN+mIODwH++WIOewGa+uINDwH++WIOewHK+eINLAGa+qANwADN+h8ODwHN+mIOLAGa+qANDwHN+mIOewGa+uINLAHK+aANwAD++R8OwADN+h8OLAHK+aANwADN+h8OLAGa+qANewHK+eINDwH++WIOwAD++R8OewHK+eINwAD++R8OLAHK+aANGAOl+BEMRANf+d8LNQNQ+T4MGAOl+BEMNQNQ+T4MGwPk+FsM5AEZ+bEMEALT+X8MDQKT+TUM5AEZ+bEMDQKT+TUM8wEn+VIMJALQ+BoM8wEn+VIMDQKT+TUMDQKT+TUMVgKo+d8LhwJQ+acLhwJQ+acLbQLk+MULJALQ+BoMDQKT+TUMhwJQ+acLJALQ+BoMBAOo+XYMuwKT+csMoQIn+ekMoQIn+ekM0gLQ+LEMGwPk+FsMGwPk+FsMNQNQ+T4MBAOo+XYMoQIn+ekMGwPk+FsMBAOo+XYMjwL2+esL4wJf+YsLhwJQ+acLjwL2+esLhwJQ+acLVgKo+d8L8AL2+T8McQLT+dMMuwKT+csM8AL2+T8MuwKT+csMBAOo+XYMmQKC+KUMGAOl+BEMGwPk+FsMmQKC+KUMGwPk+FsM0gLQ+LEM4wJf+YsLtwKl+L0LbQLk+MUL4wJf+YsLbQLk+MULhwJQ+acLOAKC+FEM5AEZ+bEM8wEn+VIMOAKC+FEM8wEn+VIMJALQ+BoMRANf+d8L8AL2+T8MBAOo+XYMRANf+d8LBAOo+XYMNQNQ+T4McQLT+dMMRQIZ+QUNoQIn+ekMcQLT+dMMoQIn+ekMuwKT+csMRQIZ+QUNmQKC+KUM0gLQ+LEMRQIZ+QUN0gLQ+LEMoQIn+ekMEALT+X8MjwL2+esLVgKo+d8LEALT+X8MVgKo+d8LDQKT+TUMtwKl+L0LOAKC+FEMJALQ+BoMtwKl+L0LJALQ+BoMbQLk+MUL1gEW+bsMPgIW+RUNbQLg+d4M1gEW+bsMbQLg+d4MBQLg+YQMBQLg+YQMbQLg+d4M+AIG+j4MBQLg+YQM+AIG+j4MjwIG+uQLjwIG+uQL+AIG+j4MUgNi+dULjwIG+uQLUgNi+dUL6gJi+XsL6gJi+XsLUgNi+dULIwOY+AwM6gJi+XsLIwOY+AwMuwKY+LIL+AIG+j4MbQLg+d4MPgIW+RUNPgIW+RUNmQJy+KwMIwOY+AwMIwOY+AwMUgNi+dUL+AIG+j4MPgIW+RUNIwOY+AwM+AIG+j4MuwKY+LILIwOY+AwMmQJy+KwMuwKY+LILmQJy+KwMMAJy+FIMMAJy+FIMmQJy+KwMPgIW+RUNMAJy+FIMPgIW+RUN1gEW+bsMMAJy+FIM1gEW+bsMBQLg+YQMBQLg+YQMjwIG+uQL6gJi+XsL6gJi+XsLuwKY+LILMAJy+FIMBQLg+YQM6gJi+XsLMAJy+FIM"],["mag",[0.134,0.134,0.134],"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gwAtAOYOgwBD/eYOMABD/X8OgwAtAOYOMABD/X8OMAAtAH8O1f8t/WkPi/8t/Q0Pff8Y/Q8P1f8t/WkPff8Y/Q8P0P8Y/XYPMAAtAH8OMABD/X8Orf9D/ZMOMAAtAH8Orf9D/ZMOrf8tAJMOrf8tAJMOrf9D/ZMOff9D/Q8Prf8tAJMOff9D/Q8Pff8tAA8PgwAtAOYOMAAtAH8OIQB8AKUOgwAtAOYOIQB8AKUOWgB8AOwOff8Y/Q8Prf8Y/ZMOrf/1/JMOff8Y/Q8Prf/1/JMOff/1/A8PdQAt/egOSgAt/VYPUwAY/WIPdQAt/egOUwAY/WIPgwAY/eYOi/8t/Q0Ptv8t/Z4Orf8Y/ZMOi/8t/Q0Prf8Y/ZMOff8Y/Q8PKwAt/YwOdQAt/egOgwAY/eYOKwAt/YwOgwAY/eYOMAAY/X8OSgAt/VYP1f8t/WkP0P8Y/XYPSgAt/VYP0P8Y/XYPUwAY/WIPtv8t/Z4OKwAt/YwOMAAY/X8Otv8t/Z4OMAAY/X8Orf8Y/ZMOUwD1/GIP0P/1/HYPff/1/A8Pff/1/A8Prf/1/JMOMAD1/H8OMAD1/H8OgwD1/OYOUwD1/GIPff/1/A8PMAD1/H8OUwD1/GIPMAAY/X8OgwAY/eYOgwD1/OYOMAAY/X8OgwD1/OYOMAD1/H8OUwAY/WIP0P8Y/XYP0P/1/HYPUwAY/WIP0P/1/HYPUwD1/GIPrf8Y/ZMOMAAY/X8OMAD1/H8Orf8Y/ZMOMAD1/H8Orf/1/JMOgwAY/eYOUwAY/WIPUwD1/GIPgwAY/eYOUwD1/GIPgwD1/OYO0P8Y/XYPff8Y/Q8Pff/1/A8P0P8Y/XYPff/1/A8P0P/1/HYPrf9D/ZMOMABD/X8OKwAt/YwOrf9D/ZMOKwAt/YwOtv8t/Z4OUwBD/WIP0P9D/XYP1f8t/WkPUwBD/WIP1f8t/WkPSgAt/VYPMABD/X8OgwBD/eYOdQAt/egOMABD/X8OdQAt/egOKwAt/YwOff9D/Q8Prf9D/ZMOtv8t/Z4Off9D/Q8Ptv8t/Z4Oi/8t/Q0PgwBD/eYOUwBD/WIPSgAt/VYPgwBD/eYOSgAt/VYPdQAt/egO0P9D/XYPff9D/Q8Pi/8t/Q0P0P9D/XYPi/8t/Q0P1f8t/WkPIQB8AKUOxv98ALMOxv8XAbMOIQB8AKUOxv8XAbMOIQAXAaUO0P8tAHYPUwAtAGIPOgB8AEIP0P8tAHYPOgB8AEIP3/98AFAPMAAtAH8Orf8tAJMOxv98ALMOMAAtAH8Oxv98ALMOIQB8AKUOff8tAA8P0P8tAHYP3/98AFAPff8tAA8P3/98AFAPpv98AAkPUwAtAGIPgwAtAOYOWgB8AOwOUwAtAGIPWgB8AOwOOgB8AEIPrf8tAJMOff8tAA8Ppv98AAkPrf8tAJMOpv98AAkPxv98ALMOxv8XAbMOpv8XAQkP3/8XAVAP3/8XAVAPOgAXAUIPWgAXAewOWgAXAewOIQAXAaUOxv8XAbMO3/8XAVAPWgAXAewOxv8XAbMOOgB8AEIPWgB8AOwOWgAXAewOOgB8AEIPWgAXAewOOgAXAUIPpv98AAkP3/98AFAP3/8XAVAPpv98AAkP3/8XAVAPpv8XAQkPxv98ALMOpv98AAkPpv8XAQkPxv98ALMOpv8XAQkPxv8XAbMOWgB8AOwOIQB8AKUOIQAXAaUOWgB8AOwOIQAXAaUOWgAXAewO3/98AFAPOgB8AEIPOgAXAUIP3/98AFAPOgAXAUIP3/8XAVAP2v8jAswOxf8jAgQP8f+hAv0O2v8jAswO8f+hAv0O9v+hAu4ONgANAT0PVAANAe0OVACfAe0ONgANAT0PVACfAe0ONgCfAT0PrP8NAQgP4f8NAUoP4f+fAUoPrP8NAQgP4f+fAUoPrP+fAQgPyv8NAbgOrP8NAQgPrP+fAQgPyv8NAbgOrP+fAQgPyv+fAbgOVAANAe0OHwANAasOHwCfAasOVAANAe0OHwCfAasOVACfAe0O4f8NAUoPNgANAT0PNgCfAT0P4f8NAUoPNgCfAT0P4f+fAUoPHwANAasOyv8NAbgOyv+fAbgOHwANAasOyv+fAbgOHwCfAasO9v+hAu4O8f+hAv0O+v+hAgkP+v+hAgkPCgChAgcPDwChAvgODwChAvgOBgChAuwO9v+hAu4O+v+hAgkPDwChAvgO9v+hAu4OOwAjAvEOFQAjAsMOBgChAuwOOwAjAvEOBgChAuwODwChAvgO6/8jAjIPJgAjAikPCgChAgcP6/8jAjIPCgChAgcP+v+hAgkPFQAjAsMO2v8jAswO9v+hAu4OFQAjAsMO9v+hAu4OBgChAuwOJgAjAikPOwAjAvEODwChAvgOJgAjAikPDwChAvgOCgChAgcPxf8jAgQP6/8jAjIP+v+hAgkPxf8jAgQP+v+hAgkP8f+hAv0OrP+fAQgP4f+fAUoP6/8jAjIPrP+fAQgP6/8jAjIPxf8jAgQPNgCfAT0PVACfAe0OOwAjAvEONgCfAT0POwAjAvEOJgAjAikPHwCfAasOyv+fAbgO2v8jAswOHwCfAasO2v8jAswOFQAjAsMO4f+fAUoPNgCfAT0PJgAjAikP4f+fAUoPJgAjAikP6/8jAjIPVACfAe0OHwCfAasOFQAjAsMOVACfAe0OFQAjAsMOOwAjAvEOyv+fAbgOrP+fAQgPxf8jAgQPyv+fAbgOxf8jAgQP2v8jAswOsgDd/NkOsgA2ANkOhwAWAFEPsgDd/NkOhwAWAFEPhwDd/FEPsgDd/NkOjADd/NkOjAA2ANkOsgDd/NkOjAA2ANkOsgA2ANkOsgA2ANkOjAA2ANkOagAWAFEPsgA2ANkOagAWAFEPhwAWAFEPhwDd/FEPhwAWAFEPagAWAFEPhwDd/FEPagAWAFEPagDd/FEPjAA2ANkOjADd/NkOagDd/FEPjAA2ANkOagDd/FEPagAWAFEPjADd/NkOsgDd/NkOhwDd/FEPjADd/NkOhwDd/FEPagDd/FEPTv82ANkOTv/d/NkOef/d/FEPTv82ANkOef/d/FEPef8WAFEPTv82ANkOdP82ANkOdP/d/NkOTv82ANkOdP/d/NkOTv/d/NkOdP82ANkOTv82ANkOef8WAFEPdP82ANkOef8WAFEPlv8WAFEPef8WAFEPef/d/FEPlv/d/FEPef8WAFEPlv/d/FEPlv8WAFEPdP/d/NkOdP82ANkOlv8WAFEPdP/d/NkOlv8WAFEPlv/d/FEPTv/d/NkOdP/d/NkOlv/d/FEPTv/d/NkOlv/d/FEPef/d/FEPSv/Z/DQISv+6AvEItgC6AvEISv/Z/DQItgC6AvEItgDZ/DQISv/Z/FUItgDZ/FUItgC6AhIJSv/Z/FUItgC6AhIJSv+6AhIJSv+6AvEISv+6AhIJtgC6AhIJSv+6AvEItgC6AhIJtgC6AvEItgDZ/DQItgDZ/FUISv/Z/FUItgDZ/DQISv/Z/FUISv/Z/DQISv/Z/DQISv/Z/FUISv+6AhIJSv/Z/DQISv+6AhIJSv+6AvEItgC6AvEItgC6AhIJtgDZ/FUItgC6AvEItgDZ/FUItgDZ/DQIgv8tAOINgv9D/eINnf9D/WMOgv8tAOINnf9D/WMOnf8tAGMOnf8tAGMOnf9D/WMOGwBD/Y0Onf8tAGMOGwBD/Y0OGwAtAI0OGwAtAI0OGwBD/Y0OfgBD/TQOGwAtAI0OfgBD/TQOfgAtADQOfgAtADQOfgBD/TQOYwBD/bINfgAtADQOYwBD/bINYwAtALINqP8t/VoOkP8t/eYNgv8Y/eINqP8t/VoOgv8Y/eINnf8Y/WMOYwAtALINYwBD/bIN5f9D/YkNYwAtALIN5f9D/YkN5f8tAIkN5f8tAIkN5f9D/YkNgv9D/eIN5f8tAIkNgv9D/eINgv8tAOINfgAtADQOYwAtALINRAB8AM4NfgAtADQORAB8AM4NVwB8ACcOgv8Y/eIN5f8Y/YkN5f/1/IkNgv8Y/eIN5f/1/IkNgv/1/OINcAAt/TAOGAAt/X8OGwAY/Y0OcAAt/TAOGwAY/Y0OfgAY/TQOkP8t/eYN6P8t/ZcN5f8Y/YkNkP8t/eYN5f8Y/YkNgv8Y/eINWAAt/bwNcAAt/TAOfgAY/TQOWAAt/bwNfgAY/TQOYwAY/bINGAAt/X8OqP8t/VoOnf8Y/WMOGAAt/X8Onf8Y/WMOGwAY/Y0O6P8t/ZcNWAAt/bwNYwAY/bIN6P8t/ZcNYwAY/bIN5f8Y/YkNGwD1/I0Onf/1/GMOgv/1/OINgv/1/OIN5f/1/IkNYwD1/LINYwD1/LINfgD1/DQOGwD1/I0Ogv/1/OINYwD1/LINGwD1/I0OYwAY/bINfgAY/TQOfgD1/DQOYwAY/bINfgD1/DQOYwD1/LINGwAY/Y0Onf8Y/WMOnf/1/GMOGwAY/Y0Onf/1/GMOGwD1/I0O5f8Y/YkNYwAY/bINYwD1/LIN5f8Y/YkNYwD1/LIN5f/1/IkNfgAY/TQOGwAY/Y0OGwD1/I0OfgAY/TQOGwD1/I0OfgD1/DQOnf8Y/WMOgv8Y/eINgv/1/OINnf8Y/WMOgv/1/OINnf/1/GMO5f9D/YkNYwBD/bINWAAt/bwN5f9D/YkNWAAt/bwN6P8t/ZcNGwBD/Y0Onf9D/WMOqP8t/VoOGwBD/Y0OqP8t/VoOGAAt/X8OYwBD/bINfgBD/TQOcAAt/TAOYwBD/bINcAAt/TAOWAAt/bwNgv9D/eIN5f9D/YkN6P8t/ZcNgv9D/eIN6P8t/ZcNkP8t/eYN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zv8jAu8My/8jAisN8v+hAhcNzv8jAu8M8v+hAhcN8/+hAggNRwANAT8NTAANAeoMTACfAeoMRwANAT8NTACfAeoMRwCfAT8NtP8NATcN+/8NAWYN+/+fAWYNtP8NATcN+/+fAWYNtP+fATcNuf8NAeEMtP8NATcNtP+fATcNuf8NAeEMtP+fATcNuf+fAeEMTAANAeoMBQANAbsMBQCfAbsMTAANAeoMBQCfAbsMTACfAeoM+/8NAWYNRwANAT8NRwCfAT8N+/8NAWYNRwCfAT8N+/+fAWYNBQANAbsMuf8NAeEMuf+fAeEMBQANAbsMuf+fAeEMBQCfAbsM8/+hAggN8v+hAhcN//+hAiAN//+hAiANDQChAhkNDgChAgkNDgChAgkNAQChAgEN8/+hAggN//+hAiANDgChAgkN8/+hAggNNQAjAvYMAwAjAtUMAQChAgENNQAjAvYMAQChAgENDgChAgkN/f8jAkwNMgAjAjENDQChAhkN/f8jAkwNDQChAhkN//+hAiANAwAjAtUMzv8jAu8M8/+hAggNAwAjAtUM8/+hAggNAQChAgENMgAjAjENNQAjAvYMDgChAgkNMgAjAjENDgChAgkNDQChAhkNy/8jAisN/f8jAkwN//+hAiANy/8jAisN//+hAiAN8v+hAhcNtP+fATcN+/+fAWYN/f8jAkwNtP+fATcN/f8jAkwNy/8jAisNRwCfAT8NTACfAeoMNQAjAvYMRwCfAT8NNQAjAvYMMgAjAjENBQCfAbsMuf+fAeEMzv8jAu8MBQCfAbsMzv8jAu8MAwAjAtUM+/+fAWYNRwCfAT8NMgAjAjEN+/+fAWYNMgAjAjEN/f8jAkwNTACfAeoMBQCfAbsMAwAjAtUMTACfAeoMAwAjAtUMNQAjAvYMuf+fAeEMtP+fATcNy/8jAisNuf+fAeEMy/8jAisNzv8jAu8M"],["body",[0.134,0.134,0.134],"1QD9+rIQlgD9+vEQav/9+vEQ1QD9+rIQav/9+vEQK//9+rIQ1QDN+7IQlgDN+/EQlgD9+vEQ1QDN+7IQlgD9+vEQ1QD9+rIQav/N+/EQav/9+vEQlgD9+vEQav/N+/EQlgD9+vEQlgDN+/EQav83/PEQK/83/LIQ1QA3/LIQav83/PEQ1QA3/LIQlgA3/PEQav9z/fEQav8K/fEQlgAK/fEQav9z/fEQlgAK/fEQlgBz/fEQav+g/PEQav83/PEQlgA3/PEQav+g/PEQlgA3/PEQlgCg/PEQlgDL/SsQlgDU/XQQlgD9+nQQlgD9+nQQlgD9+s8PlgDL/c8PlgDL/SsQlgD9+nQQlgDL/c8PlgB8AiEQav98AiEQav98As8PlgB8AiEQav98As8PlgB8As8Pav8U/nQQav/U/XQQK//d/bIQK//d/bIQK//7AbIQav/7AXQQav8U/nQQK//d/bIQav/7AXQQ1QBz/bIQlgBz/fEQlgAK/fEQ1QBz/bIQlgAK/fEQ1QAK/bIQ1QCg/LIQlgCg/PEQlgA3/PEQ1QCg/LIQlgA3/PEQ1QA3/LIQK//9+rIQav/9+vEQav/N+/EQK//9+rIQav/N+/EQK//N+7IQK/83/LIQav83/PEQav+g/PEQK/83/LIQav+g/PEQK/+g/LIQK/8K/bIQav8K/fEQav9z/fEQK/8K/bIQav9z/fEQK/9z/bIQav/N+/EQlgDN+/EQ1QDN+7IQav/N+/EQ1QDN+7IQK//N+7IQav+g/PEQlgCg/PEQ1QCg/LIQav+g/PEQ1QCg/LIQK/+g/LIQav8K/fEQK/8K/bIQ1QAK/bIQav8K/fEQ1QAK/bIQlgAK/fEQav9z/fEQlgBz/fEQ1QBz/bIQav9z/fEQ1QBz/bIQK/9z/bIQ1QAK/bIQK/8K/bIQK/+g/LIQ1QAK/bIQK/+g/LIQ1QCg/LIQ1QA3/LIQK/83/LIQK//N+7IQ1QA3/LIQK//N+7IQ1QDN+7IQ1QDd/bIQK//d/bIQK/9z/bIQ1QDd/bIQK/9z/bIQ1QBz/bIQ1QDd/bIQlgDd/fEQav/d/fEQ1QDd/bIQav/d/fEQK//d/bIQ1QBG/rIQlgBG/vEQlgDd/fEQ1QBG/rIQlgDd/fEQ1QDd/bIQav9G/vEQav/d/fEQlgDd/fEQav9G/vEQlgDd/fEQlgBG/vEQav+w/vEQK/+w/rIQ1QCw/rIQav+w/vEQ1QCw/rIQlgCw/vEQav/s//EQav+D//EQlgCD//EQav/s//EQlgCD//EQlgDs//EQav8Z//EQav+w/vEQlgCw/vEQav8Z//EQlgCw/vEQlgAZ//EQ1QDs/7IQlgDs//EQlgCD//EQ1QDs/7IQlgCD//EQ1QCD/7IQ1QAZ/7IQlgAZ//EQlgCw/vEQ1QAZ/7IQlgCw/vEQ1QCw/rIQK//d/bIQav/d/fEQav9G/vEQK//d/bIQav9G/vEQK/9G/rIQK/+w/rIQav+w/vEQav8Z//EQK/+w/rIQav8Z//EQK/8Z/7IQK/+D/7IQav+D//EQav/s//EQK/+D/7IQav/s//EQK//s/7IQav9G/vEQlgBG/vEQ1QBG/rIQav9G/vEQ1QBG/rIQK/9G/rIQav8Z//EQlgAZ//EQ1QAZ/7IQav8Z//EQ1QAZ/7IQK/8Z/7IQav+D//EQK/+D/7IQ1QCD/7IQav+D//EQ1QCD/7IQlgCD//EQav/s//EQlgDs//EQ1QDs/7IQav/s//EQ1QDs/7IQK//s/7IQ1QCD/7IQK/+D/7IQK/8Z/7IQ1QCD/7IQK/8Z/7IQ1QAZ/7IQ1QCw/rIQK/+w/rIQK/9G/rIQ1QCw/rIQK/9G/rIQ1QBG/rIQ1QBWALIQK/9WALIQK//s/7IQ1QBWALIQK//s/7IQ1QDs/7IQ1QBWALIQlgBWAPEQav9WAPEQ1QBWALIQav9WAPEQK/9WALIQ1QC/ALIQlgC/APEQlgBWAPEQ1QC/ALIQlgBWAPEQ1QBWALIQav+/APEQav9WAPEQlgBWAPEQav+/APEQlgBWAPEQlgC/APEQav8oAfEQK/8oAbIQ1QAoAbIQav8oAfEQ1QAoAbIQlgAoAfEQav9lAvEQav/7AfEQlgD7AfEQav9lAvEQlgD7AfEQlgBlAvEQav+SAfEQav8oAfEQlgAoAfEQav+SAfEQlgAoAfEQlgCSAfEQ1QBlArIQlgBlAvEQlgD7AfEQ1QBlArIQlgD7AfEQ1QD7AbIQ1QCSAbIQlgCSAfEQlgAoAfEQ1QCSAbIQlgAoAfEQ1QAoAbIQK/9WALIQav9WAPEQav+/APEQK/9WALIQav+/APEQK/+/ALIQK/8oAbIQav8oAfEQav+SAfEQK/8oAbIQav+SAfEQK/+SAbIQK//7AbIQav/7AfEQav9lAvEQK//7AbIQav9lAvEQK/9lArIQav+/APEQlgC/APEQ1QC/ALIQav+/APEQ1QC/ALIQK/+/ALIQav+SAfEQlgCSAfEQ1QCSAbIQav+SAfEQ1QCSAbIQK/+SAbIQav/7AfEQK//7AbIQ1QD7AbIQav/7AfEQ1QD7AbIQlgD7AfEQav9lAvEQlgBlAvEQ1QBlArIQav9lAvEQ1QBlArIQK/9lArIQ1QD7AbIQK//7AbIQK/+SAbIQ1QD7AbIQK/+SAbIQ1QCSAbIQ1QAoAbIQK/8oAbIQK/+/ALIQ1QAoAbIQK/+/ALIQ1QC/ALIQ1QDOArIQK//OArIQK/9lArIQ1QDOArIQK/9lArIQ1QBlArIQ1QDOArIQlgDOAvEQav/OAvEQ1QDOArIQav/OAvEQK//OArIQ1QA4A7IQlgA4A/EQlgDOAvEQ1QA4A7IQlgDOAvEQ1QDOArIQav84A/EQav/OAvEQlgDOAvEQav84A/EQlgDOAvEQlgA4A/EQav+hA/EQK/+hA7IQ1QChA7IQav+hA/EQ1QChA7IQlgChA/EQav/eBPEQav90BPEQlgB0BPEQav/eBPEQlgB0BPEQlgDeBPEQav8LBPEQav+hA/EQlgChA/EQav8LBPEQlgChA/EQlgALBPEQ1QDeBLIQlgDeBPEQlgB0BPEQ1QDeBLIQlgB0BPEQ1QB0BLIQ1QALBLIQlgALBPEQlgChA/EQ1QALBLIQlgChA/EQ1QChA7IQK//OArIQav/OAvEQav84A/EQK//OArIQav84A/EQK/84A7IQK/+hA7IQav+hA/EQav8LBPEQK/+hA7IQav8LBPEQK/8LBLIQK/90BLIQav90BPEQav/eBPEQK/90BLIQav/eBPEQK//eBLIQav84A/EQlgA4A/EQ1QA4A7IQav84A/EQ1QA4A7IQK/84A7IQav8LBPEQlgALBPEQ1QALBLIQav8LBPEQ1QALBLIQK/8LBLIQav90BPEQK/90BLIQ1QB0BLIQav90BPEQ1QB0BLIQlgB0BPEQav/eBPEQlgDeBPEQ1QDeBLIQav/eBPEQ1QDeBLIQK//eBLIQ1QB0BLIQK/90BLIQK/8LBLIQ1QB0BLIQK/8LBLIQ1QALBLIQ1QChA7IQK/+hA7IQK/84A7IQ1QChA7IQK/84A7IQ1QA4A7IQ1QBHBbIQK/9HBbIQK//eBLIQ1QBHBbIQK//eBLIQ1QDeBLIQ1QBHBbIQlgBHBfEQav9HBfEQ1QBHBbIQav9HBfEQK/9HBbIQ1QCxBbIQlgCxBfEQlgBHBfEQ1QCxBbIQlgBHBfEQ1QBHBbIQav+xBfEQav9HBfEQlgBHBfEQav+xBfEQlgBHBfEQlgCxBfEQav8aBvEQK/8aBrIQ1QAaBrIQav8aBvEQ1QAaBrIQlgAaBvEQav/L/SsQlgDL/SsQlgDL/c8Pav/L/SsQlgDL/c8Pav/L/c8Pav+EBvEQav8aBvEQlgAaBvEQav+EBvEQlgAaBvEQlgCEBvEQlgD7AXQQlgDtBnQQ1QDtBrIQlgD7AXQQ1QDtBrIQ1QD7AbIQav98AiEQav+OBiEQav+OBs8Pav98AiEQav+OBs8Pav98As8Pav/7AXQQK//7AbIQK//tBrIQav/7AXQQK//tBrIQav/tBnQQav/9+s8Pav/9+nQQav/U/XQQav/L/SsQav/L/c8Pav/9+s8Pav/U/XQQav/L/SsQav/9+s8P1QCEBrIQlgCEBvEQlgAaBvEQ1QCEBrIQlgAaBvEQ1QAaBrIQK/9HBbIQav9HBfEQav+xBfEQK/9HBbIQav+xBfEQK/+xBbIQK/8aBrIQav8aBvEQav+EBvEQK/8aBrIQav+EBvEQK/+EBrIQav+xBfEQlgCxBfEQ1QCxBbIQav+xBfEQ1QCxBbIQK/+xBbIQav+EBvEQlgCEBvEQ1QCEBrIQav+EBvEQ1QCEBrIQK/+EBrIQ1QDtBrIQK//tBrIQK/+EBrIQ1QDtBrIQK/+EBrIQ1QCEBrIQ1QAaBrIQK/8aBrIQK/+xBbIQ1QAaBrIQK/+xBbIQ1QCxBbIQlgDtBnQQav/tBnQQK//tBrIQlgDtBnQQK//tBrIQ1QDtBrIQav/9+nQQlgD9+nQQ1QD9+rIQav/9+nQQ1QD9+rIQK//9+rIQlgD9+nQQlgDU/XQQ1QDd/bIQlgD9+nQQ1QDd/bIQ1QD9+rIQlgD9+nQQav/9+nQQav/9+s8PlgD9+nQQav/9+s8PlgD9+s8PlgAU/nQQav8U/nQQav/7AXQQlgAU/nQQav/7AXQQlgD7AXQQav+OBiEQlgCOBiEQlgCOBs8Pav+OBiEQlgCOBs8Pav+OBs8PlgCOBiEQlgB8AiEQlgB8As8PlgCOBiEQlgB8As8PlgCOBs8Pav/9+nQQK//9+rIQK//d/bIQav/9+nQQK//d/bIQav/U/XQQlgDtBnQQlgD7AXQQlgB8AiEQlgDtBnQQlgB8AiEQlgCOBiEQav/tBnQQlgDtBnQQlgCOBiEQav/tBnQQlgCOBiEQav+OBiEQav/7AXQQav/tBnQQav+OBiEQav/7AXQQav+OBiEQav98AiEQlgD7AXQQav/7AXQQav98AiEQlgD7AXQQav98AiEQlgB8AiEQlgDL/SsQlgAU/nQQlgDU/XQQav8U/nQQav/L/SsQav/U/XQQav8U/nQQlgAU/nQQlgDL/SsQav8U/nQQlgDL/SsQav/L/SsQ1QDd/bIQlgDU/XQQlgAU/nQQlgAU/nQQlgD7AXQQ1QD7AbIQlgAU/nQQ1QD7AbIQ1QDd/bIQ"],["body",[0.134,0.134,0.134],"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j/8wBTMRcQAwBTMRcQAwBa8Qj/8wBTMRcQAwBa8Qj/8wBa8Qj/8wBUgSj//wA0gScQDwA0gSj/8wBUgScQDwA0gScQAwBUgScQDwAzMRcQDwA0gSj//wA0gScQDwAzMRj//wA0gSj//wAzMRj/8wBTMRj/8wBUgScQAwBUgSj/8wBTMRcQAwBUgScQAwBTMRj//wAzMRj//wA0gSj/8wBUgSj//wAzMRj/8wBUgSj/8wBTMRdgFWBScTAABWBZ0UAADHA50UdgFWBScTAADHA50UdgHHAycTdgHHAycTAADHA50Uiv7HAycTdgHHAycTiv7HAycTAADHA7IRAADHA7IRiv7HAycTiv5WBScTAADHA7IRiv5WBScTAABWBbIRAABWBbIRiv5WBScTAABWBZ0UAABWBbIRAABWBZ0UdgFWBScTdgHHAycTAADHA7IRAABWBbIRdgHHAycTAABWBbIRdgFWBScTiv7HAycTAADHA50UAABWBZ0Uiv7HAycTAABWBZ0Uiv5WBScTMv/f+zMRMv8V/TMRMv8V/a8QMv/f+zMRMv8V/a8QMv/f+68QcQAV/TMRzgAV/TMRzgAV/a8QcQAV/TMRzgAV/a8QcQAV/a8QzgAV/TMRzgDf+zMRzgDf+68QzgAV/TMRzgDf+68QzgAV/a8Qj//f+zMRMv/f+zMRMv/f+68Qj//f+zMRMv/f+68Qj//f+68QcQAV/TMRcQDf+zMRzgDf+zMRcQAV/TMRzgDf+zMRzgAV/TMRj/8V/a8Qj//f+68QMv/f+68Qj/8V/a8QMv/f+68QMv8V/a8QzgAV/a8QzgDf+68QcQDf+68QzgAV/a8QcQDf+68QcQAV/a8QcQAV/a8QcQDf+68Qj//f+68QcQAV/a8Qj//f+68Qj/8V/a8QMv8V/TMRMv/f+zMRj//f+zMRMv8V/TMRj//f+zMRj/8V/TMRcQAV/TMRcQAV/UgScQDf+0gScQAV/TMRcQDf+0gScQDf+zMRzgDf+zMRcQDf+zMRcQDf+68QzgDf+zMRcQDf+68QzgDf+68QcQDf+zMRj//f+zMRj//f+68QcQDf+zMRj//f+68QcQDf+68QMv8V/TMRj/8V/TMRj/8V/a8QMv8V/TMRj/8V/a8QMv8V/a8Qj/8V/TMRcQAV/TMRcQAV/a8Qj/8V/TMRcQAV/a8Qj/8V/a8Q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dwD1AF8UdwD1ANUUmwC/ANUUdwD1AF8UmwC/ANUUmwC/AF8UmwC/AF8UmwC/ANUUqAB+ANUUmwC/AF8UqAB+ANUUqAB+AF8UqAB+AF8UqAB+ANUUmwA+ANUUqAB+AF8UmwA+ANUUmwA+AF8UmwA+AF8UmwA+ANUUdwAHANUUmwA+AF8UdwAHANUUdwAHAF8Uif8HANUUwP/j/9UUAADW/9UUAADW/9UUQADj/9UUdwAHANUUdwAHANUUmwA+ANUUqAB+ANUUqAB+ANUUmwC/ANUUdwD1ANUUdwD1ANUUQAAaAdUUAAAnAdUUAAAnAdUUwP8aAdUUif/1ANUUif/1ANUUZf+/ANUUWP9+ANUUWP9+ANUUZf8+ANUUif8HANUUif8HANUUAADW/9UUdwAHANUUdwAHANUUqAB+ANUUdwD1ANUUdwD1ANUUAAAnAdUUif/1ANUUif/1ANUUWP9+ANUUif8HANUUif8HANUUdwAHANUUdwD1ANUUdwD1ANUUif/1ANUUif8HANUUdwAHAF8UdwAHANUUQADj/9UUdwAHAF8UQADj/9UUQADj/18UQADj/18UQADj/9UUAADW/9UUQADj/18UAADW/9UUAADW/18UQADj/18UAADW/18UwP/j/18UwP/j/18Uif8HAF8UZf8+AF8UZf8+AF8UWP9+AF8UZf+/AF8UZf+/AF8Uif/1AF8UwP8aAV8UwP8aAV8UAAAnAV8UQAAaAV8UQAAaAV8UdwD1AF8UmwC/AF8UmwC/AF8UqAB+AF8UmwA+AF8UmwA+AF8UdwAHAF8UQADj/18UQADj/18UwP/j/18UZf8+AF8UZf8+AF8UZf+/AF8UwP8aAV8UwP8aAV8UQAAaAV8UmwC/AF8UmwC/AF8UmwA+AF8UQADj/18UQADj/18UZf8+AF8UwP8aAV8UwP8aAV8UmwC/AF8UQADj/18UdQBI/z0UdQCoAT0UjP+oAT0UdQBI/z0UjP+oAT0UjP9I/z0UjP9I/z0UjP+oAT0U5/6oAZkTjP9I/z0U5/6oAZkT5/5I/5kT5/5I/5kT5/6oAZkT5/6oAbAS5/5I/5kT5/6oAbAS5/5I/7AS5/5I/7AS5/6oAbASi/+oAQsS5/5I/7ASi/+oAQsSi/9I/wsSi/9I/wsSi/+oAQsSdACoAQsSi/9I/wsSdACoAQsSdABI/wsSdABI/wsSdACoAQsSGQGoAbASdABI/wsSGQGoAbASGQFI/7AS5/6oAZkTjP+oAT0UdQCoAT0UdQCoAT0UGQGoAZgTGQGoAbASGQGoAbASdACoAQsSi/+oAQsSi/+oAQsS5/6oAbAS5/6oAZkT5/6oAZkTdQCoAT0UGQGoAbASGQGoAbASi/+oAQsS5/6oAZkTGQFI/7ASGQGoAbASGQGoAZgTGQFI/7ASGQGoAZgTGQFI/5gTGQFI/5gTGQGoAZgTdQCoAT0UGQFI/5gTdQCoAT0UdQBI/z0UGQFI/5gTdQBI/z0UjP9I/z0UjP9I/z0U5/5I/5kT5/5I/7AS5/5I/7ASi/9I/wsSdABI/wsSdABI/wsSGQFI/7ASGQFI/5gTGQFI/5gTjP9I/z0U5/5I/7AS5/5I/7ASdABI/wsSGQFI/5gTAADM/8MUAADM/+QUvP/a/+QUAADM/8MUvP/a/+QUvP/a/8MUvP/a/8MUvP/a/+QUgv8AAOQUvP/a/8MUgv8AAOQUgv8AAMMUgv8AAMMUgv8AAOQUW/86AOQUgv8AAMMUW/86AOQUW/86AMMUW/86AMMUW/86AOQUTv9+AOQUW/86AMMUTv9+AOQUTv9+AMMUTv9+AMMUTv9+AOQUW//CAOQUTv9+AMMUW//CAOQUW//CAMMUW//CAMMUW//CAOQUgv/8AOQUW//CAMMUgv/8AOQUgv/8AMMUgv/8AMMUgv/8AOQUvP8jAeQUgv/8AMMUvP8jAeQUvP8jAcMUvP8jAcMUvP8jAeQUAAAwAeQUvP8jAcMUAAAwAeQUAAAwAcMUAAAwAcMUAAAwAeQURAAjAeQUAAAwAcMURAAjAeQURAAjAcMURAAjAcMURAAjAeQUfgD8AOQURAAjAcMUfgD8AOQUfgD8AMMUfgD8AMMUfgD8AOQUpQDCAOQUfgD8AMMUpQDCAOQUpQDCAMMUpQDCAMMUpQDCAOQUsgB+AOQUpQDCAMMUsgB+AOQUsgB+AMMUsgB+AMMUsgB+AOQUpQA6AOQUsgB+AMMUpQA6AOQUpQA6AMMUpQA6AMMUpQA6AOQUfgAAAOQUpQA6AMMUfgAAAOQUfgAAAMMUgv8AAOQUvP/a/+QUAADM/+QUAADM/+QURADa/+QUfgAAAOQUfgAAAOQUpQA6AOQUsgB+AOQUsgB+AOQUpQDCAOQUfgD8AOQUfgD8AOQURAAjAeQUAAAwAeQUAAAwAeQUvP8jAeQUgv/8AOQUgv/8AOQUW//CAOQUTv9+AOQUTv9+AOQUW/86AOQUgv8AAOQUgv8AAOQUAADM/+QUfgAAAOQUfgAAAOQUsgB+AOQUfgD8AOQUfgD8AOQUAAAwAeQUgv/8AOQUgv/8AOQUTv9+AOQUgv8AAOQUgv8AAOQUfgAAAOQUfgD8AOQUfgD8AOQUgv/8AOQUgv8AAOQUfgAAAMMUfgAAAOQURADa/+QUfgAAAMMURADa/+QURADa/8MURADa/8MURADa/+QUAADM/+QURADa/8MUAADM/+QUAADM/8MURADa/8MUAADM/8MUvP/a/8MUvP/a/8MUgv8AAMMUW/86AMMUW/86AMMUTv9+AMMUW//CAMMUW//CAMMUgv/8AMMUvP8jAcMUvP8jAcMUAAAwAcMURAAjAcMURAAjAcMUfgD8AMMUpQDCAMMUpQDCAMMUsgB+AMMUpQA6AMMUpQA6AMMUfgAAAMMURADa/8MURADa/8MUvP/a/8MUW/86AMMUW/86AMMUW//CAMMUvP8jAcMUvP8jAcMURAAjAcMUpQDCAMMUpQDCAMMUpQA6AMMURADa/8MURADa/8MUW/86AMMUvP8jAcMUvP8jAcMUpQDCAMMURADa/8MU"],["body",[0.499,0.499,0.499],"rv7RDHIUSf/RDNkUAADRDP4UAADRDP4UtwDRDNkUUgHRDHIUUgHRDHIUugHRDNYT3wHRDB8T3wHRDB8TugHRDGgSUgHRDM0RUgHRDM0RtwDRDGURAADRDEARAADRDEARSf/RDGURrv7RDM0Rrv7RDM0RRv7RDGgSIf7RDB8TIf7RDB8TRv7RDNYTrv7RDHIUrv7RDHIUAADRDP4UUgHRDHIUUgHRDHIU3wHRDB8TUgHRDM0RUgHRDM0RAADRDEARrv7RDM0Rrv7RDM0RIf7RDB8Trv7RDHIUrv7RDHIUUgHRDHIUUgHRDM0RUgHRDM0Rrv7RDM0Rrv7RDHIUAACR9HUUff+R9FsUDv+R9BEUDv+R9BEUxP6R9KITqv6R9B8Tqv6R9B8TxP6R9JwSDv+R9C0SDv+R9C0Sff+R9OMRAACR9MkRAACR9MkRgwCR9OMR8gCR9C0S8gCR9C0SPAGR9JwSVgGR9B8TVgGR9B8TPAGR9KIT8gCR9BEU8gCR9BEUgwCR9FsUAACR9HUUAACR9HUUDv+R9BEUqv6R9B8Tqv6R9B8TDv+R9C0SAACR9MkRAACR9MkR8gCR9C0SVgGR9B8TVgGR9B8T8gCR9BEUAACR9HUUAACR9HUUqv6R9B8TAACR9MkRAACR9MkRVgGR9B8TAACR9HUU"],["body",[0.537,0.479,0.377],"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JAEwFA4OJAEMFQ4OIgFSFS4OIgF2Fi4OIQHTFy4OGAH4GgwPGAH4GgwPJAEwFA4OIgFSFS4OIgFSFS4OIgF2Fi4OGAH4GgwP2f7rE7ENJwHrE7ENJgEwFNEN2f7rE7ENJgEwFNEN2v4wFNEN3P72GLENJAH2GLENIwE8GdEN3P72GLENIwE8GdEN3f48GdENJAEMFQ4O3P4MFQ4O3v5SFS4OJAEMFQ4O3v5SFS4OIgFSFS4OIQHTFy4O3/7TFy4O4P72GC4OIQHTFy4O4P72GC4OIAH2GC4OIgGNFw4O3v6NFw4O3/7TFy4OIgGNFw4O3/7TFy4OIQHTFy4O2v4MFdENJgEMFdENJgFSFbEN2v4MFdENJgFSFbEN2v5SFbEN3P6NF9ENJAGNF9ENJQHTF7EN3P6NF9ENJQHTF7EN2/7TF7EN2v5SFbENJgFSFbENJgF2FrEN2v5SFbENJgF2FrEN2v52FrEN2/7TF7ENJQHTF7ENJAH2GLEN2/7TF7ENJAH2GLEN3P72GLENIgF2Fi4O3v52Fi4O3f67Fg4OIgF2Fi4O3f67Fg4OIwG7Fg4OJAGNF9EN3P6NF9EN3v6NFw4OJAGNF9EN3v6NFw4OIgGNFw4O2v4wFNENJgEwFNENJAEwFA4O2v4wFNENJAEwFA4O3P4wFA4OIwHrEy4O3f7rEy4O3P4wFA4OIwHrEy4O3P4wFA4OJAEwFA4O2f6BEtENJwGBEtENKAHHErEN2f6BEtENKAHHErEN2P7HErEN"],["body",[0.134,0.134,0.134],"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"],["body",[0.134,0.134,0.134],"zv/m+CcJx/+a+KsJOQCa+KsJzv/m+CcJOQCa+KsJMgDm+CcJOQCa+KsJx/+a+KsJx/+d+FAKOQCa+KsJx/+d+FAKOQCd+FAKOQCd+FAKx/+d+FAKx/8B+eQKOQCd+FAKx/8B+eQKOQAB+eQKOQAB+eQKx/8B+eQKx/8P+TQLOQAB+eQKx/8P+TQLOQAP+TQLzv8H+UQJMgAH+UQJOQDQ+LgJzv8H+UQJOQDQ+LgJx//Q+LgJOQDQ+LgJOQDS+D8Kx//S+D8KOQDQ+LgJx//S+D8Kx//Q+LgJOQDS+D8KOQAr+cAKx/8r+cAKOQDS+D8Kx/8r+cAKx//S+D8KOQAr+cAKOQDZ+SYLx//Z+SYLOQAr+cAKx//Z+SYLx/8r+cAKOQCa+KsJOQDQ+LgJMgAH+UQJOQCa+KsJMgAH+UQJMgDm+CcJMgDm+CcJMgAH+UQJzv8H+UQJMgDm+CcJzv8H+UQJzv/m+CcJx/8B+eQKx/8r+cAKx//Z+SYLx/8B+eQKx//Z+SYLx/8P+TQLzv/m+CcJzv8H+UQJx//Q+LgJzv/m+CcJx//Q+LgJx/+a+KsJx/+d+FAKx//S+D8Kx/8r+cAKx/+d+FAKx/8r+cAKx/8B+eQKx/+a+KsJx//Q+LgJx//S+D8Kx/+a+KsJx//S+D8Kx/+d+FAKOQAP+TQLOQDZ+SYLOQAr+cAKOQAP+TQLOQAr+cAKOQAB+eQKOQAB+eQKOQAr+cAKOQDS+D8KOQAB+eQKOQDS+D8KOQCd+FAKOQCd+FAKOQDS+D8KOQDQ+LgJOQCd+FAKOQDQ+LgJOQCa+KsJ"],["body",[0.134,0.134,0.134],"Wf8i+BsJWf/k97sJkgDk97sJWf8i+BsJkgDk97sJkgAi+BsJWf/P+8wJWf/P+5AKkgDP+5AKWf/P+8wJkgDP+5AKkgDP+8wJWf/E+OEIWf8i+BsJkgAi+BsJWf/E+OEIkgAi+BsJkgDE+OEIkgBj+6kKkgCx+kcLWf+x+kcLkgBj+6kKWf+x+kcLWf9j+6kKkgCa96wJkgCa95AKWf+a95AKkgCa96wJWf+a95AKWf+a96wJkgDP+5AKWf/P+5AKWf9j/EcLkgDP+5AKWf9j/EcLkgBj/EcLWf+3+JcIkgC3+JcIkgDt9+QIWf+3+JcIkgDt9+QIWf/t9+QIWf/t9+QIkgDt9+QIkgCa96wJWf/t9+QIkgCa96wJWf+a96wJkgCx+qYIWf+x+qYIWf97+/8IkgCx+qYIWf97+/8IkgB7+/8IkgB7+/8IWf97+/8IWf/P+8wJkgB7+/8IWf/P+8wJkgDP+8wJWf+3+JcIWf+x+qYIkgCx+qYIWf+3+JcIkgCx+qYIkgC3+JcIWf+a95AKkgCa95AKkgBL9xILWf+a95AKkgBL9xILWf9L9xILkgDk97sJWf/k97sJWf8H+JkKkgDk97sJWf8H+JkKkgAH+JkKWf+F+9oJkgCF+9oJkgBj+6kKWf+F+9oJkgBj+6kKWf9j+6kKkgCh+u8IkgBF+zQJWf9F+zQJkgCh+u8IWf9F+zQJWf+h+u8IkgBF+zQJkgCF+9oJWf+F+9oJkgBF+zQJWf+F+9oJWf9F+zQJWf/E+OEIkgDE+OEIkgCh+u8IWf/E+OEIkgCh+u8IWf+h+u8IWf8H+JkKWf+v+DkLkgCv+DkLWf8H+JkKkgCv+DkLkgAH+JkKkgC3+JcIkgDE+OEIkgAi+BsJkgC3+JcIkgAi+BsJkgDt9+QIWf+a95AKWf8H+JkKWf/k97sJWf+a95AKWf/k97sJWf+a96wJWf9L9xILWf+v+DkLWf8H+JkKWf9L9xILWf8H+JkKWf+a95AKkgDP+5AKkgBj+6kKkgCF+9oJkgDP+5AKkgCF+9oJkgDP+8wJkgDP+8wJkgCF+9oJkgBF+zQJkgDP+8wJkgBF+zQJkgB7+/8IkgCa95AKkgAH+JkKkgCv+DkLkgCa95AKkgCv+DkLkgBL9xILWf+a96wJWf/k97sJWf8i+BsJWf+a96wJWf8i+BsJWf/t9+QIWf/P+8wJWf+F+9oJWf9j+6kKWf/P+8wJWf9j+6kKWf/P+5AKWf97+/8IWf9F+zQJWf+F+9oJWf97+/8IWf+F+9oJWf/P+8wJkgDt9+QIkgAi+BsJkgDk97sJkgDt9+QIkgDk97sJkgCa96wJkgBj/EcLkgCx+kcLkgBj+6kKkgBj/EcLkgBj+6kKkgDP+5AKWf/P+5AKWf9j+6kKWf+x+kcLWf/P+5AKWf+x+kcLWf9j/EcLWf+3+JcIWf/E+OEIWf+h+u8IWf+3+JcIWf+h+u8IWf+x+qYIkgB7+/8IkgBF+zQJkgCh+u8IkgB7+/8IkgCh+u8IkgCx+qYIWf/t9+QIWf8i+BsJWf/E+OEIWf/t9+QIWf/E+OEIWf+3+JcIkgCx+qYIkgCh+u8IkgDE+OEIkgCx+qYIkgDE+OEIkgC3+JcIkgCa96wJkgDk97sJkgAH+JkKkgCa96wJkgAH+JkKkgCa95AKWf+x+qYIWf+h+u8IWf9F+zQJWf+x+qYIWf9F+zQJWf97+/8I"],["body",[0.134,0.134,0.134],"Nf9OFMoLav9QFIsLav/nE4cLNf9OFMoLav/nE4cLNf/kE8YLywBOFMoLlgBQFIsLav9QFIsLywBOFMoLav9QFIsLNf9OFMoLav/nE4cLav9QFIsLlgBQFIsLav/nE4cLlgBQFIsLlgDnE4cLav/nE4cLlgDnE4cLywDkE8YLav/nE4cLywDkE8YLNf/kE8YLywB7E8ELNf97E8ELNf/kE8YLywB7E8ELNf/kE8YLywDkE8YLywDkE8YLlgDnE4cLlgBQFIsLywDkE8YLlgBQFIsLywBOFMoLywAIE7wLlgC/EnoLlgB+E4MLywAIE7wLlgB+E4MLywB7E8ELav9+E4MLNf97E8ELywB7E8ELav9+E4MLywB7E8ELlgB+E4MLav+/EnoLav9+E4MLlgB+E4MLav+/EnoLlgB+E4MLlgC/EnoLNf97E8ELav9+E4MLav+/EnoLNf97E8ELav+/EnoLNf8IE7wLywBOFMoLNf9OFMoLNf+3FM8LywBOFMoLNf+3FM8LywC3FM8LywC3FM8LlgC6FJALlgAjFZQLywC3FM8LlgAjFZQLywAhFdMLav+6FJALlgC6FJALywC3FM8Lav+6FJALywC3FM8LNf+3FM8LNf8hFdMLav8jFZQLav+6FJALNf8hFdMLav+6FJALNf+3FM8Lav+6FJALav8jFZQLlgAjFZQLav+6FJALlgAjFZQLlgC6FJALav8jFZQLNf8hFdMLywAhFdMLav8jFZQLywAhFdMLlgAjFZQLywAhFdMLNf8hFdMLNf+KFdgLywAhFdMLNf+KFdgLywCKFdgLNf/zFdwLav/2FZ0Lav+NFZkLNf/zFdwLav+NFZkLNf+KFdgLav+NFZkLlgCNFZkLywCKFdgLav+NFZkLywCKFdgLNf+KFdgLywCKFdgLlgCNFZkLlgD2FZ0LywCKFdgLlgD2FZ0LywDzFdwLav+NFZkLav/2FZ0LlgD2FZ0Lav+NFZkLlgD2FZ0LlgCNFZkLav/2FZ0LNf/zFdwLywDzFdwLav/2FZ0LywDzFdwLlgD2FZ0LywDzFdwLNf/zFdwLNf9dFuALywDzFdwLNf9dFuALywBdFuALav9fFqILlgBfFqILywBdFuALav9fFqILywBdFuALNf9dFuALywBdFuALlgBfFqILlgCrF7ALywBdFuALlgCrF7ALywBcF+sLlgCmFy0MlgC6EvgLywAIE7wLlgCmFy0MywAIE7wLywBcF+sLlgCmFy0Mav+mFy0Mav+kF2wMlgCmFy0Mav+kF2wMlgCkF2wMav+mFy0MNf9cF+sLNf8IE7wLav+mFy0MNf8IE7wLav+6EvgLNf9cF+sLav+rF7ALav9fFqILNf9cF+sLav9fFqILNf9dFuALav9fFqILav+rF7ALlgCrF7ALav9fFqILlgCrF7ALlgBfFqILav+mFy0MlgCmFy0MlgCrF7ALav+mFy0MlgCrF7ALav+rF7ALNf8IE7wLav+/EnoLav+6EvgLywAIE7wLlgC6EvgLlgC/EnoLlgCrF7ALlgCmFy0MywBcF+sLNf9cF+sLav+mFy0Mav+rF7ALav/LEXALlgDLEXALlgDEESwMav/LEXALlgDEESwMav/EESwMlgC/EnoLlgC6EvgLlgDEESwMlgC/EnoLlgDEESwMlgDLEXALav+/EnoLlgC/EnoLlgDLEXALav+/EnoLlgDLEXALav/LEXALav+6EvgLav+/EnoLav/LEXALav+6EvgLav/LEXALav/EESwMav+mFy0Mav+6EvgLav/EESwMav+mFy0Mav/EESwMav+kF2wMlgC6EvgLlgCmFy0MlgCkF2wMlgC6EvgLlgCkF2wMlgDEESwM"],["body",[0.268,0.268,0.268],"ZQA2F74LYwDCFrkLYwDDFpwLZQA2F74LYwDDFpwLZQA3F6ALYwDCFrkL/v+KFrYL/v+LFpkLYwDCFrkL/v+LFpkLYwDDFpwL/v+KFrYLmv/GFrkLmv/HFpwL/v+KFrYLmv/HFpwL/v+LFpkLmv/GFrkLnf85F74Lnf87F6ELmv/GFrkLnf87F6ELmv/HFpwLZQA3F6ALYwDDFpwL/v+LFpkL/v+LFpkLmv/HFpwLnf87F6ELnf87F6ELAgBzF6MLZQA3F6AL/v+LFpkLnf87F6ELZQA3F6ALnf85F74LAgBxF8ALAgBzF6MLnf85F74LAgBzF6MLnf87F6ELAgBxF8ALZQA2F74LZQA3F6ALAgBxF8ALZQA3F6ALAgBzF6MLcgAeE5ELTgCwEo0LTgCxEnALcgAeE5ELTgCxEnALcgAfE3QLTgCwEo0L3f+XEowL3f+YEm8LTgCwEo0L3f+YEm8LTgCxEnAL3f+XEowLj//tEpALj//uEnIL3f+XEowLj//uEnIL3f+YEm8Lj//tEpALsv9bE5QLsv9dE3cLj//tEpALsv9dE3cLj//uEnILcgAfE3QLTgCxEnAL3f+YEm8L3f+YEm8Lj//uEnILsv9dE3cLsv9dE3cLJAB1E3gLcgAfE3QL3f+YEm8Lsv9dE3cLcgAfE3QLsv9bE5QLJAB0E5ULJAB1E3gLsv9bE5QLJAB1E3gLsv9dE3cLJAB0E5ULcgAeE5ELcgAfE3QLJAB0E5ULcgAfE3QLJAB1E3gL"]];

let glassTex = null;
function scopeGlassTexture() {
  if (glassTex) return glassTex;
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d');
  const ring = (inner, stops) => {
    const gr = g.createRadialGradient(256, 256, inner, 256, 256, 256);
    stops.forEach(([o, col]) => gr.addColorStop(o, col));
    g.fillStyle = gr;
    g.fillRect(0, 0, 512, 512);
  };
  ring(150, [[0, 'rgba(0,0,0,0)'], [0.6, 'rgba(0,0,0,0.25)'], [0.86, 'rgba(0,0,0,0.9)'], [1, '#000']]);
  const glint = g.createLinearGradient(60, 40, 300, 300);
  glint.addColorStop(0, 'rgba(120,190,255,0.28)');
  glint.addColorStop(0.45, 'rgba(120,190,255,0)');
  g.fillStyle = glint;
  g.beginPath(); g.arc(256, 256, 236, 0, 7); g.fill();
  const line = (x1, y1, x2, y2, w) => { g.lineWidth = w; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
  g.strokeStyle = '#07090c';
  line(24, 256, 488, 256, 2.5); line(256, 24, 256, 488, 2.5);
  line(24, 256, 150, 256, 11); line(362, 256, 488, 256, 11); line(256, 362, 256, 488, 11);
  for (let i = 1; i <= 8; i++) {
    const d = i * 12, w = i % 2 ? 5 : 10;
    line(256 - d, 256 - w, 256 - d, 256 + w, 2);
    line(256 + d, 256 - w, 256 + d, 256 + w, 2);
    line(256 - w, 256 + d, 256 + w, 256 + d, 2);
  }
  g.fillStyle = '#07090c';
  g.font = 'bold 17px sans-serif';
  ['2', '4', '6', '8'].forEach((n, i) => g.fillText(n, 270, 286 + i * 24));
  g.fillStyle = '#ff3b30';
  g.beginPath(); g.arc(256, 256, 4, 0, 7); g.fill();
  glassTex = new window.THREE.CanvasTexture(c);
  return glassTex;
}

function createShapedStock(mat) {
  const THREE = window.THREE;
  const pts = [[0.07, 0.014], [0.17, -0.012], [0.24, 0.002], [0.47, -0.006], [0.48, -0.108], [0.40, -0.098], [0.23, -0.06], [0.175, -0.082], [0.13, -0.076], [0.115, -0.03], [0.07, -0.022]];
  const shape = new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(z, y)));
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.028, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.006, bevelSegments: 4 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.y = -Math.PI / 2;
  mesh.position.x = 0.014;
  return mesh;
}

function addTrigger(group, mat, z, y) {
  const THREE = window.THREE;
  const guard = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.0035, 8, 24, Math.PI), mat);
  guard.rotation.set(Math.PI, Math.PI / 2, 0);
  guard.position.set(0, y, z);
  const trigger = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.026, 0.006), mat);
  trigger.position.set(0, y - 0.008, z);
  trigger.rotation.x = 0.35;
  group.add(guard, trigger);
}


function loadSaigaGltfModel() {
  return new Promise((resolve) => {
    if (saigaGltfRoot) { resolve(saigaGltfRoot); return; }
    if (!window.THREE || !window.THREE.GLTFLoader) { resolve(null); return; }
    if (saigaGltfLoading) { saigaGltfLoading.then(resolve); return; }
    saigaGltfLoading = new Promise((res) => {
      try {
        const bin = Uint8Array.from(atob(SAIGA_GLB_B64), (c) => c.charCodeAt(0));
        const loader = new THREE.GLTFLoader();
        loader.parse(bin.buffer, '', (gltf) => {
          const root = gltf.scene || gltf.scenes[0];
          // glTF Y-up: Blender +Y (ствол) → -Z, Blender +Z (вгору) → +Y
          root.updateMatrixWorld(true);
          const box = new THREE.Box3().setFromObject(root);
          const size = new THREE.Vector3();
          const center = new THREE.Vector3();
          box.getSize(size);
          box.getCenter(center);
          root.position.sub(center);
          // Довжина зброї під FPS
          const targetLen = 0.7;
          const longest = Math.max(size.x, size.y, size.z) || 1;
          root.scale.setScalar(targetLen / longest);
          root.updateMatrixWorld(true);
          // Переконатися що ствол уздовж Z
          const box2 = new THREE.Box3().setFromObject(root);
          const size2 = new THREE.Vector3();
          box2.getSize(size2);
          if (size2.y > size2.z && size2.y > size2.x) {
            root.rotation.x = -Math.PI / 2;
          }
          root.updateMatrixWorld(true);
          const box3 = new THREE.Box3().setFromObject(root);
          const c3 = new THREE.Vector3();
          box3.getCenter(c3);
          root.position.sub(c3);
          // Ствол має дивитися в -Z (від камери вперед)
          const b4 = new THREE.Box3().setFromObject(root);
          if (b4.max.z > -b4.min.z) {
            root.rotation.y += Math.PI;
            root.updateMatrixWorld(true);
            const c4 = new THREE.Vector3();
            new THREE.Box3().setFromObject(root).getCenter(c4);
            root.position.sub(c4);
          }
          root.traverse((o) => {
            if (o.isMesh) {
              o.castShadow = true;
              o.receiveShadow = true;
              if (o.material) {
                if ('metalness' in o.material) o.material.metalness = Math.max(o.material.metalness || 0, 0.3);
                if ('roughness' in o.material) o.material.roughness = Math.min(o.material.roughness ?? 0.5, 0.6);
              }
            }
          });
          saigaGltfRoot = root;
          res(root);
        }, (err) => {
          console.warn('Saiga GLB parse error', err);
          res(null);
        });
      } catch (e) {
        console.warn('Saiga load failed', e);
        res(null);
      }
    });
    saigaGltfLoading.then(resolve);
  });
}

function buildFirstPersonWeaponMesh(weaponId) {
  if (!useThreeJS || !window.THREE) return;
  const THREE = window.THREE;
  if (weaponRig && currentWeaponMesh) {
    weaponRig.remove(currentWeaponMesh);
  }
  animatedParts = {};

  const root = new THREE.Group();
  const gunGroup = new THREE.Group();
  const upg = state.upgrades[weaponId] || { skin: 'classic', scope: false, suppressor: false };
  const skin = SKINS[upg.skin] || SKINS.classic;

  const woodMat = new THREE.MeshStandardMaterial({
    map: upg.skin === 'camo' ? procTextures.camo : procTextures.walnut,
    color: skin.bodyColor,
    roughness: 0.42,
    metalness: 0.14
  });
  const darkWoodMat = new THREE.MeshStandardMaterial({ map: procTextures.walnut || null, color: 0x3b2212, roughness: 0.56 });
  const polymerMat = new THREE.MeshStandardMaterial({
    map: upg.skin === 'camo' ? procTextures.camo : null,
    color: upg.skin === 'classic' ? 0x1c2026 : skin.bodyColor,
    roughness: 0.56,
    metalness: 0.24
  });
  const bakeliteMat = new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.44 });
  const metalMat = new THREE.MeshStandardMaterial({ color: skin.metalColor, roughness: 0.22, metalness: 0.88 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.14, metalness: 0.95 });
  const psoGreyMat = new THREE.MeshStandardMaterial({ color: 0x526071, roughness: 0.34, metalness: 0.74 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.22, metalness: 0.9 });
  const redShellMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.36 });
  const rubberMat = new THREE.MeshStandardMaterial({ color: 0x15171b, roughness: 0.86 });

  const rightHand = createTacticalArmFPS('right');
  const leftHand = createTacticalArmFPS('left');
  animatedParts.gunGroup = gunGroup;
  animatedParts.rightHand = rightHand;
  animatedParts.leftHand = leftHand;

  const weaponModel = (WEAPONS[weaponId] && WEAPONS[weaponId].model) || weaponId;

  if (weaponId === 'remington700' || weaponModel === 'bolt') {
    const K = 0.061;
    // вісь прицілу моделі (z = 4.895) лягає на лінію прицілювання y = 0.088
    const toY = (z) => (z - 4.895) * K + 0.088;
    const body = new THREE.Group();
    const boltGroup = new THREE.Group();
    boltGroup.position.set(0, toY(3.855), 0.04);
    const magGroup = new THREE.Group();
    magGroup.position.y = -0.024;
    REM_PARTS.forEach(([kind, c, data]) => {
      const raw = new Int16Array(Uint8Array.from(atob(data), (q) => q.charCodeAt(0)).buffer);
      const out = new Float32Array(raw.length);
      for (let v = 0; v < raw.length; v += 3) {
        out[v] = raw[v] / 1000 * K;
        out[v + 1] = toY(raw[v + 2] / 1000);
        out[v + 2] = -raw[v + 1] / 1000 * K - 0.003;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(out, 3));
      geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: new THREE.Color(c[0], c[1], c[2]), roughness: 0.45, metalness: c[0] > 0.4 ? 0.1 : 0.5, side: THREE.DoubleSide, flatShading: true }));
      mesh.castShadow = true;
      if (kind === 'bolt') { mesh.position.set(0, -boltGroup.position.y, -boltGroup.position.z); boltGroup.add(mesh); }
      else if (kind === 'mag') { mesh.position.y = 0.024; magGroup.add(mesh); }
      else body.add(mesh);
    });
    const cartridge = new THREE.Mesh(new THREE.CylinderGeometry(0.0075, 0.0075, 0.068, 12), brassMat);
    cartridge.rotation.x = Math.PI / 2;
    cartridge.visible = false;
    // лінза оптики з картинкою та сіткою в окулярі моделі
    const scope = new THREE.Group();
    const target = ensureScopeTarget();
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.0212, 48), new THREE.MeshBasicMaterial({ map: target ? target.texture : null, toneMapped: false, side: THREE.DoubleSide }));
    lens.position.set(0, 0.088, 0.178);
    const reticle = new THREE.Mesh(new THREE.CircleGeometry(0.0212, 48), new THREE.MeshBasicMaterial({ map: scopeGlassTexture(), transparent: true, depthWrite: false, toneMapped: false }));
    reticle.position.set(0, 0.088, 0.1785);
    const eyeRing = new THREE.Mesh(new THREE.TorusGeometry(0.0222, 0.0016, 12, 56), new THREE.MeshStandardMaterial({ color: 0x0b0d10, roughness: 0.35, metalness: 0.7 }));
    eyeRing.position.set(0, 0.088, 0.1786);
    scope.add(lens, reticle, eyeRing);
    upg.scope = true;
    gunGroup.add(body, boltGroup, magGroup, cartridge, scope);
    animatedParts.scopeGroup = scope;
    animatedParts.pipLensMesh = lens;
    animatedParts.bolt = boltGroup;
    animatedParts.cartridge = cartridge;
    animatedParts.reloadStyle = 'bolt';
    animatedParts.rightRest = { x: 0.022, y: -0.056, z: 0.135, rx: 0.14, ry: 0, rz: 0 };
    animatedParts.leftRest = { x: -0.024, y: -0.03, z: -0.22, rx: 0.04, ry: 0.1, rz: -0.16 };
  } else if (weaponId === 'izh27') {
    const hingeGroup = new THREE.Group();
    hingeGroup.position.set(0, 0.008, -0.055);
    const lever = new THREE.Group();
    lever.position.set(0, 0, -0.012);
    const muzzle = new THREE.Vector3(0, 0.064, -0.79);
    const tilted = (parent, offset) => {
      const w = new THREE.Group();
      w.position.copy(muzzle).sub(offset);
      w.rotation.x = 0.017;
      const inner = new THREE.Group();
      inner.position.copy(muzzle).negate();
      w.add(inner);
      parent.add(w);
      return inner;
    };
    const fixed = tilted(gunGroup, new THREE.Vector3());
    const moving = tilted(hingeGroup, hingeGroup.position);
    const shellsGroup = new THREE.Group();
    shellsGroup.visible = false;
    const shellMeshes = [];
    TOZ_PARTS.forEach(([kind, pos, uv]) => {
      if (kind === 'shell') {
        [0.025, -0.006].forEach((y) => {
          const unit = new THREE.Group();
          const m = tozMesh(pos, uv, kind);
          m.scale.setScalar(1.32);
          m.position.set(0, y, -0.017);
          const brass = new THREE.MeshStandardMaterial({ color: 0xe3b23c, metalness: 0.85, roughness: 0.25, emissive: 0x3a2a05 });
          const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.0123, 0.0123, 0.003, 32), brass);
          flange.rotation.x = Math.PI / 2;
          flange.position.set(0, y, 0.0145);
          const primer = new THREE.Mesh(new THREE.CircleGeometry(0.004, 18), new THREE.MeshStandardMaterial({ color: 0x9aa0a6, metalness: 0.9, roughness: 0.3 }));
          primer.position.set(0, y, 0.0162);
          unit.add(m, flange, primer);
          shellsGroup.add(unit);
          shellMeshes.push(unit);
        });
        return;
      }
      const m = tozMesh(pos, uv, kind);
      m.position.set(0, 0.064 - 0.88 * 0.065, -0.07);
      if (kind === 'barrel' || kind === 'forend') moving.add(m);
      else if (kind === 'lever') { m.position.z += 0.012; lever.add(m); }
      else fixed.add(m);
    });
    fixed.add(lever);
    const bead = new THREE.Mesh(new THREE.SphereGeometry(0.0034, 10, 10), new THREE.MeshBasicMaterial({ color: 0xf5b521 }));
    bead.position.set(0, 0.064, -0.782);
    gunGroup.add(bead);
    const bore = new THREE.MeshBasicMaterial({ color: 0x020202 });
    [0.025, -0.006].forEach((y) => {
      const hole = new THREE.Mesh(new THREE.CircleGeometry(0.0122, 32), bore);
      hole.position.set(0, y, 0.0115);
      hingeGroup.add(hole);
    });
    const pinch = createPinchHand();
    pinch.visible = false;
    hingeGroup.add(shellsGroup, pinch);
    gunGroup.add(hingeGroup);
    if (upg.scope) addAlignedPipScope(gunGroup, metalMat, chromeMat, 0.088, -0.02, 0.26, 0.027, 0.037);
    animatedParts.hinge = hingeGroup;
    animatedParts.topLever = lever;
    animatedParts.rib = bead;
    animatedParts.pinch = pinch;
    animatedParts.shells = shellsGroup;
    animatedParts.shellMeshes = shellMeshes;
    animatedParts.reloadStyle = 'break';
    animatedParts.rightRest = { x: 0.018, y: -0.052, z: 0.12, rx: 0.14, ry: 0, rz: 0 };
    animatedParts.leftRest = { x: -0.022, y: -0.035, z: -0.22, rx: 0.04, ry: 0.1, rz: -0.16 };
  } else if (weaponId === 'mossberg500') {
    // Округлий приклад і повністю округла циліндрична ствольна коробка Mossberg 500
    const stock = createRoundedStockMesh(0.36, 0.088, 0.05, woodMat);
    stock.position.set(0, -0.034, 0.27);
    stock.rotation.x = 0.12;
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.025, 0.082, 16), woodMat);
    grip.position.set(0, -0.034, 0.11);
    grip.rotation.x = -0.34;

    const receiver = new THREE.Mesh(new THREE.CylinderGeometry(0.031, 0.033, 0.24, 24), metalMat);
    receiver.rotation.x = Math.PI / 2;
    receiver.scale.set(0.84, 1.08, 1);
    receiver.position.set(0, 0.008, 0.02);

    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.0135, 0.0155, 0.68, 24), metalMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.028, -0.42);

    const heatShield = new THREE.Mesh(new THREE.CylinderGeometry(0.0175, 0.0175, 0.44, 22, 1, true, -Math.PI * 0.45, Math.PI * 0.9), chromeMat);
    heatShield.rotation.x = Math.PI / 2;
    heatShield.position.set(0, 0.028, -0.35);

    // Прицільні пристосування Mossberg 500: тонке кільце Ghost Ring ззаду + латунна мушка спереду
    const rearGhostRing = new THREE.Mesh(new THREE.TorusGeometry(0.0085, 0.0016, 10, 22), chromeMat);
    rearGhostRing.position.set(0, 0.047, 0.06);
    const frontRamp = new THREE.Mesh(new THREE.CylinderGeometry(0.0025, 0.0045, 0.012, 10), metalMat);
    frontRamp.position.set(0, 0.043, -0.73);
    const frontBead = new THREE.Mesh(new THREE.SphereGeometry(0.0034, 10, 10), brassMat);
    frontBead.position.set(0, 0.049, -0.73);

    const magTube = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.58, 18), chromeMat);
    magTube.rotation.x = Math.PI / 2;
    magTube.position.set(0, 0.001, -0.37);

    const pumpGroup = new THREE.Group();
    pumpGroup.position.set(0, 0.001, -0.34);
    const pumpBody = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.22, 20), polymerMat);
    pumpBody.rotation.x = Math.PI / 2;
    pumpGroup.add(pumpBody);
    for (let r = -3; r <= 3; r++) {
      const rib = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.0024, 8, 18), rubberMat);
      rib.position.z = r * 0.025;
      pumpGroup.add(rib);
    }
    const loadShell = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.06, 14), redShellMat);
    loadShell.rotation.x = Math.PI / 2;
    loadShell.position.set(0, -0.046, 0.02);
    loadShell.visible = false;

    gunGroup.add(stock, grip, receiver, barrel, heatShield, rearGhostRing, frontRamp, frontBead, magTube, pumpGroup, loadShell);
    if (upg.scope) addAlignedPipScope(gunGroup, metalMat, chromeMat, 0.088, -0.02, 0.26, 0.027, 0.037);

    animatedParts.pump = pumpGroup;
    animatedParts.loadShell = loadShell;
    animatedParts.reloadStyle = 'pump';
    animatedParts.rightRest = { x: 0.022, y: -0.048, z: 0.13, rx: 0.15, ry: 0, rz: 0 };
    animatedParts.leftRest = { x: -0.02, y: -0.024, z: -0.34, rx: 0.04, ry: 0.08, rz: -0.15 };
  } else if (weaponId === 'benelliM2' || weaponModel === 'semi_shotgun') {
    const stock = createRoundedStockMesh(0.34, 0.082, 0.048, polymerMat);
    stock.position.set(0, -0.032, 0.26);
    stock.rotation.x = 0.1;
    const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.07, 0.22), polymerMat);
    receiver.position.set(0, 0.01, 0.02);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.015, 0.72, 22), metalMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.03, -0.4);
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.004, 0.7), chromeMat);
    rib.position.set(0, 0.045, -0.38);
    const bead = new THREE.Mesh(new THREE.SphereGeometry(0.0035, 10, 10), brassMat);
    bead.position.set(0, 0.05, -0.72);
    const forend = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.26, 18), polymerMat);
    forend.rotation.x = Math.PI / 2;
    forend.position.set(0, -0.005, -0.22);
    const magTube = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.55, 16), chromeMat);
    magTube.rotation.x = Math.PI / 2;
    magTube.position.set(0, -0.002, -0.32);
    gunGroup.add(stock, receiver, barrel, rib, bead, forend, magTube);
    addTrigger(gunGroup, metalMat, 0.06, -0.032);
    if (upg.scope) addAlignedPipScope(gunGroup, metalMat, chromeMat, 0.088, -0.02, 0.26, 0.027, 0.037);
    animatedParts.reloadStyle = 'pump';
    animatedParts.rightRest = { x: 0.022, y: -0.048, z: 0.12, rx: 0.14, ry: 0, rz: 0 };
    animatedParts.leftRest = { x: -0.02, y: -0.024, z: -0.28, rx: 0.04, ry: 0.08, rz: -0.15 };
  } else if (weaponId === 'marlin1895' || weaponModel === 'lever') {
    const stock = createShapedStock(woodMat);
    const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.055, 0.2), metalMat);
    receiver.position.set(0, 0.012, 0.02);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.016, 0.62, 22), metalMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.028, -0.4);
    const tubeMag = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.5, 16), chromeMat);
    tubeMag.rotation.x = Math.PI / 2;
    tubeMag.position.set(0, 0.002, -0.3);
    const lever = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.008, 10, 20, Math.PI * 1.15), metalMat);
    lever.rotation.y = Math.PI / 2;
    lever.position.set(0, -0.04, 0.05);
    const rearSight = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.012, 0.008), metalMat);
    rearSight.position.set(0, 0.045, 0.04);
    const frontSight = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.012, 0.004), metalMat);
    frontSight.position.set(0, 0.045, -0.68);
    gunGroup.add(stock, receiver, barrel, tubeMag, lever, rearSight, frontSight);
    addTrigger(gunGroup, metalMat, 0.05, -0.03);
    if (upg.scope) addAlignedPipScope(gunGroup, metalMat, chromeMat, 0.088, -0.02, 0.3, 0.03, 0.036);
    animatedParts.lever = lever;
    animatedParts.reloadStyle = 'bolt';
    animatedParts.rightRest = { x: 0.022, y: -0.05, z: 0.13, rx: 0.14, ry: 0, rz: 0 };
    animatedParts.leftRest = { x: -0.022, y: -0.026, z: -0.22, rx: 0.04, ry: 0.1, rz: -0.16 };
  

} else if (weaponId === 'saiga12' || weaponModel === 'saiga') {
    // GLB Сайга-12: без decorateWeapon-артефактів, анімація магазина/затвора, приціл = біла точка
    const K = 0.2;
    const bytes = (b) => Uint8Array.from(atob(b), (c) => c.charCodeAt(0)).buffer;
    // верх мушки й цілика = 0.07, центр = x 0
    const place = (o) => { o.scale.setScalar(K); o.position.set(0.019 * K, 0.07 - 1.054 * K, 0.13 - 0.45 * K); };
    const body = new THREE.Group();
    const magInner = new THREE.Group();
    const boltInner = new THREE.Group();
    SAIGA_PARTS.forEach(([part, mat, pos, ind]) => {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(Array.from(new Int16Array(bytes(pos)), (v) => v / 1000), 3));
      geo.setIndex(new THREE.BufferAttribute(new Uint16Array(bytes(ind)), 1));
      const flat = geo.toNonIndexed();
      flat.computeVertexNormals();
      const c = SAIGA_COLORS[mat];
      const mesh = new THREE.Mesh(flat, new THREE.MeshStandardMaterial({ color: new THREE.Color(c[0], c[1], c[2]), roughness: 0.45, metalness: 0.5, side: THREE.DoubleSide }));
      mesh.castShadow = true;
      (part === 'mag' ? magInner : part === 'bolt' ? boltInner : body).add(mesh);
    });
    const steel = new THREE.MeshStandardMaterial({ color: 0x14161a, roughness: 0.5, metalness: 0.6 });
    const gold = new THREE.MeshBasicMaterial({ color: 0xf5b521 });
    const sight = (x, y, z, w, h, mat) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.02), mat);
      m.position.set(x, y, z);
      body.add(m);
    };
    [-0.042, 0.042].forEach((dx) => sight(-0.019 + dx, 1.032, -0.6, 0.034, 0.044, steel));
    sight(-0.019, 1.03, -1.78, 0.016, 0.03, steel);
    sight(-0.019, 1.047, -1.775, 0.016, 0.014, gold);
    [body, magInner, boltInner].forEach(place);
    magInner.position.y += 0.024;
    boltInner.position.z += 0.02;
    const magGroup = new THREE.Group();
    magGroup.position.y = -0.024;
    magGroup.add(magInner);
    const boltGroup = new THREE.Group();
    boltGroup.position.z = -0.02;
    boltGroup.add(boltInner);
    const bright = new THREE.MeshStandardMaterial({ color: 0xb9c0c8, roughness: 0.25, metalness: 0.9 });
    const port = new THREE.Mesh(new THREE.BoxGeometry(0.002, 0.02, 0.13), new THREE.MeshBasicMaterial({ color: 0x050505 }));
    port.position.set(0.019, 0.03, 0.045);
    const carrier = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.017, 0.055), bright);
    carrier.position.set(0.021, 0.03, 0.04);
    const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.006, 0.028, 10), bright);
    knob.rotation.z = Math.PI / 2;
    knob.position.set(0.035, 0.03, 0.025);
    gunGroup.add(body, magGroup, boltGroup);
    // верхній набій у магазині
    const round = new THREE.Group();
    const hull = new THREE.Mesh(new THREE.CylinderGeometry(0.0105, 0.0105, 0.05, 20), new THREE.MeshStandardMaterial({ color: 0xc8231a, roughness: 0.4, emissive: 0x2a0502 }));
    const head = new THREE.Mesh(new THREE.CylinderGeometry(0.0112, 0.0112, 0.014, 20), new THREE.MeshStandardMaterial({ color: 0xe3b23c, metalness: 0.85, roughness: 0.25 }));
    head.position.y = -0.031;
    round.add(hull, head);
    round.rotation.x = -Math.PI / 2;
    round.position.set(0, 0.012, -0.04);
    magGroup.add(round);
    animatedParts.magRound = round;

    animatedParts.magazine = magGroup;
    animatedParts.bolt = boltGroup;
    animatedParts.boltRestZ = -0.02;
    animatedParts.reloadStyle = 'saiga';
    animatedParts.ironOnly = true;
    animatedParts.rightRest = { x: 0.016, y: -0.062, z: 0.135, rx: 0.14, ry: 0, rz: 0 };
    animatedParts.leftRest = { x: -0.026, y: -0.032, z: -0.2, rx: 0.04, ry: 0.1, rz: -0.16 };
  } else if (weaponId === 'ar15' || weaponModel === 'ar15') {
    // AR-15 Carbine + EOTech-подібний голографічний приціл
    const bufferTube = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.22, 16), metalMat);
    bufferTube.rotation.x = Math.PI / 2;
    bufferTube.position.set(0, 0.018, 0.23);
    const stock = createRoundedStockMesh(0.18, 0.086, 0.048, polymerMat);
    stock.position.set(0, -0.006, 0.3);
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.023, 0.092, 14), polymerMat);
    grip.position.set(0, -0.05, 0.1);
    grip.rotation.x = -0.36;
    const lower = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.05, 0.2), metalMat);
    lower.position.set(0, -0.002, 0.02);
    const upper = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.04, 0.22), metalMat);
    upper.position.set(0, 0.03, -0.02);
    // Picatinny rail
    for (let i = 0; i < 9; i++) {
      const slot = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.006, 0.012), chromeMat);
      slot.position.set(0, 0.052, 0.06 - i * 0.028);
      gunGroup.add(slot);
    }
    const handguard = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.26, 20), metalMat);
    handguard.rotation.x = Math.PI / 2;
    handguard.position.set(0, 0.02, -0.28);
    // Вентиляційні прорізи на цівці
    for (let i = 0; i < 5; i++) {
      const vent = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.018, 0.03), rubberMat);
      vent.position.set(0.027, 0.02, -0.18 - i * 0.04);
      gunGroup.add(vent);
      const ventL = vent.clone();
      ventL.position.x = -0.027;
      gunGroup.add(ventL);
    }
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.012, 0.36, 16), metalMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.022, -0.5);
    const gasBlock = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.024, 0.03), metalMat);
    gasBlock.position.set(0, 0.038, -0.42);
    const flashHider = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.012, 0.055, 12), chromeMat);
    flashHider.rotation.x = Math.PI / 2;
    flashHider.position.set(0, 0.022, -0.68);

    // Затворна рама + charging handle
    const carrierGroup = new THREE.Group();
    carrierGroup.position.set(0, 0.036, 0.02);
    const bcg = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.016, 0.09), chromeMat);
    const ch = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.008, 0.02), metalMat);
    ch.position.set(0, 0.01, 0.05);
    carrierGroup.add(bcg, ch);

    const magGroup = new THREE.Group();
    magGroup.position.set(0, -0.02, -0.06);
    const pmag = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.19, 0.07), polymerMat);
    pmag.position.set(0, -0.09, -0.01);
    pmag.rotation.x = -0.12;
    const magBase = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.018, 0.072), rubberMat);
    magBase.position.set(0, -0.185, -0.02);
    magGroup.add(pmag, magBase);

    // EOTech-style голографічний приціл
    const holoGroup = new THREE.Group();
    holoGroup.position.set(0, 0.072, -0.02);
    const holoBase = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.018, 0.08), metalMat);
    holoBase.position.set(0, -0.004, 0);
    const holoHood = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.02), metalMat);
    holoHood.position.set(0, 0.02, 0.03);
    const holoWindow = new THREE.Mesh(
      new THREE.PlaneGeometry(0.032, 0.028),
      new THREE.MeshBasicMaterial({ color: 0x0a1a12, transparent: true, opacity: 0.55, side: THREE.DoubleSide })
    );
    holoWindow.position.set(0, 0.022, 0.041);
    // Червона точка / кільце
    const reticleRing = new THREE.Mesh(
      new THREE.RingGeometry(0.004, 0.0055, 20),
      new THREE.MeshBasicMaterial({ color: 0xff2a2a, transparent: true, opacity: 0.95, side: THREE.DoubleSide })
    );
    reticleRing.position.set(0, 0.022, 0.042);
    const reticleDot = new THREE.Mesh(
      new THREE.CircleGeometry(0.0012, 12),
      new THREE.MeshBasicMaterial({ color: 0xff4444, side: THREE.DoubleSide })
    );
    reticleDot.position.set(0, 0.022, 0.043);
    const holoRear = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.028, 0.04), metalMat);
    holoRear.position.set(0, 0.016, -0.03);
    holoGroup.add(holoBase, holoHood, holoWindow, reticleRing, reticleDot, holoRear);

    gunGroup.add(bufferTube, stock, grip, lower, upper, handguard, barrel, gasBlock, flashHider, carrierGroup, magGroup, holoGroup);
    addTrigger(gunGroup, metalMat, 0.06, -0.032);

    animatedParts.magazine = magGroup;
    animatedParts.bolt = carrierGroup;
    animatedParts.boltRestZ = 0.02;
    animatedParts.holoGroup = holoGroup;
    animatedParts.reloadStyle = 'mag';
    animatedParts.rightRest = { x: 0.02, y: -0.05, z: 0.1, rx: 0.14, ry: 0, rz: 0 };
    animatedParts.leftRest = { x: -0.024, y: -0.022, z: -0.26, rx: 0.04, ry: 0.1, rz: -0.16 };
  } else if (weaponId === 'mathewsV3X') {
    const bowGroup = new THREE.Group();
    bowGroup.position.set(-0.08, 0.02, -0.28);
    const riserMain = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.02, 0.58, 16), woodMat);
    const riserBridge = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.46, 14), metalMat);
    riserBridge.position.set(0, 0, -0.038);
    const stabilizer = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.013, 0.26, 14), rubberMat);
    stabilizer.rotation.x = Math.PI / 2;
    stabilizer.position.set(0, -0.14, -0.15);
    const sightRing = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.0038, 10, 22), metalMat);
    sightRing.position.set(0.04, 0.055, -0.04);
    const sightPin = new THREE.Mesh(new THREE.SphereGeometry(0.0032, 8, 8), redShellMat);
    sightPin.position.set(0.04, 0.055, -0.04);

    const topLimb = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.26, 0.016), metalMat);
    topLimb.position.set(0, 0.36, 0.052);
    topLimb.rotation.x = -0.48;
    const botLimb = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.26, 0.016), metalMat);
    botLimb.position.set(0, -0.36, 0.052);
    botLimb.rotation.x = 0.48;
    const topCam = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.016, 22), chromeMat);
    topCam.rotation.z = Math.PI / 2;
    topCam.position.set(0, 0.46, 0.135);
    const botCam = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.016, 22), chromeMat);
    botCam.rotation.z = Math.PI / 2;
    botCam.position.set(0, -0.46, 0.135);
    const stringTop = new THREE.Mesh(new THREE.CylinderGeometry(0.0024, 0.0024, 0.47, 8), brassMat);
    stringTop.position.set(0, 0.235, 0.145);
    const stringBot = new THREE.Mesh(new THREE.CylinderGeometry(0.0024, 0.0024, 0.47, 8), brassMat);
    stringBot.position.set(0, -0.235, 0.145);

    const arrowGroup = new THREE.Group();
    arrowGroup.position.set(0.024, 0.03, -0.14);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.0046, 0.0046, 0.78, 10), rubberMat);
    shaft.rotation.x = Math.PI / 2;
    const broadhead = new THREE.Mesh(new THREE.ConeGeometry(0.015, 0.052, 3), chromeMat);
    broadhead.rotation.x = -Math.PI / 2;
    broadhead.position.z = -0.4;
    const fletch1 = new THREE.Mesh(new THREE.BoxGeometry(0.0022, 0.024, 0.065), redShellMat);
    fletch1.position.set(0, 0.011, 0.33);
    const fletch2 = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.0022, 0.065), redShellMat);
    fletch2.position.set(0, 0, 0.33);
    arrowGroup.add(shaft, broadhead, fletch1, fletch2);

    bowGroup.add(riserMain, riserBridge, stabilizer, sightRing, sightPin, topLimb, botLimb, topCam, botCam, stringTop, stringBot, arrowGroup);
    gunGroup.add(bowGroup);

    animatedParts.topCam = topCam;
    animatedParts.botCam = botCam;
    animatedParts.stringTop = stringTop;
    animatedParts.stringBot = stringBot;
    animatedParts.arrow = arrowGroup;
    animatedParts.reloadStyle = 'bow';
    animatedParts.leftRest = { x: -0.085, y: 0.01, z: -0.27, rx: 0, ry: 0.05, rz: -0.12 };
    animatedParts.rightRest = { x: -0.055, y: 0.02, z: -0.11, rx: 0.05, ry: -0.15, rz: 0.25 };
  } else if (weaponId === 'tenpoint505') {
    const stock = createRoundedStockMesh(0.7, 0.084, 0.052, polymerMat);
    stock.position.set(0, -0.014, 0.06);
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.02, 0.58, 16), chromeMat);
    rail.rotation.x = Math.PI / 2;
    rail.position.set(0, 0.032, -0.16);
    const stirrup = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.0075, 10, 20, Math.PI), metalMat);
    stirrup.rotation.x = Math.PI / 2;
    stirrup.position.set(0, 0.025, -0.46);
    const limbL = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.026, 0.022), metalMat);
    limbL.position.set(-0.16, 0.028, -0.24);
    limbL.rotation.y = 0.42;
    const limbR = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.026, 0.022), metalMat);
    limbR.position.set(0.16, 0.028, -0.24);
    limbR.rotation.y = -0.42;
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0055, 0.5, 10), brassMat);
    bolt.rotation.x = Math.PI / 2;
    bolt.position.set(0, 0.045, -0.18);

    gunGroup.add(stock, rail, stirrup, limbL, limbR, bolt);
    if (upg.scope) addAlignedPipScope(gunGroup, metalMat, chromeMat, 0.088, -0.02, 0.26, 0.027, 0.037);
    animatedParts.arrow = bolt;
    animatedParts.reloadStyle = 'crossbow';
    animatedParts.rightRest = { x: 0.022, y: -0.048, z: 0.14, rx: 0.14, ry: 0, rz: 0 };
    animatedParts.leftRest = { x: -0.024, y: -0.024, z: -0.18, rx: 0.04, ry: 0.1, rz: -0.18 };
  } else if (weaponId === 'ak74m') {
    const stock = createRoundedStockMesh(0.29, 0.088, 0.044, polymerMat);
    stock.position.set(0, -0.026, 0.28);
    stock.rotation.x = 0.09;
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.023, 0.09, 14), bakeliteMat);
    grip.position.set(0, -0.056, 0.11);
    grip.rotation.x = -0.34;
    const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.056, 0.27), metalMat);
    receiver.position.set(0, 0.004, -0.02);
    const dustCover = new THREE.Mesh(new THREE.CylinderGeometry(0.023, 0.023, 0.26, 18, 1, false, -Math.PI / 2, Math.PI), metalMat);
    dustCover.rotation.x = Math.PI / 2;
    dustCover.position.set(0, 0.032, -0.02);

    // Прицільна планка АК-74М (цілик з прорізом ззаду + кільцева мушка з центральним штифтом спереду)
    const rearSightBase = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.014, 0.04), metalMat);
    rearSightBase.position.set(0, 0.052, -0.13);
    const rearLeaf = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.008, 0.036), chromeMat);
    rearLeaf.position.set(0, 0.059, -0.13);
    const frontSightHood = new THREE.Mesh(new THREE.TorusGeometry(0.01, 0.0018, 8, 20, Math.PI * 1.4), metalMat);
    frontSightHood.rotation.z = -Math.PI * 0.2;
    frontSightHood.position.set(0, 0.054, -0.6);
    const frontSightPost = new THREE.Mesh(new THREE.CylinderGeometry(0.0014, 0.0018, 0.016, 8), chromeMat);
    frontSightPost.position.set(0, 0.053, -0.6);

    const handguard = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.028, 0.23, 18), darkWoodMat);
    handguard.rotation.x = Math.PI / 2;
    handguard.position.set(0, 0.012, -0.26);
    const gasTube = new THREE.Mesh(new THREE.CylinderGeometry(0.0115, 0.0115, 0.22, 14), metalMat);
    gasTube.rotation.x = Math.PI / 2;
    gasTube.position.set(0, 0.042, -0.26);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.0095, 0.0125, 0.5, 16), metalMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.022, -0.45);
    const muzzleBrake = new THREE.Mesh(new THREE.CylinderGeometry(0.0155, 0.0145, 0.08, 18), chromeMat);
    muzzleBrake.rotation.x = Math.PI / 2;
    muzzleBrake.position.set(0, 0.022, -0.7);

    const boltCarrier = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.095, 12), chromeMat);
    boltCarrier.rotation.x = Math.PI / 2;
    boltCarrier.position.set(0.026, 0.028, -0.03);
    const chargingHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.026, 10), chromeMat);
    chargingHandle.rotation.z = Math.PI / 2;
    chargingHandle.position.set(0.038, 0.028, -0.055);

    const magGroup = new THREE.Group();
    magGroup.position.set(0, -0.025, -0.1);
    const magUpper = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.115, 0.066), bakeliteMat);
    magUpper.position.set(0, -0.05, -0.01);
    magUpper.rotation.x = -0.16;
    const magLower = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.115, 0.066), bakeliteMat);
    magLower.position.set(0, -0.148, -0.043);
    magLower.rotation.x = -0.42;
    magGroup.add(magUpper, magLower);

    gunGroup.add(stock, grip, receiver, dustCover, rearSightBase, rearLeaf, frontSightHood, frontSightPost, handguard, gasTube, barrel, muzzleBrake, boltCarrier, chargingHandle, magGroup);
    if (upg.scope) addAlignedPipScope(gunGroup, metalMat, chromeMat, 0.088, -0.02, 0.24, 0.026, 0.037);

    animatedParts.magazine = magGroup;
    animatedParts.bolt = boltCarrier;
    animatedParts.chargingHandle = chargingHandle;
    animatedParts.reloadStyle = 'mag';
    animatedParts.rightRest = { x: 0.02, y: -0.056, z: 0.11, rx: 0.14, ry: 0, rz: 0 };
    animatedParts.leftRest = { x: -0.022, y: -0.024, z: -0.25, rx: 0.04, ry: 0.1, rz: -0.16 };
  } else if (weaponId === 'svd') {
    const stockTop = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.015, 0.31, 14), woodMat);
    stockTop.rotation.x = Math.PI / 2;
    stockTop.position.set(0, -0.008, 0.28);
    const stockBot = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.016, 0.31, 14), woodMat);
    stockBot.rotation.x = Math.PI / 2;
    stockBot.position.set(0, -0.072, 0.28);
    const stockBack = createRoundedStockMesh(0.03, 0.096, 0.044, woodMat);
    stockBack.position.set(0, -0.04, 0.43);
    const cheekPad = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.13, 14), rubberMat);
    cheekPad.rotation.x = Math.PI / 2;
    cheekPad.position.set(-0.004, 0.014, 0.31);

    const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.058, 0.29), metalMat);
    receiver.position.set(0, 0.012, -0.02);
    const handguard = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.026, 0.35, 18), woodMat);
    handguard.rotation.x = Math.PI / 2;
    handguard.position.set(0, 0.012, -0.34);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.0095, 0.0125, 0.58, 16), metalMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.024, -0.7);
    const flashHider = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.0115, 0.09, 16), chromeMat);
    flashHider.rotation.x = Math.PI / 2;
    flashHider.position.set(0, 0.024, -0.99);

    const magGroup = new THREE.Group();
    magGroup.position.set(0, -0.02, -0.09);
    const magBody = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.115, 0.078), metalMat);
    magBody.position.set(0, -0.056, -0.01);
    magBody.rotation.x = -0.15;
    magGroup.add(magBody);

    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.085, 12), chromeMat);
    bolt.rotation.x = Math.PI / 2;
    bolt.position.set(0.026, 0.026, -0.02);

    gunGroup.add(stockTop, stockBot, stockBack, cheekPad, receiver, handguard, barrel, flashHider, magGroup, bolt);
    if (upg.scope) addAlignedPipScope(gunGroup, psoGreyMat, chromeMat, 0.088, -0.02, 0.28, 0.027, 0.037);

    animatedParts.magazine = magGroup;
    animatedParts.bolt = bolt;
    animatedParts.reloadStyle = 'mag';
    animatedParts.rightRest = { x: 0.02, y: -0.05, z: 0.14, rx: 0.14, ry: 0, rz: 0 };
    animatedParts.leftRest = { x: -0.022, y: -0.024, z: -0.28, rx: 0.04, ry: 0.1, rz: -0.16 };
  } else if (weaponId === 'm4a1') {
    const bufferTube = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.23, 16), metalMat);
    bufferTube.rotation.x = Math.PI / 2;
    bufferTube.position.set(0, 0.016, 0.24);
    const craneStock = createRoundedStockMesh(0.2, 0.09, 0.05, polymerMat);
    craneStock.position.set(0, -0.008, 0.31);
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.023, 0.09, 14), polymerMat);
    grip.position.set(0, -0.048, 0.11);
    grip.rotation.x = -0.34;
    const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.068, 0.25), metalMat);
    receiver.position.set(0, 0.012, -0.01);
    const risHandguard = new THREE.Mesh(new THREE.CylinderGeometry(0.029, 0.029, 0.27, 20), metalMat);
    risHandguard.rotation.x = Math.PI / 2;
    risHandguard.position.set(0, 0.018, -0.27);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.0105, 0.0125, 0.34, 16), metalMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.024, -0.5);

    const rearPeep = new THREE.Mesh(new THREE.TorusGeometry(0.008, 0.0018, 8, 18), metalMat);
    rearPeep.position.set(0, 0.056, 0.08);
    const fsp = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.036, 0.024), metalMat);
    fsp.position.set(0, 0.044, -0.43);
    const fspPin = new THREE.Mesh(new THREE.CylinderGeometry(0.0014, 0.0014, 0.012, 8), chromeMat);
    fspPin.position.set(0, 0.058, -0.43);

    const birdcage = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.06, 16), chromeMat);
    birdcage.rotation.x = Math.PI / 2;
    birdcage.position.set(0, 0.024, -0.67);

    const magGroup = new THREE.Group();
    magGroup.position.set(0, -0.022, -0.08);
    const stanag = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.18, 0.068), metalMat);
    stanag.position.set(0, -0.082, -0.01);
    stanag.rotation.x = -0.14;
    magGroup.add(stanag);

    const bolt = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.013, 0.032), chromeMat);
    bolt.position.set(0, 0.046, 0.11);

    gunGroup.add(bufferTube, craneStock, grip, receiver, risHandguard, barrel, rearPeep, fsp, fspPin, birdcage, magGroup, bolt);
    if (upg.scope) addAlignedPipScope(gunGroup, metalMat, chromeMat, 0.088, -0.02, 0.24, 0.026, 0.037);

    animatedParts.magazine = magGroup;
    animatedParts.bolt = bolt;
    animatedParts.reloadStyle = 'mag';
    animatedParts.rightRest = { x: 0.02, y: -0.052, z: 0.11, rx: 0.14, ry: 0, rz: 0 };
    animatedParts.leftRest = { x: -0.024, y: -0.022, z: -0.25, rx: 0.04, ry: 0.1, rz: -0.16 };
  } else if (weaponId === 'asVal') {
    const stockTop = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.0085, 0.29, 12), metalMat);
    stockTop.rotation.x = Math.PI / 2;
    stockTop.position.set(0, 0.002, 0.26);
    const stockBot = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.0085, 0.29, 12), metalMat);
    stockBot.rotation.x = Math.PI / 2.2;
    stockBot.position.set(0, -0.036, 0.26);
    const stockButt = createRoundedStockMesh(0.024, 0.092, 0.036, rubberMat);
    stockButt.position.set(0, -0.028, 0.41);
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.023, 0.088, 14), bakeliteMat);
    grip.position.set(0, -0.052, 0.1);
    grip.rotation.x = -0.34;

    const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.058, 0.25), metalMat);
    receiver.position.set(0, 0.008, -0.02);
    const handguard = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.026, 0.15, 18), polymerMat);
    handguard.rotation.x = Math.PI / 2;
    handguard.position.set(0, 0.008, -0.21);

    const integralSupp = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.5, 24), metalMat);
    integralSupp.rotation.x = Math.PI / 2;
    integralSupp.position.set(0, 0.02, -0.49);

    const magGroup = new THREE.Group();
    magGroup.position.set(0, -0.022, -0.09);
    const mag20 = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.155, 0.062), polymerMat);
    mag20.position.set(0, -0.075, -0.005);
    mag20.rotation.x = -0.08;
    magGroup.add(mag20);

    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.085, 12), chromeMat);
    bolt.rotation.x = Math.PI / 2;
    bolt.position.set(0.026, 0.024, -0.02);

    gunGroup.add(stockTop, stockBot, stockButt, grip, receiver, handguard, integralSupp, magGroup, bolt);
    if (upg.scope) addAlignedPipScope(gunGroup, psoGreyMat, chromeMat, 0.088, -0.02, 0.26, 0.026, 0.037);

    animatedParts.magazine = magGroup;
    animatedParts.bolt = bolt;
    animatedParts.reloadStyle = 'mag';
    animatedParts.rightRest = { x: 0.02, y: -0.054, z: 0.1, rx: 0.14, ry: 0, rz: 0 };
    animatedParts.leftRest = { x: -0.022, y: -0.024, z: -0.22, rx: 0.04, ry: 0.1, rz: -0.16 };
  } else {
    const upperRec = new THREE.Mesh(new THREE.BoxGeometry(0.066, 0.078, 0.58), metalMat);
    upperRec.position.set(0, 0.016, 0.12);
    const buttpad = createRoundedStockMesh(0.036, 0.12, 0.07, rubberMat);
    buttpad.position.set(0, -0.004, 0.42);
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.025, 0.092, 14), polymerMat);
    grip.position.set(0, -0.054, 0.12);
    grip.rotation.x = -0.34;

    const flutedBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.025, 0.58, 22), metalMat);
    flutedBarrel.rotation.x = Math.PI / 2;
    flutedBarrel.position.set(0, 0.026, -0.45);

    const muzzleBrake = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.046, 0.12), chromeMat);
    muzzleBrake.position.set(0, 0.026, -0.77);

    const bipodL = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.0085, 0.3, 12), metalMat);
    bipodL.rotation.x = Math.PI / 2;
    bipodL.position.set(-0.038, -0.028, -0.26);
    const bipodR = bipodL.clone();
    bipodR.position.x = 0.038;

    const magGroup = new THREE.Group();
    magGroup.position.set(0, -0.025, -0.05);
    const bigMag = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.17, 0.13), metalMat);
    bigMag.position.set(0, -0.082, 0);
    bigMag.rotation.x = -0.1;
    magGroup.add(bigMag);

    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.115, 14), chromeMat);
    bolt.rotation.x = Math.PI / 2;
    bolt.position.set(0.036, 0.028, 0.02);

    gunGroup.add(upperRec, buttpad, grip, flutedBarrel, muzzleBrake, bipodL, bipodR, magGroup, bolt);
    if (upg.scope) addAlignedPipScope(gunGroup, metalMat, chromeMat, 0.098, -0.02, 0.36, 0.036, 0.038);

    animatedParts.magazine = magGroup;
    animatedParts.bolt = bolt;
    animatedParts.reloadStyle = 'mag';
    animatedParts.rightRest = { x: 0.022, y: -0.056, z: 0.12, rx: 0.14, ry: 0, rz: 0 };
    animatedParts.leftRest = { x: -0.028, y: -0.026, z: -0.22, rx: 0.04, ry: 0.1, rz: -0.16 };
  }

  const noSupp = weaponId === 'izh27' || weaponId === 'mossberg500' || weaponId === 'benelliM2' || weaponId === 'saiga12' || (WEAPONS[weaponId] && (WEAPONS[weaponId].isBow || WEAPONS[weaponId].isCrossbow || WEAPONS[weaponId].soundType === 'shotgun'));
  if (upg.suppressor && !noSupp) {
    const supp = new THREE.Mesh(new THREE.CylinderGeometry(0.023, 0.023, 0.21, 20), metalMat);
    supp.rotation.x = Math.PI / 2;
    supp.position.set(0, 0.026, -0.86);
    if (animatedParts.hinge) {
      supp.position.set(0, 0.018, -0.805);
      animatedParts.hinge.add(supp);
    } else {
      gunGroup.add(supp);
    }
  }

  const rr = animatedParts.rightRest;
  const lr = animatedParts.leftRest;
  rightHand.position.set(rr.x, rr.y, rr.z);
  rightHand.rotation.set(rr.rx, rr.ry, rr.rz);
  leftHand.position.set(lr.x, lr.y, lr.z);
  leftHand.rotation.set(lr.rx, lr.ry, lr.rz);

  // Декор (гвинти/кільця) ламає GLB-Сайгу — лише для процедурних моделей
  if (weaponId !== 'saiga12' && weaponModel !== 'saiga' && weaponId !== 'izh27' && weaponId !== 'remington700') {
    decorateWeapon(gunGroup, weaponId, chromeMat, metalMat);
  }
  root.add(gunGroup, rightHand, leftHand);
  root.traverse((o) => {
    if (!o.isMesh) return;
    [].concat(o.material).forEach((m) => {
      if (!m.isMeshStandardMaterial) return;
      m.envMap = getWeaponEnv();
      m.envMapIntensity = m.metalness > 0.6 ? 1.1 : 0.3;
    });
  });
  root.scale.setScalar(weaponId === 'izh27' ? 3.45 : 1.6);
  if (weaponId === 'izh27') root.position.set(0.3, -0.46, -0.82);
  else root.position.set(0.2, -0.23, weaponId === 'remington700' ? -0.76 : -0.5);
  root.rotation.y = 0.08;
  currentWeaponMesh = root;
  weaponRig.add(root);
}

