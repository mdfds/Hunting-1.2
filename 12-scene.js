'use strict';

// =========================================================================
// 9. АТМОСФЕРНЕ НЕБО, ОБ'ЄМНІ КРОНИ ДЕРЕВ ТА ТРАВА (InstancedMesh 120 FPS)
// =========================================================================
function buildAtmosphericSkyAndSun() {
  const THREE = window.THREE;
  const skyGeo = new THREE.SphereGeometry(470, 24, 16);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(0x1d63b8) }, midColor: { value: new THREE.Color(0x6bb5e8) },
      horizonColor: { value: new THREE.Color(0xffe7c2) }, sunDir: { value: new THREE.Vector3(0.6, 0.55, 0.4).normalize() },
      sunColor: { value: new THREE.Color(0xfff1d0) }, time: { value: 0 }, cover: { value: 0.45 }, night: { value: 0 }
    },
    vertexShader: `varying vec3 vDir;
      void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      uniform vec3 topColor, midColor, horizonColor, sunDir, sunColor;
      uniform float time, cover, night;
      varying vec3 vDir;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.0), f.x), f.y); }
      float fbm(vec2 p) { float v = 0.0, a = 0.5; for (int i = 0; i < 3; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; } return v; }
      void main() {
        vec3 d = normalize(vDir);
        float h = max(d.y, 0.0);
        vec3 col = mix(horizonColor, midColor, smoothstep(0.0, 0.22, h));
        col = mix(col, topColor, smoothstep(0.18, 0.8, h));
        float s = max(dot(d, sunDir), 0.0);
        col += sunColor * (pow(s, 8.0) * 0.18 + pow(s, 120.0) * 0.55);
        vec3 sx = normalize(cross(sunDir, vec3(0.0, 1.0, 0.0)));
        float ang = atan(dot(d, cross(sx, sunDir)), dot(d, sx));
        float ray = noise(vec2(ang * 7.0, time * 0.12)) * noise(vec2(ang * 17.0, 3.0));
        col += sunColor * ray * pow(s, 7.0) * 0.75 * (1.0 - night);
        col = mix(col, sunColor * 1.25, smoothstep(0.99935, 0.99965, s));
        col += night * step(0.9975, hash(floor(d.xz / (h + 0.25) * 260.0))) * h;
        vec2 uv = d.xz / (h + 0.12) * 1.3 + vec2(time * 0.006, 0.0);
        float c = smoothstep(1.0 - cover - 0.08, 1.0 - cover + 0.3, fbm(uv));
        float shade = fbm(uv + sunDir.xz * 0.18);
        vec3 cloud = mix(horizonColor * 1.12, midColor * 0.75, smoothstep(0.35, 0.8, shade));
        cloud += sunColor * pow(s, 6.0) * 0.35;
        col = mix(col, cloud * (1.0 - night * 0.7), c * smoothstep(0.0, 0.12, h) * 0.94);
        gl_FragColor = vec4(col, 1.0);
      }`
  });
  skyDome = new THREE.Mesh(skyGeo, skyMat);
  skyDome.renderOrder = 1;
  scene.add(skyDome);

  sunMesh = new THREE.Mesh(
    new THREE.SphereGeometry(14, 18, 18),
    new THREE.MeshBasicMaterial({ color: 0xfffbeb, fog: false })
  );
  sunMesh.position.set(220, 265, 155);

  sunHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: procTextures.sunHalo || null,
      color: 0xfff3c4,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false
    })
  );
  sunHalo.scale.set(140, 140, 1);
  sunHalo.position.copy(sunMesh.position);

  const cloudMat = new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 });
  const puffGeo = new THREE.DodecahedronGeometry(7, 1);
  for (let i = 0; i < 0; i++) {
    const cGroup = new THREE.Group();
    for (let p = 0; p < 3; p++) {
      const puff = new THREE.Mesh(puffGeo, cloudMat);
      puff.scale.set(1.5, 0.5, 1.1);
      puff.position.set((p - 1) * 7.5, (Math.random() - 0.5) * 1.6, (Math.random() - 0.5) * 4);
      cGroup.add(puff);
    }
    cGroup.position.set((Math.random() - 0.5) * 620, 70 + Math.random() * 22, (Math.random() - 0.5) * 620);
    scene.add(cGroup);
  }
}

