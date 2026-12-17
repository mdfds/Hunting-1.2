'use strict';

// =========================================================================
// 8. ПОКРАЩЕНІ 3D-МОДЕЛІ ТВАРИН ТА ЛІТАЮЧИХ ЗГРАЙ ПТАХІВ
// =========================================================================
function createAnimalMesh(spec) {
  const THREE = window.THREE;
  const root = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: spec.color, roughness: 0.74 });
  const accentMat = new THREE.MeshStandardMaterial({ color: spec.accent, roughness: 0.68 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.6 });
  const ivoryMat = new THREE.MeshStandardMaterial({ color: 0xfefce8, roughness: 0.35 });

  const legs = [];
  let headGroup = null;
  let tailMesh = null;

  if ((spec.model || spec.type) === 'deer') {
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.32, 1.24, 14), bodyMat);
    torso.rotation.x = Math.PI / 2;
    torso.position.set(0, 0.94, 0);
    const chest = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 12), bodyMat);
    chest.position.set(0, 0.95, 0.55);
    const rump = new THREE.Mesh(new THREE.SphereGeometry(0.31, 14, 12), accentMat);
    rump.position.set(0, 0.94, -0.56);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 0.64, 12), bodyMat);
    neck.position.set(0, 1.3, 0.68);
    neck.rotation.x = 0.42;

    headGroup = new THREE.Group();
    headGroup.position.set(0, 1.58, 0.86);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), bodyMat);
    const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 0.24, 10), bodyMat);
    snout.rotation.x = Math.PI / 2;
    snout.position.set(0, -0.03, 0.2);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), darkMat);
    nose.position.set(0, -0.02, 0.32);

    [-1, 1].forEach((side) => {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.2, 8), bodyMat);
      ear.position.set(side * 0.15, 0.12, -0.06);
      ear.rotation.z = -side * 0.6;
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.03, 0.62, 8), ivoryMat);
      beam.position.set(side * 0.13, 0.36, -0.02);
      beam.rotation.z = -side * 0.34;
      beam.rotation.x = -0.25;
      const tine1 = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.018, 0.24, 6), ivoryMat);
      tine1.position.set(side * 0.15, 0.32, 0.09);
      tine1.rotation.x = 0.65;
      const tine2 = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.016, 0.22, 6), ivoryMat);
      tine2.position.set(side * 0.21, 0.48, 0.04);
      tine2.rotation.x = 0.55;
      headGroup.add(ear, beam, tine1, tine2);
    });
    headGroup.add(skull, snout, nose);

    tailMesh = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.24, 8), accentMat);
    tailMesh.position.set(0, 0.98, -0.84);
    tailMesh.rotation.x = -0.9;
    root.add(torso, chest, rump, neck, headGroup, tailMesh);

    [[-0.2, 0.48], [0.2, 0.48], [-0.2, -0.48], [0.2, -0.48]].forEach(([lx, lz]) => {
      const hip = new THREE.Group();
      hip.position.set(lx, 0.78, lz);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.042, 0.78, 10), bodyMat);
      leg.position.y = -0.38;
      const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.052, 0.08, 10), darkMat);
      hoof.position.y = -0.75;
      hip.add(leg, hoof);
      root.add(hip);
      legs.push(hip);
    });
  } else if ((spec.model || spec.type) === 'boar') {
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.35, 1.18, 14), bodyMat);
    torso.rotation.x = Math.PI / 2;
    torso.position.set(0, 0.6, 0);
    const hump = new THREE.Mesh(new THREE.SphereGeometry(0.41, 14, 12), bodyMat);
    hump.position.set(0, 0.68, 0.36);
    const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.16, 0.95), darkMat);
    ridge.position.set(0, 0.96, 0.05);

    headGroup = new THREE.Group();
    headGroup.position.set(0, 0.6, 0.72);
    const skull = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.62, 12), bodyMat);
    skull.rotation.x = Math.PI / 2;
    skull.position.set(0, -0.02, 0.18);
    const snoutDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.06, 14), accentMat);
    snoutDisc.rotation.x = Math.PI / 2;
    snoutDisc.position.set(0, -0.02, 0.49);
    [-1, 1].forEach((s) => {
      const tusk = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.22, 8), ivoryMat);
      tusk.position.set(s * 0.14, 0.02, 0.33);
      tusk.rotation.z = -s * 0.68;
      tusk.rotation.x = 0.45;
      headGroup.add(tusk);
    });
    headGroup.add(skull, snoutDisc);
    root.add(torso, hump, ridge, headGroup);

    [[-0.24, 0.4], [0.24, 0.4], [-0.24, -0.4], [0.24, -0.4]].forEach(([lx, lz]) => {
      const hip = new THREE.Group();
      hip.position.set(lx, 0.46, lz);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.058, 0.46, 10), bodyMat);
      leg.position.y = -0.23;
      hip.add(leg);
      root.add(hip);
      legs.push(hip);
    });
  } else if ((spec.model || spec.type) === 'bear') {
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.46, 1.36, 16), bodyMat);
    torso.rotation.x = Math.PI / 2;
    torso.position.set(0, 0.76, 0);
    const hump = new THREE.Mesh(new THREE.SphereGeometry(0.49, 14, 12), bodyMat);
    hump.position.set(0, 0.86, 0.38);
    headGroup = new THREE.Group();
    headGroup.position.set(0, 0.92, 0.86);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 14), bodyMat);
    const muzzle = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.26, 12), accentMat);
    muzzle.rotation.x = Math.PI / 2;
    muzzle.position.set(0, -0.05, 0.28);
    [-1, 1].forEach((s) => {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 10), bodyMat);
      ear.position.set(s * 0.22, 0.25, -0.04);
      headGroup.add(ear);
    });
    headGroup.add(skull, muzzle);
    root.add(torso, hump, headGroup);

    [[-0.29, 0.48], [0.29, 0.48], [-0.29, -0.48], [0.29, -0.48]].forEach(([lx, lz]) => {
      const hip = new THREE.Group();
      hip.position.set(lx, 0.58, lz);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.125, 0.58, 12), bodyMat);
      leg.position.y = -0.28;
      hip.add(leg);
      root.add(hip);
      legs.push(hip);
    });
  } else if ((spec.model || spec.type) === 'fox') {
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.92, 14), bodyMat);
    torso.rotation.x = Math.PI / 2;
    torso.position.set(0, 0.5, 0);
    headGroup = new THREE.Group();
    headGroup.position.set(0, 0.7, 0.56);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), bodyMat);
    const muzzle = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.26, 10), accentMat);
    muzzle.rotation.x = Math.PI / 2;
    muzzle.position.set(0, -0.03, 0.22);
    [-1, 1].forEach((s) => {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.16, 6), darkMat);
      ear.position.set(s * 0.08, 0.16, -0.03);
      headGroup.add(ear);
    });
    headGroup.add(skull, muzzle);
    tailMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.115, 0.66, 12), bodyMat);
    tailMesh.rotation.x = Math.PI / 2.3;
    tailMesh.position.set(0, 0.46, -0.74);
    root.add(torso, headGroup, tailMesh);

    [[-0.14, 0.35], [0.14, 0.35], [-0.14, -0.35], [0.14, -0.35]].forEach(([lx, lz]) => {
      const hip = new THREE.Group();
      hip.position.set(lx, 0.44, lz);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.04, 0.44, 10), darkMat);
      leg.position.y = -0.21;
      hip.add(leg);
      root.add(hip);
      legs.push(hip);
    });
  } else {
    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.25, 14, 12), bodyMat);
    torso.scale.set(0.85, 0.95, 1.48);
    torso.position.set(0, 0.33, 0);
    headGroup = new THREE.Group();
    headGroup.position.set(0, 0.49, 0.34);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 12), bodyMat);
    [-1, 1].forEach((s) => {
      const ear = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.028, 0.36, 8), bodyMat);
      ear.position.set(s * 0.065, 0.25, -0.02);
      ear.rotation.z = -s * 0.14;
      headGroup.add(ear);
    });
    headGroup.add(skull);
    tailMesh = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 10), accentMat);
    tailMesh.position.set(0, 0.33, -0.38);
    root.add(torso, headGroup, tailMesh);

    [[-0.11, 0.23], [0.11, 0.23], [-0.15, -0.21], [0.15, -0.21]].forEach(([lx, lz]) => {
      const hip = new THREE.Group();
      hip.position.set(lx, 0.25, lz);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.038, 0.25, 10), bodyMat);
      leg.position.y = -0.12;
      hip.add(leg);
      root.add(hip);
      legs.push(hip);
    });
  }

  root.traverse((obj) => {
    if (obj.isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });
  root.scale.setScalar(spec.scale);
  return { root, legs, headGroup, tailMesh };
}

