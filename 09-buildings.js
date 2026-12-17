'use strict';

function buildMainHunterBase() {
  const THREE = window.THREE;
  const baseGroup = new THREE.Group();
  const gy = getTerrainHeight(BASE_POS.x, BASE_POS.z);
  baseGroup.position.set(BASE_POS.x, gy, BASE_POS.z);

  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.9 });
  const logMat = new THREE.MeshStandardMaterial({ map: procTextures.bark || null, color: 0x6b4423, roughness: 0.82 });
  const plankMat = new THREE.MeshStandardMaterial({ map: procTextures.walnut || null, color: 0x8c5c34, roughness: 0.76 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x263329, roughness: 0.84 });
  const windowGlowMat = new THREE.MeshBasicMaterial({ color: 0xfde68a });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.7 });

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.5, 8.6), stoneMat);
  plinth.position.set(0, 0.25, -2.0);
  baseGroup.add(plinth);

  const floorDeck = new THREE.Mesh(new THREE.BoxGeometry(9.0, 0.18, 8.4), plankMat);
  floorDeck.position.set(0, 0.56, -2.0);
  baseGroup.add(floorDeck);

  const backWall = new THREE.Mesh(new THREE.BoxGeometry(8.4, 3.2, 0.34), logMat);
  backWall.position.set(0, 2.2, -5.8);
  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.34, 3.2, 5.2), logMat);
  leftWall.position.set(-4.05, 2.2, -3.2);
  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.34, 3.2, 5.2), logMat);
  rightWall.position.set(4.05, 2.2, -3.2);

  const frontLeftWall = new THREE.Mesh(new THREE.BoxGeometry(2.9, 3.2, 0.34), logMat);
  frontLeftWall.position.set(-2.6, 2.2, -0.65);
  const frontRightWall = new THREE.Mesh(new THREE.BoxGeometry(2.9, 3.2, 0.34), logMat);
  frontRightWall.position.set(2.6, 2.2, -0.65);
  const doorHeader = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.85, 0.34), logMat);
  doorHeader.position.set(0, 3.38, -0.65);

  const door = new THREE.Mesh(new THREE.BoxGeometry(1.3, 2.35, 0.14), plankMat);
  door.position.set(0, 1.82, -0.65);
  baseGroup.add(backWall, leftWall, rightWall, frontLeftWall, frontRightWall, doorHeader, door);

  [[-2.5, 2.2, -0.46, 1.25, 1.05, 0.06], [2.5, 2.2, -0.46, 1.25, 1.05, 0.06],
   [-4.24, 2.2, -3.1, 0.06, 1.05, 1.35], [4.24, 2.2, -3.1, 0.06, 1.05, 1.35]].forEach(([wx, wy, wz, ww, wh, wd]) => {
    const win = new THREE.Mesh(new THREE.BoxGeometry(ww, wh, wd), windowGlowMat);
    win.position.set(wx, wy, wz);
    baseGroup.add(win);
  });

  const gableShape = new THREE.Shape();
  gableShape.moveTo(-4.35, 0);
  gableShape.lineTo(4.35, 0);
  gableShape.lineTo(0, 2.25);
  gableShape.closePath();
  const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: 0.3, bevelEnabled: false });
  const frontGable = new THREE.Mesh(gableGeo, logMat);
  frontGable.position.set(0, 3.78, -0.8);
  const backGable = new THREE.Mesh(gableGeo, logMat);
  backGable.position.set(0, 3.78, -5.95);
  baseGroup.add(frontGable, backGable);

  const roofLeft = new THREE.Mesh(new THREE.BoxGeometry(5.35, 0.24, 9.2), roofMat);
  roofLeft.position.set(-2.22, 4.92, -1.9);
  roofLeft.rotation.z = 0.48;
  const roofRight = new THREE.Mesh(new THREE.BoxGeometry(5.35, 0.24, 9.2), roofMat);
  roofRight.position.set(2.22, 4.92, -1.9);
  roofRight.rotation.z = -0.48;

  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.75, 2.1, 0.75), stoneMat);
  chimney.position.set(2.1, 5.55, -3.8);
  baseGroup.add(roofLeft, roofRight, chimney);

  [[-4.05, 2.05], [4.05, 2.05]].forEach(([px, pz]) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 3.3, 12), logMat);
    col.position.set(px, 2.2, pz);
    baseGroup.add(col);
  });
  [[-2.65, 2.05], [2.65, 2.05]].forEach(([rx, rz]) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.95, 0.14), plankMat);
    rail.position.set(rx, 1.1, rz);
    baseGroup.add(rail);
  });

  const workbench = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.95, 0.95), plankMat);
  workbench.position.set(-2.2, 1.1, 0.75);
  const rackBase = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.14, 0.45), logMat);
  rackBase.position.set(2.3, 0.7, 0.75);
  [-0.8, 0.8].forEach((rx) => {
    const stand = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.5, 0.12), logMat);
    stand.position.set(2.3 + rx, 1.42, 0.75);
    baseGroup.add(stand);
  });
  const rackBar = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.1, 0.14), steelMat);
  rackBar.position.set(2.3, 1.92, 0.75);
  baseGroup.add(workbench, rackBase, rackBar);

  const fireRing = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.2, 8, 16), stoneMat);
  fireRing.rotation.x = Math.PI / 2;
  fireRing.position.set(6.5, 0.14, 3.8);
  const embers = new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.85, 8), new THREE.MeshBasicMaterial({ color: 0xf97316 }));
  embers.position.set(6.5, 0.48, 3.8);
  const fireLight = new THREE.PointLight(0xff842b, 2.0, 22);
  fireLight.position.set(6.5, 1.6, 3.8);
  baseGroup.add(fireRing, embers, fireLight);

  const zoneRing = new THREE.Mesh(
    new THREE.RingGeometry(BASE_INTERACT_RADIUS - 0.22, BASE_INTERACT_RADIUS, 48),
    new THREE.MeshBasicMaterial({ color: 0x3b9eff, side: THREE.DoubleSide, transparent: true, opacity: 0.42 })
  );
  zoneRing.rotation.x = -Math.PI / 2;
  zoneRing.position.y = 0.08;
  baseGroup.add(zoneRing);

  baseGroup.traverse((obj) => {
    if (obj.isMesh && obj !== zoneRing && obj.material !== windowGlowMat && obj.material !== embers.material) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });

  // Тверді колізії всього мисливського будинку, веранди, верстака та вогнища
  addBoxCollider(BASE_POS.x, BASE_POS.z - 3.2, 4.4, 2.75);
  addBoxCollider(BASE_POS.x - 2.65, BASE_POS.z + 1.25, 1.55, 0.9);
  addBoxCollider(BASE_POS.x + 2.65, BASE_POS.z + 1.25, 1.55, 0.9);
  worldObstacles.push({ x: BASE_POS.x + 6.5, z: BASE_POS.z + 3.8, r: 1.1 });

  scene.add(baseGroup);
}