function buildInstancedGrassTufts() {
  const THREE = window.THREE;
  // Перехресна геометрія пучка трави (3 травинки під кутом) — рендериться в 1 draw call!
  const tuftGeo = new THREE.BufferGeometry();
  const positions = [];
  const uvs = [];
  const colors = [];

  const blades = [
    { ox: -0.08, oz: 0.04, h: 0.42, w: 0.055, ang: 0.1 },
    { ox: 0.07, oz: -0.05, h: 0.36, w: 0.05, ang: 1.15 },
    { ox: 0.0, oz: 0.08, h: 0.48, w: 0.058, ang: 2.2 },
    { ox: -0.05, oz: -0.07, h: 0.32, w: 0.048, ang: -0.8 }
  ];

  blades.forEach((b) => {
    const dx = Math.cos(b.ang) * b.w;
    const dz = Math.sin(b.ang) * b.w;
    const bendX = -Math.sin(b.ang) * 0.09;
    const bendZ = Math.cos(b.ang) * 0.09;

    positions.push(
      b.ox - dx, 0, b.oz - dz,
      b.ox + dx, 0, b.oz + dz,
      b.ox + bendX, b.h, b.oz + bendZ
    );
    uvs.push(0, 0, 1, 0, 0.5, 1);
    colors.push(
      0.16, 0.34, 0.14,
      0.18, 0.36, 0.15,
      0.42, 0.68, 0.28
    );
  });

  tuftGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  tuftGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  tuftGeo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  tuftGeo.computeVertexNormals();

  const grassMat = new THREE.MeshLambertMaterial({
    vertexColors: true,
    side: THREE.DoubleSide
  });

  const count = 9000;
  const instGrass = new THREE.InstancedMesh(tuftGeo, grassMat, count);
  const dummy = new THREE.Object3D();
  let placed = 0;

  for (let i = 0; i < count; i++) {
    const gx = (Math.random() - 0.5) * (WORLD_HALF * 1.75);
    const gz = (Math.random() - 0.5) * (WORLD_HALF * 1.75);
    if (Math.hypot(gx - BASE_POS.x, gz - BASE_POS.z) < 10) continue;
    if (CANALS.some((c) => Math.abs(gx - canalX(c, gz)) < 5)) continue;
    const gy = getTerrainHeight(gx, gz);
    // садимо трохи в ґрунт, щоб не левітувала над рельєфом
    dummy.position.set(gx, gy - 0.06, gz);
    dummy.rotation.set(0, Math.random() * Math.PI * 2, 0);
    const s = 0.75 + Math.random() * 0.9;
    dummy.scale.set(s, s * (0.8 + Math.random() * 0.55), s);
    dummy.updateMatrix();
    instGrass.setMatrixAt(placed++, dummy.matrix);
  }
  instGrass.count = placed;
  instGrass.instanceMatrix.needsUpdate = true;
  scene.add(instGrass);
}