function createHuntingDogMesh() {
  const THREE = window.THREE;
  const root = new THREE.Group();
  // Мисливський пес (лабрадор / ретривер): лапи торкаються y=0
  const fur = new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.82 });
  const furDark = new THREE.MeshStandardMaterial({ color: 0x3f2a18, roughness: 0.85 });
  const furLight = new THREE.MeshStandardMaterial({ color: 0xc4a574, roughness: 0.78 });
  const noseMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.35 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x1a1208, roughness: 0.25 });
  const collarMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.55, metalness: 0.2 });

  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.55, 12), fur);
  body.rotation.x = Math.PI / 2;
  body.position.set(0, 0.42, 0.02);

  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), fur);
  chest.scale.set(0.95, 0.9, 1.05);
  chest.position.set(0, 0.44, 0.28);

  const rump = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), fur);
  rump.scale.set(0.95, 0.88, 1);
  rump.position.set(0, 0.42, -0.28);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.22, 10), fur);
  neck.position.set(0, 0.55, 0.38);
  neck.rotation.x = 0.55;

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.68, 0.52);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), fur);
  skull.scale.set(0.95, 0.9, 1.05);
  const muzzle = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.18, 10), furLight);
  muzzle.rotation.x = Math.PI / 2;
  muzzle.position.set(0, -0.02, 0.16);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), noseMat);
  nose.position.set(0, -0.01, 0.26);
  [-1, 1].forEach((s) => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), furDark);
    ear.scale.set(0.55, 1.15, 0.35);
    ear.position.set(s * 0.12, 0.04, -0.02);
    ear.rotation.z = s * 0.35;
    ear.rotation.x = 0.25;
    headGroup.add(ear);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), eyeMat);
    eye.position.set(s * 0.06, 0.04, 0.1);
    headGroup.add(eye);
  });
  headGroup.add(skull, muzzle, nose);

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.018, 8, 16), collarMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, 0.52, 0.4);

  // Хвіст
  const tail = new THREE.Group();
  tail.position.set(0, 0.48, -0.42);
  const tail1 = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.22, 8), fur);
  tail1.rotation.x = 0.9;
  tail1.position.set(0, 0.06, -0.06);
  const tail2 = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.045, 0.2, 8), furDark);
  tail2.rotation.x = 1.15;
  tail2.position.set(0, 0.14, -0.2);
  tail.add(tail1, tail2);

  const legs = [];
  // Передні і задні лапи: низ копитець ≈ y=0
  const legLayout = [
    { x: -0.12, z: 0.28, front: true },
    { x: 0.12, z: 0.28, front: true },
    { x: -0.13, z: -0.26, front: false },
    { x: 0.13, z: -0.26, front: false }
  ];
  legLayout.forEach((L) => {
    const hip = new THREE.Group();
    hip.position.set(L.x, 0.38, L.z);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.045, 0.2, 8), fur);
    upper.position.y = -0.08;
    const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.035, 0.18, 8), furDark);
    lower.position.y = -0.24;
    const paw = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), furDark);
    paw.scale.set(1, 0.55, 1.15);
    paw.position.y = -0.34;
    hip.add(upper, lower, paw);
    root.add(hip);
    legs.push(hip);
  });

  root.add(body, chest, rump, neck, headGroup, collar, tail);
  root.traverse((obj) => {
    if (obj.isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });
  // трохи більший мисливський пес
  root.scale.setScalar(1.15);
  return { root, legs, headGroup, tailMesh: tail };
}

