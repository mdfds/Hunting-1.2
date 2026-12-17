'use strict';

// =========================================================================
// 14. СЕНСОРНЕ КЕРУВАННЯ, ОГЛЯД (ЗВИЧАЙНА + ADS ЧУТЛИВІСТЬ) ТА ЦИКЛ 120 FPS
// =========================================================================
function isModalOrEditorBlocking() {
  if (settings.hudEditorOpen) return true;
  return ['backpack-modal', 'map-modal', 'base-modal', 'main-menu-modal'].some((id) => {
    const el = document.getElementById(id);
    return el && !el.classList.contains('hidden');
  });
}

function bindInputControls() {
  const joyZone = document.getElementById('hud-el-joystick');
  const joyKnob = document.getElementById('joystick-knob');

  const updateJoystick = (clientX, clientY) => {
    const rect = joyZone.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.36;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    input.joyX = dx / maxR;
    input.joyY = dy / maxR;
    joyKnob.style.transform = `translate(${dx}px, ${dy}px)`;
  };

  joyZone.addEventListener('pointerdown', (e) => {
    if (settings.hudEditorOpen) return;
    e.preventDefault();
    e.stopPropagation();
    unlockAudio();
    input.joyActive = true;
    input.joyId = e.pointerId;
    joyZone.setPointerCapture(e.pointerId);
    updateJoystick(e.clientX, e.clientY);
  });

  joyZone.addEventListener('pointermove', (e) => {
    if (!input.joyActive || e.pointerId !== input.joyId) return;
    e.preventDefault();
    updateJoystick(e.clientX, e.clientY);
  });

  const endJoystick = (e) => {
    if (e.pointerId !== input.joyId) return;
    input.joyActive = false;
    input.joyId = null;
    input.joyX = 0;
    input.joyY = 0;
    joyKnob.style.transform = 'translate(0px, 0px)';
  };
  joyZone.addEventListener('pointerup', endJoystick);
  joyZone.addEventListener('pointercancel', endJoystick);

  function applyLookDelta(dx, dy) {
    let activeSens = settings.sensitivity;
    let zoomDamp = 1.0;
    if (state.binocularsActive) {
      activeSens = settings.adsSensitivity;
      zoomDamp = Math.max(0.12, 1.4 / state.binoZoom);
    } else if (state.isAiming) {
      activeSens = settings.adsSensitivity;
      const wId = getActiveWeaponId();
      const upg = state.upgrades[wId] || { scope: false };
      if (upg.scope) {
        zoomDamp = Math.max(0.15, 0.72 / state.pipZoomMult);
      }
    }
    const factor = 0.004 * activeSens * zoomDamp;
    player.yaw -= dx * factor;
    player.pitch = Math.max(-1.25, Math.min(1.25, player.pitch - dy * factor));
  }

  // Мобільний огляд (перетягування пальцем) + ПК з pointer lock
  canvasEl.addEventListener('pointerdown', (e) => {
    if (isModalOrEditorBlocking()) return;
    unlockAudio();
    if (settings.controlMode === 'pc') {
      if (!document.pointerLockElement) {
        canvasEl.requestPointerLock();
      }
      return;
    }
    if (!input.lookActive) {
      input.lookActive = true;
      input.lookId = e.pointerId;
      input.lastX = e.clientX;
      input.lastY = e.clientY;
    }
  });

  window.addEventListener('pointermove', (e) => {
    if (settings.controlMode === 'pc') return;
    if (!input.lookActive || e.pointerId !== input.lookId) return;
    const dx = e.clientX - input.lastX;
    const dy = e.clientY - input.lastY;
    input.lastX = e.clientX;
    input.lastY = e.clientY;
    applyLookDelta(dx, dy);
  });

  const endLook = (e) => {
    if (e.pointerId === input.lookId) {
      input.lookActive = false;
      input.lookId = null;
    }
  };
  window.addEventListener('pointerup', endLook);
  window.addEventListener('pointercancel', endLook);

  document.addEventListener('mousemove', (e) => {
    if (settings.controlMode !== 'pc' || document.pointerLockElement !== canvasEl) return;
    if (isModalOrEditorBlocking()) return;
    applyLookDelta(e.movementX || 0, e.movementY || 0);
  });

  document.addEventListener('pointerlockchange', () => {
    if (document.pointerLockElement !== canvasEl) {
      input.lookActive = false;
      input.lookId = null;
    }
  });

  // ПК: ЛКМ — постріл, ПКМ — приціл
  canvasEl.addEventListener('mousedown', (e) => {
    if (settings.controlMode !== 'pc' || isModalOrEditorBlocking()) return;
    unlockAudio();
    if (e.button === 0) {
      e.preventDefault();
      onShootDown();
    } else if (e.button === 2) {
      e.preventDefault();
      if (state.ridingAtv) return;
      if (state.binocularsActive) toggleBinoculars(false);
      state.isAiming = true;
      updateScopeUI();
    }
  });
  window.addEventListener('mouseup', (e) => {
    if (settings.controlMode !== 'pc') return;
    if (e.button === 0) onShootUp();
    else if (e.button === 2) {
      state.isAiming = false;
      updateScopeUI();
    }
  });
  canvasEl.addEventListener('contextmenu', (e) => {
    if (settings.controlMode === 'pc') e.preventDefault();
  });
  canvasEl.addEventListener('wheel', (e) => {
    if (settings.controlMode !== 'pc' || isModalOrEditorBlocking()) return;
    e.preventDefault();
    if (state.binocularsActive) {
      state.binoZoom = Math.max(4, Math.min(20, state.binoZoom + (e.deltaY < 0 ? 1 : -1)));
      updateBinocularsUI();
    } else if (state.isAiming) {
      state.pipZoomMult = Math.max(0.6, Math.min(2.2, Number((state.pipZoomMult + (e.deltaY < 0 ? 0.2 : -0.2)).toFixed(1))));
      updateScopeUI();
    }
  }, { passive: false });

  ['hud-el-fire_left', 'hud-el-fire_right'].forEach((btnId) => {
    const btn = document.getElementById(btnId);
    btn.addEventListener('pointerdown', (e) => {
      if (settings.hudEditorOpen) return;
      e.preventDefault();
      e.stopPropagation();
      unlockAudio();
      btn.classList.add('pressed');
      onShootDown();
    });
    const release = (e) => {
      e.stopPropagation();
      btn.classList.remove('pressed');
      onShootUp();
    };
    btn.addEventListener('pointerup', release);
    btn.addEventListener('pointercancel', release);
  });

  document.getElementById('hud-el-aim').addEventListener('click', () => {
    if (settings.hudEditorOpen || state.ridingAtv) return;
    unlockAudio();
    if (state.binocularsActive) toggleBinoculars(false);
    state.isAiming = !state.isAiming;
    updateScopeUI();
  });

  document.getElementById('btn-scope-zoom-in').addEventListener('click', (e) => {
    e.stopPropagation();
    state.pipZoomMult = Math.min(2.2, Number((state.pipZoomMult + 0.2).toFixed(1)));
    updateScopeUI();
  });
  document.getElementById('btn-scope-zoom-out').addEventListener('click', (e) => {
    e.stopPropagation();
    state.pipZoomMult = Math.max(0.6, Number((state.pipZoomMult - 0.2).toFixed(1)));
    updateScopeUI();
  });

  document.getElementById('hud-el-binoculars').addEventListener('click', () => {
    if (settings.hudEditorOpen || state.ridingAtv) return;
    unlockAudio();
    toggleBinoculars();
  });
  document.getElementById('btn-bino-zoom-in').addEventListener('click', () => {
    state.binoZoom = Math.min(20, state.binoZoom + 2);
    updateBinocularsUI();
  });
  document.getElementById('btn-bino-zoom-out').addEventListener('click', () => {
    state.binoZoom = Math.max(4, state.binoZoom - 2);
    updateBinocularsUI();
  });
  document.getElementById('bino-zoom-slider').addEventListener('input', (e) => {
    state.binoZoom = parseFloat(e.target.value);
    updateBinocularsUI();
  });
  document.getElementById('btn-bino-thermal').addEventListener('click', () => {
    state.thermalActive = !state.thermalActive;
    applyThermalMaterials(state.thermalActive);
    updateBinocularsUI();
  });

  document.getElementById('hud-el-reload').addEventListener('click', () => {
    if (settings.hudEditorOpen) return;
    unlockAudio();
    startReload();
  });

  document.getElementById('hud-el-crouch').addEventListener('click', () => {
    if (settings.hudEditorOpen || state.ridingAtv) return;
    state.isCrouching = !state.isCrouching;
    syncAllUI();
  });

  document.getElementById('hud-el-jump').addEventListener('click', () => {
    if (settings.hudEditorOpen || state.ridingAtv) return;
    if (player.onGround && player.stamina >= 8) {
      player.vel.y = 8.4;
      player.onGround = false;
      player.stamina -= 8;
    }
  });

  document.getElementById('hud-el-bait').addEventListener('click', () => {
    if (!settings.hudEditorOpen) dropBait();
  });
  document.getElementById('hud-el-call').addEventListener('click', () => {
    if (!settings.hudEditorOpen) {
      unlockAudio();
      useAnimalCaller();
    }
  });
  document.getElementById('hud-el-vehicle').addEventListener('click', () => {
    if (!settings.hudEditorOpen) {
      unlockAudio();
      toggleAtvRide();
    }
  });
  document.getElementById('hud-el-interact').addEventListener('click', () => {
    if (!settings.hudEditorOpen) triggerNearestInteraction();
  });
  document.getElementById('hud-el-slot1').addEventListener('click', () => {
    if (!settings.hudEditorOpen) switchWeaponSlot(0);
  });
  document.getElementById('hud-el-slot2').addEventListener('click', () => {
    if (!settings.hudEditorOpen) switchWeaponSlot(1);
  });

  document.getElementById('hud-el-backpack').addEventListener('click', () => {
    if (!settings.hudEditorOpen) openBackpackModal();
  });
  document.getElementById('close-backpack').addEventListener('click', () => {
    document.getElementById('backpack-modal').classList.add('hidden');
  });
  document.getElementById('btn-field-sell').addEventListener('click', () => {
    if (state.trophies.length === 0) return;
    let sum = 0;
    state.trophies.forEach((t) => { sum += Math.round(t.value * 0.8); });
    state.money += sum;
    state.trophies = [];
    playSound('coin');
    saveGameProgress(false);
    syncAllUI();
    openBackpackModal();
  });

  const openMap = () => {
    if (settings.hudEditorOpen) return;
    document.getElementById('map-modal').classList.remove('hidden');
    renderMiniAndFullMaps();
  };
  document.getElementById('hud-el-fullmap').addEventListener('click', openMap);
  document.getElementById('btn-minimap').addEventListener('click', openMap);
  document.getElementById('close-map').addEventListener('click', () => {
    document.getElementById('map-modal').classList.add('hidden');
  });

  document.getElementById('close-base').addEventListener('click', () => {
    document.getElementById('base-modal').classList.add('hidden');
  });
  document.getElementById('tab-btn-armory').addEventListener('click', () => switchBaseTab('armory'));
  document.getElementById('tab-btn-custom').addEventListener('click', () => switchBaseTab('custom'));
  document.getElementById('tab-btn-sell').addEventListener('click', () => switchBaseTab('sell'));

  document.getElementById('btn-main-menu').addEventListener('click', () => {
    if (document.pointerLockElement) document.exitPointerLock();
    document.getElementById('main-menu-modal').classList.remove('hidden');
  });
  document.getElementById('close-main-menu').addEventListener('click', () => {
    document.getElementById('main-menu-modal').classList.add('hidden');
  });
  document.getElementById('btn-resume-game').addEventListener('click', () => {
    document.getElementById('main-menu-modal').classList.add('hidden');
  });
  document.getElementById('btn-save-game').addEventListener('click', () => {
    saveGameProgress(true);
  });

  // Експорт та імпорт коду збереження (для перенесення прогресу у віджеті)
  document.getElementById('btn-export-code').addEventListener('click', () => {
    const code = btoa(unescape(encodeURIComponent(JSON.stringify(buildSavePayload()))));
    const inp = document.getElementById('save-code-input');
    inp.value = code;
    inp.focus();
    inp.select();
    try {
      document.execCommand('copy');
      showToast('Код збереження скопійовано!');
    } catch (_) {
      showToast('Код сформовано в полі нижче');
    }
  });

  document.getElementById('btn-import-code').addEventListener('click', () => {
    const val = document.getElementById('save-code-input').value.trim();
    if (!val) return showToast('Вставте код у поле нижче');
    try {
      const decoded = decodeURIComponent(escape(atob(val)));
      const parsed = JSON.parse(decoded);
      if (applySavePayload(parsed)) {
        buildFirstPersonWeaponMesh(getActiveWeaponId());
        applyAtmosphereSettings();
        saveGameProgress(false);
        syncAllUI();
        showToast('Прогрес успішно відновлено!');
      }
    } catch (_) {
      showToast('Невірний формат коду збереження');
    }
  });

  document.getElementById('btn-open-hud-editor').addEventListener('click', () => {
    document.getElementById('main-menu-modal').classList.add('hidden');
    setHudEditorMode(true);
  });

  document.getElementById('btn-tp-base').addEventListener('click', () => {
    if (state.ridingAtv) toggleAtvRide();
    player.pos.x = BASE_POS.x;
    player.pos.z = BASE_POS.z + 10;
    player.pos.y = getTerrainHeight(player.pos.x, player.pos.z);
    state.activeTowerId = null;
    document.getElementById('main-menu-modal').classList.add('hidden');
  });

  document.getElementById('btn-tp-atv').addEventListener('click', () => {
    if (state.ridingAtv) toggleAtvRide();
    player.pos.x = atv.pos.x + 2.2;
    player.pos.z = atv.pos.z;
    player.pos.y = getTerrainHeight(player.pos.x, player.pos.z);
    state.activeTowerId = null;
    document.getElementById('main-menu-modal').classList.add('hidden');
  });

  document.getElementById('btn-tp-tower').addEventListener('click', () => {
    if (state.ridingAtv) toggleAtvRide();
    let best = TOWERS[0];
    let bestD = Infinity;
    TOWERS.forEach((tw) => {
      const d = Math.hypot(tw.x - player.pos.x, tw.z - player.pos.z);
      if (d < bestD) { bestD = d; best = tw; }
    });
    const gy = getTerrainHeight(best.x, best.z);
    player.pos.x = best.x;
    player.pos.z = best.z;
    player.pos.y = gy + best.platY + 0.12;
    state.activeTowerId = best.id;
    document.getElementById('main-menu-modal').classList.add('hidden');
  });

  document.getElementById('btn-tp-tank').addEventListener('click', () => {
    if (state.ridingAtv) toggleAtvRide();
    player.pos.x = TANK_POS.x - 4.5;
    player.pos.z = TANK_POS.z + 4.5;
    player.pos.y = getTerrainHeight(player.pos.x, player.pos.z);
    state.activeTowerId = null;
    document.getElementById('main-menu-modal').classList.add('hidden');
  });

  document.querySelectorAll('.time-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.timeOfDay = btn.getAttribute('data-time');
      document.querySelectorAll('.time-btn').forEach((b) => {
        b.className = b === btn
          ? 'time-btn py-1.5 rounded text-xs font-extrabold bg-slate-100 text-slate-950'
          : 'time-btn py-1.5 rounded text-xs font-bold bg-white/10 text-slate-300';
      });
      applyAtmosphereSettings();
      saveGameProgress(false);
    });
  });

  document.querySelectorAll('.weather-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.weather = btn.getAttribute('data-weather');
      document.querySelectorAll('.weather-btn').forEach((b) => {
        b.className = b === btn
          ? 'weather-btn py-1.5 rounded text-xs font-extrabold bg-slate-100 text-slate-950'
          : 'weather-btn py-1.5 rounded text-xs font-bold bg-white/10 text-slate-300';
      });
      applyAtmosphereSettings();
      saveGameProgress(false);
    });
  });

  document.getElementById('btn-toggle-sound').addEventListener('click', (e) => {
    settings.soundEnabled = !settings.soundEnabled;
    e.target.textContent = settings.soundEnabled ? 'Увімкнено' : 'Вимкнено';
    if (settings.soundEnabled) unlockAudio();
    saveGameProgress(false);
  });

  document.getElementById('input-sensitivity').addEventListener('input', (e) => {
    settings.sensitivity = parseFloat(e.target.value);
    document.getElementById('sens-val-label').textContent = `${settings.sensitivity.toFixed(1)}x`;
    saveGameProgress(false);
  });

  document.getElementById('input-ads-sensitivity').addEventListener('input', (e) => {
    settings.adsSensitivity = parseFloat(e.target.value);
    document.getElementById('ads-sens-val-label').textContent = `${settings.adsSensitivity.toFixed(2)}x`;
    saveGameProgress(false);
  });

  document.getElementById('btn-reset-save').addEventListener('click', () => {
    try { localStorage.removeItem(SAVE_STORAGE_KEY); } catch (_) {}
    window.name = '';
    location.reload();
  });

  const held = new Set();
  const moveKeys = () => {
    input.joyX = (held.has('KeyD') ? 1 : 0) - (held.has('KeyA') ? 1 : 0);
    input.joyY = (held.has('KeyS') ? 1 : 0) - (held.has('KeyW') ? 1 : 0);
  };
  window.addEventListener('keyup', (e) => { if (held.delete(e.code)) moveKeys(); });
  window.addEventListener('blur', () => { held.clear(); moveKeys(); });

  window.addEventListener('keydown', (e) => {
    if (e.code === 'Escape') {
      if (document.pointerLockElement) {
        document.exitPointerLock();
        return;
      }
      if (!isModalOrEditorBlocking()) {
        document.getElementById('main-menu-modal').classList.remove('hidden');
      }
      return;
    }
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
      if (state.isAiming && !isModalOrEditorBlocking()) breathHeld = true;
      return;
    }
    if (isModalOrEditorBlocking()) return;
    if (['KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code)) { held.add(e.code); moveKeys(); return; }
    if (e.code === 'Space') {
      e.preventDefault();
      if (player.onGround && !state.ridingAtv && player.stamina >= 8) {
        player.vel.y = 8.4;
        player.onGround = false;
        player.stamina -= 8;
      }
    } else if (e.code === 'KeyR') {
      startReload();
    } else if (e.code === 'KeyE') {
      triggerNearestInteraction();
    } else if (e.code === 'KeyF') {
      toggleAtvRide();
    } else if (e.code === 'KeyB') {
      if (!state.ridingAtv) toggleBinoculars();
    } else if (e.code === 'KeyC') {
      if (!state.ridingAtv) {
        state.isCrouching = !state.isCrouching;
        syncAllUI();
      }
    } else if (e.code === 'KeyQ') {
      dropBait();
    } else if (e.code === 'KeyV') {
      useAnimalCaller();
    } else if (e.code === 'KeyM') {
      if (document.pointerLockElement) document.exitPointerLock();
      document.getElementById('map-modal').classList.remove('hidden');
      renderMiniAndFullMaps();
    } else if (e.code === 'Tab') {
      e.preventDefault();
      if (document.pointerLockElement) document.exitPointerLock();
      document.getElementById('main-menu-modal').classList.remove('hidden');
    } else if (e.code === 'Digit1') {
      switchWeaponSlot(0);
    } else if (e.code === 'Digit2') {
      switchWeaponSlot(1);
    }
  });

  window.addEventListener('keyup', (e) => {
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') breathHeld = false;
  });

  document.getElementById('btn-mode-mobile').addEventListener('click', () => setControlMode('mobile'));
  document.getElementById('btn-mode-pc').addEventListener('click', () => setControlMode('pc'));

  window.addEventListener('resize', () => {
    if (useThreeJS && renderer && camera) {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.35));
    }
    applySavedHudLayout();
    renderMiniAndFullMaps();
  });

  setInterval(() => saveGameProgress(false), 12000);
}

