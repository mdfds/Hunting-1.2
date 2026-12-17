'use strict';

let prone = false;
let heli = false;
let extras = null;
function buildExtras() {
  const T = window.THREE;
  const mat = (color) => new T.MeshStandardMaterial({ color, roughness: 0.7 });
  const dog = createHuntingDogMesh();
  scene.add(dog.root);
  const bipod = new T.Group();
  [-1, 1].forEach((k) => {
    const leg = new T.Mesh(new T.CylinderGeometry(0.007, 0.009, 0.2, 8), mat(0x15171b));
    leg.position.set(k * 0.05, -0.09, 0);
    leg.rotation.z = k * 0.45;
    bipod.add(leg);
  });
  const cockpit = new T.Group();
  const dark = mat(0x20262b);
  const bar = (w, h, d, x, y, z, rz = 0) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), dark); o.position.set(x, y, z); o.rotation.z = rz; cockpit.add(o); return o; };
  bar(0.09, 2.4, 0.09, -1.35, 0, -1.5, -0.2);
  bar(0.09, 2.4, 0.09, 1.35, 0, -1.5, 0.2);
  bar(3, 0.14, 0.2, 0, 0.98, -1.5);
  const rotor = bar(7, 0.02, 0.22, 0, 1.25, -2);
  cockpit.visible = false;
  camera.add(cockpit);
  const button = (label, top, fn) => {
    const b = document.createElement('button');
    b.className = 'so2-btn so2-panel fixed left-[180px] z-20 px-3 h-9 text-[11px] font-extrabold';
    b.style.top = `${top}px`;
    b.textContent = label;
    b.addEventListener('click', () => fn(b));
    document.body.appendChild(b);
  };
  button('ЛЯГТИ', 54, (b) => { if (heli || state.ridingAtv) return; prone = !prone; b.textContent = prone ? 'ВСТАТИ' : 'ЛЯГТИ'; if (prone) showToast('Маскхалат і сошки: вас майже не видно'); });
  button('ГЕЛІКОПТЕР', 96, (b) => { if (state.ridingAtv) return; heli = !heli; prone = false; cockpit.visible = heli; b.textContent = heli ? 'ПОСАДКА' : 'ГЕЛІКОПТЕР'; });
  extras = { dog, bipod, cockpit, rotor, carry: null, phase: 0 };
}

let waterMat = null;
const drops = [];
function splash(x, z) {
  const T = window.THREE;
  const mat = new T.MeshBasicMaterial({ color: 0xe8f6ff, transparent: true, opacity: 0.85 });
  const geo = new T.SphereGeometry(0.06, 6, 5);
  for (let i = 0; i < 18; i++) {
    const m = new T.Mesh(geo, mat);
    m.position.set(x, -0.6, z);
    scene.add(m);
    drops.push({ m, life: 0.5 + Math.random() * 0.4, v: new T.Vector3((Math.random() - 0.5) * 2.4, 2 + Math.random() * 3.5, (Math.random() - 0.5) * 2.4) });
  }
}

