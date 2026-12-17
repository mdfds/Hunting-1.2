'use strict';

// =========================================================================
// 4. ПРОЦЕДУРНІ ТЕКСТУРИ (ТРАВА, КОРА, ЛИСТЯ, ДЕРЕВО ЗБРОЇ, СІТКА)
// =========================================================================
function buildProceduralTextures() {
  if (!window.THREE) return;
  const THREE = window.THREE;

  const makeTex = (size, drawFn, repeatX = 1, repeatY = 1) => {
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');
    drawFn(ctx, size);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    return tex;
  };

  procTextures.ground = makeTex(512, (ctx, s) => {
    ctx.fillStyle = '#4a6b2c';
    ctx.fillRect(0, 0, s, s);
    const tones = ['#2f4a1c', '#3d5c24', '#557a30', '#6e8f3c', '#8a9a4e', '#6b5a36'];
    for (let i = 0; i < 9000; i++) {
      const x = Math.random() * s, y = Math.random() * s;
      ctx.strokeStyle = tones[Math.floor(Math.random() * tones.length)];
      ctx.lineWidth = 0.8 + Math.random() * 1.4;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + Math.random() * 6 - 3, y - 6, x + Math.random() * 10 - 5, y - 6 - Math.random() * 9);
      ctx.stroke();
    }
  }, 110, 110);

  procTextures.foliage = makeTex(128, (ctx, s) => {
    ctx.fillStyle = '#2d6a4f';
    ctx.fillRect(0, 0, s, s);
    const cols = ['#1b4332', '#2d6a4f', '#40916c', '#52b788'];
    for (let i = 0; i < 420; i++) {
      ctx.fillStyle = cols[i % cols.length];
      ctx.beginPath();
      ctx.ellipse(Math.random() * s, Math.random() * s, 4 + Math.random() * 6, 2 + Math.random() * 4, Math.random() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }, 2, 2);

  procTextures.bark = makeTex(128, (ctx, s) => {
    ctx.fillStyle = '#4e331e';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 320; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#362112' : '#6b492c';
      ctx.fillRect(Math.random() * s, Math.random() * s, 2 + Math.random() * 3, 14 + Math.random() * 22);
    }
  }, 2, 4);

  procTextures.walnut = makeTex(128, (ctx, s) => {
    ctx.fillStyle = '#723f1e';
    ctx.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 2) {
      ctx.fillStyle = y % 6 === 0 ? 'rgba(35,16,6,0.34)' : 'rgba(155,94,48,0.22)';
      ctx.fillRect(0, y, s, 1.5);
    }
  }, 2, 2);

  procTextures.camo = makeTex(128, (ctx, s) => {
    ctx.fillStyle = '#384638';
    ctx.fillRect(0, 0, s, s);
    const cols = ['#252e27', '#4e5d4a', '#30363b', '#5a6354'];
    for (let i = 0; i < 42; i++) {
      ctx.fillStyle = cols[i % cols.length];
      ctx.beginPath();
      ctx.ellipse(Math.random() * s, Math.random() * s, 9 + Math.random() * 14, 5 + Math.random() * 9, Math.random() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }, 2, 2);

  procTextures.armor = makeTex(128, (ctx, s) => {
    ctx.fillStyle = '#3c4e2c';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 500; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(20,30,15,0.22)' : 'rgba(110,130,85,0.16)';
      ctx.fillRect(Math.random() * s, Math.random() * s, 2, 2);
    }
  }, 3, 3);

  const haloCanvas = document.createElement('canvas');
  haloCanvas.width = 128;
  haloCanvas.height = 128;
  const hctx = haloCanvas.getContext('2d');
  const grad = hctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  grad.addColorStop(0, 'rgba(255, 252, 232, 1)');
  grad.addColorStop(0.25, 'rgba(255, 240, 185, 0.72)');
  grad.addColorStop(0.6, 'rgba(255, 215, 130, 0.2)');
  grad.addColorStop(1, 'rgba(255, 200, 100, 0)');
  hctx.fillStyle = grad;
  hctx.fillRect(0, 0, 128, 128);
  procTextures.sunHalo = new THREE.CanvasTexture(haloCanvas);

  reticleCanvas = document.createElement('canvas');
  reticleCanvas.width = 384;
  reticleCanvas.height = 384;
  reticleCtx = reticleCanvas.getContext('2d');
  procTextures.reticle = new THREE.CanvasTexture(reticleCanvas);
  redrawScopeReticleCanvas();
}