function initThreeScene() {
  const THREE = window.THREE;
  buildProceduralTextures();

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x6bb5e8);
  scene.fog = new THREE.FogExp2(0xc7dff0, 0.0026);

  camera = new THREE.PerspectiveCamera(72, window.innerWidth / window.innerHeight, 0.02, 520);
  camera.rotation.order = 'YXZ';

  scopeCamera = new THREE.PerspectiveCamera(12, 1, 0.35, 520);
  scopeCamera.rotation.order = 'YXZ';

  renderer = new THREE.WebGLRenderer({ canvas: canvasEl, antialias: true, powerPreference: 'high-performance' });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.35));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.autoUpdate = false;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  ensureScopeTarget();

  hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x365933, 0.96);
  scene.add(hemiLight);

  sunLight = new THREE.DirectionalLight(0xfff3d6, 1.65);
  sunLight.position.set(65, 90, 45);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.width = 1024;
  sunLight.shadow.mapSize.height = 1024;
  sunLight.shadow.camera.near = 5;
  sunLight.shadow.camera.far = 230;
  const d = 34;
  sunLight.shadow.normalBias = 0.04;
  sunLight.shadow.radius = 2;
  sunLight.shadow.camera.left = -d;
  sunLight.shadow.camera.right = d;
  sunLight.shadow.camera.top = d;
  sunLight.shadow.camera.bottom = -d;
  sunLight.shadow.bias = -0.0005;
  scene.add(sunLight);
  scene.add(sunLight.target);

  playerFlashlight = new THREE.SpotLight(0xfffbeb, 0, 50, Math.PI / 5, 0.45, 1.2);
  playerFlashlight.position.set(0, 0, 0);
  playerFlashlight.target.position.set(0, 0, -10);
  camera.add(playerFlashlight);
  camera.add(playerFlashlight.target);

  buildAtmosphericSkyAndSun();

  const geo = new THREE.PlaneGeometry(WORLD_HALF * 2.12, WORLD_HALF * 2.12, 180, 180);
  geo.rotateX(-Math.PI / 2);
  const posAttr = geo.attributes.position;
  const colors = [];
  for (let i = 0; i < posAttr.count; i++) {
    const vx = posAttr.getX(i);
    const vz = posAttr.getZ(i);
    const vy = getTerrainHeight(vx, vz);
    posAttr.setY(i, vy);

    const distBase = Math.hypot(vx - BASE_POS.x, vz - BASE_POS.z);
    if (distBase < 14) {
      colors.push(0.58, 0.49, 0.37);
    } else if (vy > 3.2) {
      colors.push(0.35, 0.54, 0.29);
    } else {
      colors.push(0.28, 0.47, 0.25);
    }
  }
  for (let i = 0; i < posAttr.count; i++) {
    const vx = posAttr.getX(i), vz = posAttr.getZ(i);
    const patch = Math.sin(vx * 0.09) * Math.sin(vz * 0.07) + Math.sin((vx + vz) * 0.031);
    colors[i * 3] *= 1 + patch * 0.14;
    colors[i * 3 + 1] *= 1 + patch * 0.06;
    const wet = Math.min(...CANALS.map((c) => Math.abs(vx - canalX(c, vz))));
    if (wet < 9) { const k = wet < 7 ? 0.1 : 0.45; colors[i * 3] *= k; colors[i * 3 + 1] *= k * 0.8; colors[i * 3 + 2] *= k; }
  }
  if (procTextures.ground) procTextures.ground.anisotropy = 8;
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const terrainMat = new THREE.MeshStandardMaterial({
    map: procTextures.ground || null,
    vertexColors: true,
    roughness: 0.9,
    metalness: 0.02
  });
  const terrain = new THREE.Mesh(geo, terrainMat);
  terrain.receiveShadow = true;
  scene.add(terrain);

  buildInstancedGrassTufts();

  // Об'ємні кластерні крони листяних і хвойних дерев (не гладкі, як пластилін!)
  const trunkGeo = new THREE.CylinderGeometry(0.24, 0.4, 3.9, 9);
  const branchGeo = new THREE.CylinderGeometry(0.08, 0.14, 1.8, 7);
  const pineClusterGeo = new THREE.IcosahedronGeometry(1.45, 1);
  const leafClusterGeo = new THREE.IcosahedronGeometry(1.55, 1);

  const trunkMat = new THREE.MeshStandardMaterial({ map: procTextures.bark || null, color: 0x4e3521, roughness: 0.88 });
  const pineMat = new THREE.MeshStandardMaterial({ map: procTextures.foliage || null, color: 0x1e563a, roughness: 0.84 });
  const oakMat = new THREE.MeshStandardMaterial({ map: procTextures.foliage || null, color: 0x368259, roughness: 0.8 });
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.9 });

  const pineOffsets = [
    [0, 3.5, 0, 1.65, 0.95], [1.15, 3.3, 0.65, 1.15, 0.85], [-1.15, 3.3, -0.65, 1.15, 0.85],
    [-0.75, 3.4, 1.05, 1.1, 0.85], [0.75, 3.4, -1.05, 1.1, 0.85],
    [0, 5.1, 0, 1.32, 0.95], [0.85, 4.9, -0.55, 0.92, 0.85], [-0.85, 4.9, 0.55, 0.92, 0.85],
    [0, 6.6, 0, 0.95, 1.1]
  ];
  const oakOffsets = [
    [0, 4.7, 0, 1.55, 1.1], [1.35, 4.3, 0.65, 1.25, 0.95], [-1.35, 4.3, -0.55, 1.25, 0.95],
    [0.45, 4.5, -1.35, 1.2, 0.95], [-0.55, 4.4, 1.3, 1.2, 0.95], [0, 5.85, 0.2, 1.18, 0.9]
  ];

  buildLandscape();

  const rockGeo = new THREE.DodecahedronGeometry(1.0, 1);
  const bushGeo = new THREE.IcosahedronGeometry(1.05, 1);
  for (let i = 0; i < 140; i++) {
    const rx = (Math.random() - 0.5) * (WORLD_HALF * 1.84);
    const rz = (Math.random() - 0.5) * (WORLD_HALF * 1.84);
    if (Math.hypot(rx - BASE_POS.x, rz - BASE_POS.z) < 16) continue;
    if (Math.hypot(rx - TANK_POS.x, rz - TANK_POS.z) < 10) continue;
    const ry = getTerrainHeight(rx, rz);
    const isRock = i % 2 === 0;
    const mesh = new THREE.Mesh(isRock ? rockGeo : bushGeo, isRock ? rockMat : oakMat);
    mesh.position.set(rx, ry + 0.35, rz);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);
    if (isRock) worldObstacles.push({ x: rx, z: rz, r: 0.98 });
  }

  const rainGeo = new THREE.BoxGeometry(0.03, 0.7, 0.03);
  const rainMat = new THREE.MeshBasicMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.55 });
  for (let i = 0; i < 110; i++) {
    const drop = new THREE.Mesh(rainGeo, rainMat);
    drop.visible = false;
    scene.add(drop);
    rainDrops.push(drop);
  }

  weaponRig = new THREE.Group();
  camera.add(weaponRig);
  scene.add(camera);

  buildMainHunterBase();
  buildWatchtowers();
  buildQuadBikeATV();
  buildFirstPersonWeaponMesh(getActiveWeaponId());
  applyAtmosphereSettings();
}

