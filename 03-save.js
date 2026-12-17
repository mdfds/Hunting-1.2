'use strict';

// =========================================================================
// 2. СИСТЕМА ЗБЕРЕЖЕННЯ ТА ЕКСПОРТУ/ІМПОРТУ КОДУ ПРОГРЕСУ
// =========================================================================
function buildSavePayload() {
  return {
    money: state.money,
    ownedWeapons: state.ownedWeapons,
    weaponSlots: state.weaponSlots,
    activeSlotIndex: state.activeSlotIndex,
    ammo: state.ammo,
    upgrades: state.upgrades,
    ownedSkins: state.ownedSkins,
    trophies: state.trophies,
    baitCount: state.baitCount,
    timeOfDay: state.timeOfDay,
    weather: state.weather,
    playerPos: { x: Number(player.pos.x.toFixed(1)), z: Number(player.pos.z.toFixed(1)), yaw: Number(player.yaw.toFixed(2)) },
    atvPos: { x: Number(atv.pos.x.toFixed(1)), z: Number(atv.pos.z.toFixed(1)), yaw: Number(atv.yaw.toFixed(2)) },
    sensitivity: settings.sensitivity,
    adsSensitivity: settings.adsSensitivity,
    soundEnabled: settings.soundEnabled,
    controlMode: settings.controlMode
  };
}

function applySavePayload(data) {
  if (!data || typeof data !== 'object') return false;
  if (typeof data.money === 'number') state.money = data.money;
  if (Array.isArray(data.ownedWeapons) && data.ownedWeapons.length > 0) state.ownedWeapons = data.ownedWeapons;
  if (Array.isArray(data.weaponSlots) && data.weaponSlots.length === 2) state.weaponSlots = data.weaponSlots;
  if (typeof data.activeSlotIndex === 'number') state.activeSlotIndex = data.activeSlotIndex;
  if (data.ammo && typeof data.ammo === 'object') Object.assign(state.ammo, data.ammo);
  if (data.upgrades && typeof data.upgrades === 'object') {
    Object.keys(data.upgrades).forEach((k) => {
      if (state.upgrades[k]) Object.assign(state.upgrades[k], data.upgrades[k]);
    });
  }
  if (Array.isArray(data.ownedSkins)) state.ownedSkins = data.ownedSkins;
  if (Array.isArray(data.trophies)) state.trophies = data.trophies;
  if (typeof data.baitCount === 'number') state.baitCount = data.baitCount;
  if (data.timeOfDay) state.timeOfDay = data.timeOfDay;
  if (data.weather) state.weather = data.weather;
  if (data.playerPos && typeof data.playerPos.x === 'number') {
    player.pos.x = Math.max(-PLAYER_BORDER, Math.min(PLAYER_BORDER, data.playerPos.x));
    player.pos.z = Math.max(-PLAYER_BORDER, Math.min(PLAYER_BORDER, data.playerPos.z));
    if (typeof data.playerPos.yaw === 'number') player.yaw = data.playerPos.yaw;
  }
  if (false) {
    atv.pos.x = data.atvPos.x;
    atv.pos.z = data.atvPos.z;
    if (typeof data.atvPos.yaw === 'number') atv.yaw = data.atvPos.yaw;
    if (atv.mesh) {
      atv.pos.y = getTerrainHeight(atv.pos.x, atv.pos.z);
      atv.mesh.position.set(atv.pos.x, atv.pos.y, atv.pos.z);
      atv.mesh.rotation.y = atv.yaw;
    }
  }
  if (typeof data.sensitivity === 'number') settings.sensitivity = data.sensitivity;
  if (typeof data.adsSensitivity === 'number') settings.adsSensitivity = data.adsSensitivity;
  if (typeof data.soundEnabled === 'boolean') settings.soundEnabled = data.soundEnabled;
  if (data.controlMode === 'mobile' || data.controlMode === 'pc') settings.controlMode = data.controlMode;
  state.ownedWeapons = (state.ownedWeapons || []).filter((id) => WEAPONS[id]);
  if (state.ownedWeapons.length === 0) state.ownedWeapons = ['remington700', 'izh27'];
  if (!state.weaponSlots.every((id) => WEAPONS[id]) || state.weaponSlots[0] === state.weaponSlots[1]) {
    state.weaponSlots = [state.ownedWeapons[0] || 'remington700', state.ownedWeapons[1] || state.ownedWeapons[0] || 'izh27'];
    if (state.weaponSlots[0] === state.weaponSlots[1] && state.ownedWeapons.length > 1) {
      state.weaponSlots[1] = state.ownedWeapons.find((id) => id !== state.weaponSlots[0]) || state.weaponSlots[0];
    }
  }
  return true;
}

function saveGameProgress(notify = false) {
  try {
    const jsonStr = JSON.stringify(buildSavePayload());
    localStorage.setItem(SAVE_STORAGE_KEY, jsonStr);
    window.name = 'FH3D_' + btoa(unescape(encodeURIComponent(jsonStr)));
    if (notify) showToast('Гру збережено');
  } catch (_) {}
}

function loadGameProgress() {
  try {
    const savedHud = localStorage.getItem(HUD_STORAGE_KEY);
    if (savedHud) settings.hudLayout = JSON.parse(savedHud);

    let raw = localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw && typeof window.name === 'string' && window.name.startsWith('FH3D_')) {
      raw = decodeURIComponent(escape(atob(window.name.slice(5))));
    }
    if (!raw) return;
    applySavePayload(JSON.parse(raw));
  } catch (_) {}
}