function buildWatchtowers() {
  const THREE = window.THREE;
  const postMat = new THREE.MeshStandardMaterial({ map: procTextures.bark || null, color: 0x6b4423, roughness: 0.84 });
  const plankMat = new THREE.MeshStandardMaterial({ map: procTextures.walnut || null, color: 0x8c5c34, roughness: 0.78 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.48, metalness: 0.68 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x2c4723, roughness: 0.85 });

  TOWERS.forEach((tw) => {
    const group = new THREE.Group();
    const gy = getTerrainHeight(tw.x, tw.z);
    group.position.set(tw.x, gy, tw.z);

    const hs = tw.halfSize;
    const py = tw.platY;
    const sr = tw.stairRun;

    const postH = 7.7;
    const inset = hs - 0.2;
    [[-inset, -inset], [inset, -inset], [-inset, inset], [inset, inset]].forEach(([px, pz]) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, postH, 12), postMat);
      post.position.set(px, postH * 0.5 - 0.5, pz);
      post.castShadow = true;
      post.receiveShadow = true;
      group.add(post);

      // Тверда колізія кожного стовпа вежі на землі
      worldObstacles.push({ x: tw.x + px, z: tw.z + pz, r: 0.28, post: true });
    });

    [2.4, py - 0.16].forEach((by) => {
      const b1 = new THREE.Mesh(new THREE.BoxGeometry(hs * 2, 0.2, 0.2), postMat);
      b1.position.set(0, by, inset);
      const b2 = b1.clone();
      b2.position.z = -inset;
      const b3 = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, hs * 2), postMat);
      b3.position.set(-inset, by, 0);
      const b4 = b3.clone();
      b4.position.x = inset;
      group.add(b1, b2, b3, b4);
    });

    const deck = new THREE.Mesh(new THREE.BoxGeometry(hs * 2 + 0.16, 0.24, hs * 2 + 0.16), plankMat);
    deck.position.set(0, py, 0);
    deck.castShadow = true;
    deck.receiveShadow = true;
    group.add(deck);

    const railH = 1.15;
    const railY = py + railH * 0.5 + 0.1;
    const backRail = new THREE.Mesh(new THREE.BoxGeometry(hs * 2 + 0.14, railH, 0.14), plankMat);
    backRail.position.set(0, railY, -hs);
    const leftRail = new THREE.Mesh(new THREE.BoxGeometry(0.14, railH, hs * 2 + 0.14), plankMat);
    leftRail.position.set(-hs, railY, 0);
    const rightRail = new THREE.Mesh(new THREE.BoxGeometry(0.14, railH, hs * 2 + 0.14), plankMat);
    rightRail.position.set(hs, railY, 0);

    const frontClosedW = hs * 2 - 1.2;
    const frontRail = new THREE.Mesh(new THREE.BoxGeometry(frontClosedW, railH, 0.14), plankMat);
    frontRail.position.set(hs - frontClosedW * 0.5, railY, hs);
    group.add(backRail, leftRail, rightRail, frontRail);

    const roof = new THREE.Mesh(new THREE.ConeGeometry(hs * 1.62, 1.75, 4), roofMat);
    roof.position.set(0, 7.2 + 0.85, 0);
    roof.rotation.y = Math.PI / 4;
    roof.castShadow = true;
    group.add(roof);

    const stairCenterX = -2.2;
    const stairStartZ = hs + sr;
    const stairEndZ = hs;
    const stairMidZ = (stairStartZ + stairEndZ) * 0.5;
    const stairMidY = py * 0.5;
    const stairSlope = Math.atan2(py, sr);
    const stairHyp = Math.hypot(py, sr);

    [-0.58, 0.58].forEach((offsetX) => {
      const sx = stairCenterX + offsetX;
      const stringer = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.24, stairHyp), postMat);
      stringer.position.set(sx, stairMidY, stairMidZ);
      stringer.rotation.x = stairSlope;
      stringer.castShadow = true;

      const handrail = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, stairHyp), steelMat);
      handrail.position.set(sx, stairMidY + 0.92, stairMidZ);
      handrail.rotation.x = stairSlope;
      group.add(stringer, handrail);
    });

    for (let s = 0; s <= 15; s++) {
      const t = s / 15;
      const step = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.09, 0.34), plankMat);
      step.position.set(stairCenterX, t * py, stairStartZ - t * sr);
      step.castShadow = true;
      step.receiveShadow = true;
      group.add(step);
    }

    scene.add(group);
  });
}