function buildLandscape() {
  const T = window.THREE;
  const dummy = new T.Object3D();
  const merge = (list) => {
    const pos = [], uv = [], nor = [];
    list.forEach((g) => {
      const q = g.index ? g.toNonIndexed() : g;
      q.attributes.position.array.forEach((v) => pos.push(v));
      q.attributes.uv.array.forEach((v) => uv.push(v));
      for (let i = 0; i < q.attributes.position.count; i++) nor.push(0, 1, 0);
    });
    const out = new T.BufferGeometry();
    out.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    out.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    out.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
    return out;
  };
  const solid = (list) => {
    const pos = [];
    list.forEach((q) => (q.index ? q.toNonIndexed() : q).attributes.position.array.forEach((v) => pos.push(v)));
    const out = new T.BufferGeometry();
    out.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    out.computeVertexNormals();
    return out;
  };
  const pine = solid([0, 1, 2, 3].map((i) => {
    const cone = new T.ConeGeometry(2.5 - i * 0.48, 3.1 - i * 0.3, 7);
    cone.rotateY(i * 0.5);
    cone.translate(0, 3.6 + i * 1.75, 0);
    return cone;
  }));
  const oak = solid([[0, 6.2, 0, 2.4], [1.7, 5.3, 0.4, 1.6], [-1.6, 5.5, -0.5, 1.7], [0.3, 5.2, 1.7, 1.5], [-0.4, 5.4, -1.7, 1.5], [0.2, 7.9, 0.2, 1.5]].map(([x, y, z, r]) => {
    const ball = new T.IcosahedronGeometry(r, 0);
    ball.scale(1, 0.82, 1);
    ball.rotateY(x + z);
    ball.translate(x, y, z);
    return ball;
  }));
  const spots = [];
  for (let i = 0; i < 2600 && spots.length < 1900; i++) {
    const forest = i % 20 !== 0;
    const x = forest ? -150 - Math.random() * 240 : -120 + Math.random() * 500;
    const z = forest ? (Math.random() - 0.5) * 360 : (Math.random() - 0.5) * 800;
    if (CANALS.some((cn) => Math.abs(x - canalX(cn, z)) < 12) || Math.hypot(x, z) < 35) continue;
    spots.push([x, getTerrainHeight(x, z) - 0.3, z, 0.75 + Math.random() * 0.75]);
  }
  const forestMesh = (geo, mat, list, tints) => {
    const inst = new T.InstancedMesh(geo, mat, list.length);
    list.forEach(([x, y, z, k], i) => {
      dummy.position.set(x, y, z);
      dummy.scale.setScalar(k);
      dummy.rotation.set(0, i * 2.4, 0);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
      if (tints) inst.setColorAt(i, new T.Color(tints[i % tints.length]));
    });
    inst.frustumCulled = false;
    inst.castShadow = true;
    inst.receiveShadow = true;
    scene.add(inst);
  };
  const leaf = () => new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92, flatShading: true });
  const trunk = new T.CylinderGeometry(0.22, 0.38, 5, 6);
  trunk.translate(0, 2.5, 0);
  forestMesh(trunk, new T.MeshStandardMaterial({ map: procTextures.bark, color: 0x6a4a30, roughness: 0.95 }), spots);
  forestMesh(pine, leaf(), spots.filter((_, i) => i % 5 < 3), [0x1f4a2c, 0x285a34, 0x183c26]);
  forestMesh(oak, leaf(), spots.filter((_, i) => i % 5 >= 3), [0x4c7a2a, 0x5d8a30, 0x3f6a26, 0x6f8c2e]);
  spots.forEach(([x, , z, k], i) => { worldObstacles.push({ x, z, r: 0.35 * k }); worldTrees.push({ x, z, isPine: i % 5 < 3 }); });

  // камиші з качалками вздовж берегів
  const blades = [];
  for (let k = 0; k < 6; k++) {
    const b = new T.ConeGeometry(0.035, 1.7 + (k % 3) * 0.35, 3);
    b.translate(0, 0.9 + (k % 3) * 0.17, 0);
    b.rotateZ((k - 2.5) * 0.09);
    b.translate((k - 2.5) * 0.12, 0, (k % 2) * 0.16);
    blades.push(b);
  }
  const head = new T.CylinderGeometry(0.055, 0.055, 0.32, 6);
  head.translate(0.05, 2.1, 0);
  const reeds = new T.InstancedMesh(merge(blades), new T.MeshLambertMaterial({ color: 0x8b9a45 }), 2400);
  const heads = new T.InstancedMesh(merge([head]), new T.MeshLambertMaterial({ color: 0x5b3416 }), 2400);
  for (let i = 0; i < 2400; i++) {
    const cn = CANALS[i % 2];
    const z = Math.floor(i / 2) % 100 * 9.4 - 470 + Math.random() * 6;
    const x = canalX(cn, z) + (i % 4 < 2 ? -1 : 1) * (4.8 + Math.random() * 2.6);
    dummy.position.set(x, -1.0, z);
    dummy.rotation.set(0, Math.random() * 6.28, 0);
    dummy.scale.setScalar(0.7 + Math.random() * 0.6);
    dummy.updateMatrix();
    reeds.setMatrixAt(i, dummy.matrix);
    heads.setMatrixAt(i, dummy.matrix);
  }
  reeds.frustumCulled = heads.frustumCulled = false;
  scene.add(reeds, heads);

  // стрічка по рельєфу: вода, дно й колії
  const ribbon = (points, width, across, height, mat) => {
    const pos = [], index = [];
    points.forEach(([x, z], i) => {
      const [ax, az] = points[Math.max(0, i - 1)], [bx, bz] = points[Math.min(points.length - 1, i + 1)];
      const len = Math.hypot(bx - ax, bz - az) || 1;
      for (let k = 0; k <= across; k++) {
        const o = (k / across - 0.5) * width;
        const px = x + (bz - az) / len * o, pz = z - (bx - ax) / len * o;
        pos.push(px, height(px, pz), pz);
        if (i && k) {
          const n = i * (across + 1) + k, m = n - across - 1;
          index.push(m - 1, n - 1, m, m, n - 1, n);
        }
      }
    });
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    geo.setIndex(index);
    geo.computeVertexNormals();
    const mesh = new T.Mesh(geo, mat);
    scene.add(mesh);
    return mesh;
  };
  waterMat = new T.ShaderMaterial({
    transparent: true,
    side: T.DoubleSide,
    uniforms: { time: { value: 0 } },
    vertexShader: `uniform float time; varying vec3 w;
      void main() { vec3 p = position; p.y += sin(p.x * 0.9 + time * 1.7) * 0.05 + sin(p.z * 0.55 + time * 1.3) * 0.08;
        w = (modelMatrix * vec4(p, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); }`,
    fragmentShader: `uniform float time; varying vec3 w;
      void main() {
        vec3 n = normalize(vec3(cos(w.x * 2.3 + time * 2.1) * 0.09 + cos((w.x + w.z) * 5.0 - time * 3.0) * 0.05, 1.0,
                                cos(w.z * 1.7 + time * 1.6) * 0.11 + cos((w.z - w.x) * 4.1 + time * 2.4) * 0.05));
        vec3 v = normalize(cameraPosition - w);
        float f = pow(1.0 - max(dot(v, n), 0.0), 3.0);
        vec3 col = mix(vec3(0.02, 0.09, 0.09), vec3(0.55, 0.74, 0.9), f);
        float glint = pow(max(dot(reflect(-normalize(vec3(0.6, 0.45, 0.42)), n), v), 0.0), 90.0);
        gl_FragColor = vec4(col + vec3(1.0, 0.93, 0.75) * glint * 1.6, 0.8 + f * 0.2);
      }`
  });
  const bed = new T.MeshLambertMaterial({ color: 0x07090a, side: T.DoubleSide });
  CANALS.forEach((cn) => {
    const line = [];
    for (let z = -WORLD_HALF; z <= WORLD_HALF; z += 3) line.push([canalX(cn, z), z]);
    ribbon(line, 14, 8, () => -0.65, waterMat);
    ribbon(line, 11, 6, (x, z) => getTerrainHeight(x, z) + 0.12, bed);
  });
  // колії від машин і стежки
  const dirt = new T.MeshLambertMaterial({ color: 0x6e5534, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  const lift = (x, z) => getTerrainHeight(x, z) + 0.14;
  const road = (fx, from, to, offsets, width) => offsets.forEach((o) => {
    const line = [];
    for (let z = from; z <= to; z += 3) line.push([fx(z) + o, z]);
    ribbon(line, width, 2, lift, dirt);
  });
  road((z) => 40 + Math.sin(z * 0.017) * 26, -420, 420, [-0.85, 0.85], 0.55);
  road((z) => -20 - z * 0.28 + Math.sin(z * 0.05) * 8, -200, 300, [0], 0.9);
  road((z) => -190 + Math.sin(z * 0.024) * 45, -360, 360, [0], 1.1);
}

function updateExtras(dt) {
  if (!extras) buildExtras();
  const { dog, bipod, rotor } = extras;
  rotor.rotation.y += dt * 25;
  if (waterMat) waterMat.uniforms.time.value += dt;
  for (let i = drops.length - 1; i >= 0; i--) {
    const q = drops[i];
    q.life -= dt;
    q.v.y -= 9.8 * dt;
    q.m.position.addScaledVector(q.v, dt);
    if (q.life <= 0) { scene.remove(q.m); drops.splice(i, 1); }
  }
  if (currentWeaponMesh && bipod.parent !== currentWeaponMesh) { currentWeaponMesh.add(bipod); bipod.position.set(0, -0.01, -0.45); }
  bipod.visible = prone;
  const d = dog.root.position;
  if (!extras.placed) {
    const sx = player.pos.x + 2.2;
    const sz = player.pos.z + 2.2;
    d.set(sx, getTerrainHeight(sx, sz), sz);
    extras.placed = true;
  }
  const bird = extras.carry || birds.find((b) => !b.alive && !b.collected);
  let tx = player.pos.x + 1.8, tz = player.pos.z + 1.8;
  if (bird && !extras.carry) { tx = bird.pos.x; tz = bird.pos.z; }
  const dx = tx - d.x, dz = tz - d.z, dist = Math.hypot(dx, dz);
  const moving = dist > 1.2;
  if (moving) {
    const step = Math.min(dist, 9.5 * dt);
    d.x += (dx / dist) * step;
    d.z += (dz / dist) * step;
    dog.root.rotation.y = Math.atan2(dx, dz);
    extras.phase += dt * 16;
  }
  // завжди по рельєфу (не по площині y=0)
  const groundY = getTerrainHeight(d.x, d.z);
  d.y += (groundY - d.y) * Math.min(1, dt * 14);
  if (dog.legs && dog.legs.length) {
    dog.legs.forEach((l, i) => {
      const swing = moving ? Math.sin(extras.phase + (i === 1 || i === 2 ? Math.PI : 0)) * 0.55 : 0;
      l.rotation.x = swing;
    });
  }
  if (dog.headGroup) {
    dog.headGroup.rotation.x = moving ? Math.sin(extras.phase * 0.5) * 0.08 : 0.05;
  }
  if (bird && !extras.carry && dist < 1.5) extras.carry = bird;
  const c = extras.carry;
  if (c) {
    c.pos.x = d.x;
    c.pos.z = d.z;
    c.pos.y = groundY + 0.14;
    const yaw = dog.root.rotation.y;
    if (c.mesh) {
      c.mesh.position.set(
        d.x + Math.sin(yaw) * 0.35,
        groundY + 0.55,
        d.z + Math.cos(yaw) * 0.35
      );
    }
    if (Math.hypot(player.pos.x - d.x, player.pos.z - d.z) < 3) {
      c.collected = true;
      if (c.mesh) c.mesh.visible = false;
      state.trophies.push({ id: Date.now(), name: c.spec.name, value: c.spec.value });
      extras.carry = null;
      showToast(`Пес приніс: ${c.spec.name}`);
      saveGameProgress(false);
    }
  }
}