function applyAtmosphereSettings() {
  if (!useThreeJS || !scene) return;
  const presets = {
    morning: {
      top: 0x2563eb, mid: 0xfdba74, hor: 0xffedd5,
      fog: 0xfed7aa, sunCol: 0xffedd5, sunInt: 1.9, hemiInt: 0.66, flash: 0, sunY: 160
    },
    day: {
      top: 0x1d63b8, mid: 0x6bb5e8, hor: 0xffe7c2,
      fog: 0xc7dff0, sunCol: 0xfff3d6, sunInt: 2.25, hemiInt: 0.68, flash: 0, sunY: 265
    },
    sunset: {
      top: 0x1e3a8a, mid: 0xf97316, hor: 0xfef08a,
      fog: 0xfdba74, sunCol: 0xffedd5, sunInt: 1.9, hemiInt: 0.55, flash: 0.4, sunY: 120
    },
    night: {
      top: 0x050914, mid: 0x0f172a, hor: 0x1e293b,
      fog: 0x0f172a, sunCol: 0x93c5fd, sunInt: 0.35, hemiInt: 0.42, flash: 2.5, sunY: 220
    }
  };
  const p = presets[state.timeOfDay] || presets.day;
  let fogDensity = 0.0026;
  if (state.weather === 'fog') fogDensity = 0.017;
  if (state.weather === 'rain') fogDensity = 0.01;

  if (skyDome && skyDome.material && skyDome.material.uniforms) {
    skyDome.material.uniforms.topColor.value.setHex(p.top);
    skyDome.material.uniforms.midColor.value.setHex(p.mid);
    skyDome.material.uniforms.horizonColor.value.setHex(p.hor);
  }
  if (skyDome) {
    const u = skyDome.material.uniforms;
    u.sunDir.value.set(220, p.sunY, 155).normalize();
    u.sunColor.value.setHex(p.sunCol);
    u.cover.value = state.weather === 'clear' ? 0.45 : 0.85;
    u.night.value = state.timeOfDay === 'night' ? 1 : 0;
  }
  if (sunHalo) {
    sunHalo.position.y = p.sunY;
    sunHalo.visible = state.timeOfDay !== 'night' && state.weather !== 'fog';
  }

  scene.background.setHex(p.mid);
  scene.fog.color.setHex(state.weather === 'fog' ? 0xcbd5e1 : p.fog);
  scene.fog.density = fogDensity;
  if (sunLight) {
    sunLight.color.setHex(p.sunCol);
    sunLight.intensity = p.sunInt;
  }
  if (hemiLight) hemiLight.intensity = p.hemiInt;
  if (playerFlashlight) playerFlashlight.intensity = p.flash;

  rainDrops.forEach((d) => {
    d.visible = state.weather === 'rain';
  });
}