function buildQuadBikeATV() {
  const THREE = window.THREE;
  const root = new THREE.Group();
  atv.pos.y = getTerrainHeight(atv.pos.x, atv.pos.z);
  root.position.set(atv.pos.x, atv.pos.y, atv.pos.z);
  root.rotation.y = atv.yaw;

  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xc2410c, roughness: 0.34, metalness: 0.28 });
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5, metalness: 0.74 });
  const seatMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.85 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.9 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.28, metalness: 0.86 });

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.24, 1.78), frameMat);
  chassis.position.set(0, 0.44, 0);

  const hood = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.52, 0.82, 16), bodyMat);
  hood.rotation.x = Math.PI / 2;
  hood.scale.set(1.15, 1.0, 0.55);
  hood.position.set(0, 0.64, -0.45);

  const rearFender = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.52, 0.76, 16), bodyMat);
  rearFender.rotation.x = Math.PI / 2;
  rearFender.scale.set(1.15, 1.0, 0.52);
  rearFender.position.set(0, 0.62, 0.54);

  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.2, 0.74), seatMat);
  seat.position.set(0, 0.78, 0.15);

  const frontRack = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.05, 0.46), frameMat);
  frontRack.position.set(0, 0.82, -0.64);
  const rearRack = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.05, 0.48), frameMat);
  rearRack.position.set(0, 0.8, 0.68);

  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.46, 10), frameMat);
  stem.position.set(0, 0.9, -0.26);
  stem.rotation.x = -0.3;
  const handlebar = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.78, 10), frameMat);
  handlebar.rotation.z = Math.PI / 2;
  handlebar.position.set(0, 1.08, -0.22);

  const headlightMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.09, 0.09, 0.08, 14),
    new THREE.MeshBasicMaterial({ color: 0xfef08a })
  );
  headlightMesh.rotation.x = Math.PI / 2;
  headlightMesh.position.set(0, 0.72, -0.84);

  const spot = new THREE.SpotLight(0xfffbeb, 0, 48, Math.PI / 4.5, 0.5, 1.2);
  spot.position.set(0, 0.74, -0.85);
  spot.target.position.set(0, 0.3, -10);
  root.add(spot, spot.target);
  atv.headlight = spot;

  root.add(chassis, hood, rearFender, seat, frontRack, rearRack, stem, handlebar, headlightMesh);

  const wheelCoords = [
    [-0.56, 0.34, -0.62],
    [0.56, 0.34, -0.62],
    [-0.58, 0.36, 0.62],
    [0.58, 0.36, 0.62]
  ];
  atv.wheels = [];
  wheelCoords.forEach(([wx, wy, wz], idx) => {
    const wGroup = new THREE.Group();
    wGroup.position.set(wx, wy, wz);
    const r = idx >= 2 ? 0.36 : 0.34;
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.28, 18), tireMat);
    tire.rotation.z = Math.PI / 2;
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.52, r * 0.52, 0.29, 14), rimMat);
    rim.rotation.z = Math.PI / 2;
    wGroup.add(tire, rim);
    root.add(wGroup);
    atv.wheels.push(wGroup);
  });

  root.traverse((obj) => {
    if (obj.isMesh && obj !== headlightMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });

  atv.mesh = root;
  scene.add(root);
}