function createBirdMesh(spec) {
  const THREE = window.THREE;
  const root = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: spec.color, roughness: 0.72 });
  const headMat = new THREE.MeshStandardMaterial({ color: spec.headColor, roughness: 0.65 });
  const beakMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 });

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), bodyMat);
  body.scale.set(0.85, 0.78, 1.65);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.22, 10), headMat);
  neck.position.set(0, 0.08, 0.32);
  neck.rotation.x = 0.6;

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 10), headMat);
  head.position.set(0, 0.15, 0.42);

  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.16, 8), beakMat);
  beak.rotation.x = Math.PI / 2;
  beak.position.set(0, 0.14, 0.54);

  const wingL = new THREE.Group();
  const wingMeshL = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.025, 0.26), bodyMat);
  wingMeshL.position.set(-0.28, 0, 0);
  wingL.add(wingMeshL);

  const wingR = new THREE.Group();
  const wingMeshR = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.025, 0.26), bodyMat);
  wingMeshR.position.set(0.28, 0, 0);
  wingR.add(wingMeshR);

  root.add(body, neck, head, beak, wingL, wingR);
  root.scale.setScalar(spec.scale);
  return { root, wingL, wingR };
}

function spawnInitialAnimalsAndBirds() {
  const spawnPlan = ['bear', 'bear', 'wolf', 'wolf', 'lynx', 'boar', 'boar', 'deer', 'deer', 'roe', 'roe', 'roe', 'hare', 'hare', 'fox', 'boar'];
  spawnPlan.push(...spawnPlan);
  spawnPlan.forEach((type, idx) => {
    const spec = ANIMAL_SPECS[type];
    const angle = (idx / spawnPlan.length) * Math.PI * 2 + Math.random() * 0.35;
    const radius = 36 + Math.random() * (SOFT_BORDER - 55);
    const x = idx % 16 < 9 ? -170 - Math.random() * 200 : 20 + Math.random() * 70 + (idx % 2) * 110;
    const z = idx % 16 < 9 ? (Math.random() - 0.5) * 300 : (Math.random() - 0.5) * 600;
    const y = getTerrainHeight(x, z);

    const entity = {
      id: idx + 1,
      isBird: false,
      spec,
      pos: { x, y, z },
      yaw: Math.random() * Math.PI * 2,
      hp: spec.hp,
      maxHp: spec.hp,
      bleeding: 0,
      bleedTimer: 0,
      alive: true,
      collected: false,
      aiState: 'wander',
      aiTimer: 1.5 + Math.random() * 4,
      animPhase: Math.random() * 6.28,
      mesh: null,
      legs: [],
      headGroup: null,
      tailMesh: null
    };

    if (useThreeJS && window.THREE) {
      const built = createAnimalMesh(spec);
      built.root.position.set(x, y, z);
      built.root.rotation.y = entity.yaw;
      scene.add(built.root);
      entity.mesh = built.root;
      entity.legs = built.legs;
      entity.headGroup = built.headGroup;
      entity.tailMesh = built.tailMesh;
    }
    animals.push(entity);
  });

  const flocks = [
    { type: 'duck', cx: canalX(CANALS[0], -40), cz: -40, alt: 15, count: 7, flockId: 1 },
    { type: 'partridge', cx: -45, cz: 38, alt: 13, count: 6, flockId: 10 },
    { type: 'duck', cx: canalX(CANALS[0], 80), cz: 80, alt: 16, count: 6, flockId: 2 },
    { type: 'partridge', cx: -85, cz: -85, alt: 14, count: 6, flockId: 11 },
    { type: 'duck', cx: canalX(CANALS[1], -100), cz: -100, alt: 15, count: 7, flockId: 3 },
    { type: 'duck', cx: canalX(CANALS[1], 50), cz: 50, alt: 14, count: 5, flockId: 4 }
  ];
  let birdId = 1;
  flocks.forEach((fl, fIdx) => {
    const spec = BIRD_SPECS[fl.type];
    const baseYaw = fIdx * 1.25;
    for (let b = 0; b < fl.count; b++) {
      const bx = fl.cx + (b - fl.count * 0.5) * 2.8;
      const bz = fl.cz + Math.abs(b - fl.count * 0.5) * 2.0;
      const by = getTerrainHeight(bx, bz) + fl.alt + (b % 2) * 1.2;

      const birdEntity = {
        id: 1000 + birdId++,
        isBird: true,
        flockId: fl.flockId,
        spec,
        pos: { x: bx, y: by, z: bz },
        targetAlt: fl.alt + (b % 3) * 1.1,
        yaw: baseYaw,
        hp: spec.hp,
        alive: true,
        collected: false,
        swim: fl.type === 'duck',
        wingPhase: b * 0.9,
        turnTimer: 4 + Math.random() * 6,
        mesh: null,
        wingL: null,
        wingR: null
      };

      if (useThreeJS && window.THREE) {
        const built = createBirdMesh(spec);
        built.root.position.set(bx, by, bz);
        built.root.rotation.y = baseYaw;
        scene.add(built.root);
        birdEntity.mesh = built.root;
        birdEntity.wingL = built.wingL;
        birdEntity.wingR = built.wingR;
      }
      birds.push(birdEntity);
    }
  });
  // Качки сідають на воду вузьких каналів
  birds.forEach((b, i) => {
    if (b.spec.type !== 'duck') return;
    b.swim = true;
    const group = i % 6;
    const canal = CANALS[group % 2];
    b.flockId = `water${group}`;
    b.pos.z = -170 + Math.floor(group / 2) * 160 + (i % 5) * 3;
    b.pos.x = canalX(canal, b.pos.z) + (group % 3 ? 3 : -3) + (i % 3) * 0.9;
    b.pos.y = -0.55;
    if (b.mesh) b.mesh.position.set(b.pos.x, b.pos.y, b.pos.z);
  });
}

function flushDuckFlock(flockId) {
  if (flockId == null) return;
  let flushed = false;
  birds.forEach((b) => {
    if (!b.alive || b.spec.type !== 'duck' || b.flockId !== flockId) return;
    if (b.swim) {
      b.swim = false;
      b.targetAlt = 12 + Math.random() * 8;
      b.yaw += (Math.random() - 0.5) * 0.8;
      flushed = true;
    }
  });
  if (flushed) showToast('Зграя качок злітає!');
}

function flushDucksNearShot(shotDir) {
  const flushed = new Set();
  birds.forEach((b) => {
    if (!b.alive || b.spec.type !== 'duck' || !b.swim || flushed.has(b.flockId)) return;
    const dx = b.pos.x - player.pos.x;
    const dy = (b.pos.y + 0.4) - (player.pos.y + player.currentEyeOffset);
    const dz = b.pos.z - player.pos.z;
    const len = Math.hypot(dx, dy, dz) || 1;
    const dot = (dx / len) * shotDir.x + (dy / len) * shotDir.y + (dz / len) * shotDir.z;
    // постріл у бік зграї — злітають незалежно від дистанції
    if (false) {
      flushed.add(b.flockId);
      flushDuckFlock(b.flockId);
    }
  });
}