function buildBattleTank() {
  const THREE = window.THREE;
  const tankGroup = new THREE.Group();
  const gy = getTerrainHeight(TANK_POS.x, TANK_POS.z);
  tankGroup.position.set(TANK_POS.x, gy, TANK_POS.z);
  tankGroup.rotation.y = TANK_POS.yaw;

  const armorMat = new THREE.MeshStandardMaterial({ map: procTextures.armor || null, color: 0x3c4e2c, roughness: 0.56, metalness: 0.36 });
  const darkSteelMat = new THREE.MeshStandardMaterial({ color: 0x1c221f, roughness: 0.45, metalness: 0.74 });
  const rubberMat = new THREE.MeshStandardMaterial({ color: 0x161716, roughness: 0.9 });

  const lowerHull = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.72, 6.2), armorMat);
  lowerHull.position.set(0, 0.72, 0);
  const upperHull = new THREE.Mesh(new THREE.BoxGeometry(3.38, 0.48, 6.55), armorMat);
  upperHull.position.set(0, 1.24, -0.05);
  tankGroup.add(lowerHull, upperHull);

  [-1.42, 1.42].forEach((sideX) => {
    const track = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.96, 6.3), rubberMat);
    track.position.set(sideX, 0.56, 0);
    tankGroup.add(track);
  });

  const turretDome = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.48, 0.74, 22), armorMat);
  turretDome.position.set(0, 1.88, -0.15);
  const mainGun = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.11, 4.4, 16), darkSteelMat);
  mainGun.rotation.x = Math.PI / 2;
  mainGun.position.set(0, 1.87, 3.35);
  tankGroup.add(turretDome, mainGun);

  tankGroup.traverse((obj) => {
    if (obj.isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });
  scene.add(tankGroup);
}

