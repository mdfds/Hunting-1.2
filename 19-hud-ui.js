'use strict';

// =========================================================================
// 13. СИНХРОНІЗАЦІЯ HUD, РЕДАКТОР 17 КНОПОК ТА ВІКНО ГОЛОВНОЇ БАЗИ
// =========================================================================
const MOBILE_ONLY_HUD = [
  'fire_left', 'fire_right', 'joystick', 'aim', 'reload', 'crouch', 'jump'
];

function applyControlMode() {
  const isPc = settings.controlMode === 'pc';
  MOBILE_ONLY_HUD.forEach((id) => {
    const el = document.getElementById(`hud-el-${id}`);
    if (!el) return;
    if (settings.hudEditorOpen) {
      el.style.display = '';
      return;
    }
    if (isPc) {
      el.style.display = 'none';
    } else {
      const cfg = settings.hudLayout[id];
      el.style.display = (cfg && cfg.hidden) ? 'none' : '';
    }
  });

  const mobileBtn = document.getElementById('btn-mode-mobile');
  const pcBtn = document.getElementById('btn-mode-pc');
  const hint = document.getElementById('control-mode-hint');
  if (mobileBtn && pcBtn) {
    mobileBtn.className = 'mode-btn py-2 rounded text-xs ' + (!isPc ? 'font-extrabold bg-slate-100 text-slate-950' : 'font-bold bg-white/10 text-slate-300');
    pcBtn.className = 'mode-btn py-2 rounded text-xs ' + (isPc ? 'font-extrabold bg-slate-100 text-slate-950' : 'font-bold bg-white/10 text-slate-300');
  }
  if (hint) {
    hint.textContent = isPc
      ? 'WASD • Миша • ЛКМ постріл • ПКМ приціл • Shift подих • R перезарядка • C присід • Tab меню • M мапа • B бінокль • E взаємодія • F ATV • 1/2 зброя. Клік — захопити курсор.'
      : 'Сенсорні кнопки, джойстик і великі зони вогню. У прицілі — кнопка ПОДИХ.';
  }

  if (!isPc && document.pointerLockElement) {
    document.exitPointerLock();
  }
}

function setControlMode(mode) {
  if (mode !== 'mobile' && mode !== 'pc') return;
  settings.controlMode = mode;
  applyControlMode();
  saveGameProgress(false);
  showToast(mode === 'pc' ? 'Режим ПК увімкнено' : 'Режим телефону увімкнено');
}

function syncAllUI() {
  [['time', state.timeOfDay], ['weather', state.weather]].forEach(([kind, value]) => {
    document.querySelectorAll(`.${kind}-btn`).forEach((b) => {
      const on = b.getAttribute(`data-${kind}`) === value;
      b.className = `${kind}-btn py-1.5 rounded text-xs ` + (on ? 'font-extrabold bg-slate-100 text-slate-950' : 'font-bold bg-white/10 text-slate-300');
    });
  });
  document.getElementById('btn-toggle-sound').textContent = settings.soundEnabled ? 'Увімкнено' : 'Вимкнено';
  applyControlMode();
  const wId = getActiveWeaponId();
  const spec = getActiveWeaponSpec();

  document.getElementById('hud-money').textContent = String(state.money);
  document.getElementById('hud-bait-count').textContent = String(state.baitCount);
  document.getElementById('hud-noise-bar').style.width = `${Math.round(player.currentNoise * 100)}%`;
  document.getElementById('hud-stamina-bar').style.width = `${Math.round(player.stamina)}%`;
  document.getElementById('hud-stance-code').textContent = state.ridingAtv ? 'ATV' : (state.isCrouching ? 'LOW' : 'STD');

  const ammoCounterEl = document.getElementById('hud-ammo-counter');
  if (state.isReloading) {
    ammoCounterEl.textContent = '...';
  } else if (spec.boltCycleAfterShot && state.needsBoltCycle) {
    ammoCounterEl.textContent = 'ЗАТВОР';
  } else {
    ammoCounterEl.textContent = `${state.ammo[wId]} / ${spec.magSize}`;
  }

  const reloadBar = document.getElementById('hud-reload-progress');
  if (state.isReloading) {
    const pct = Math.max(0, Math.min(100, (1 - state.reloadTimer / Math.max(0.1, state.reloadDuration)) * 100));
    reloadBar.style.width = `${pct}%`;
  } else {
    reloadBar.style.width = `${(state.ammo[wId] / spec.magSize) * 100}%`;
  }

  [0, 1].forEach((idx) => {
    const slotWId = state.weaponSlots[idx];
    const slotSpec = WEAPONS[slotWId];
    const btn = document.getElementById(idx === 0 ? 'hud-el-slot1' : 'hud-el-slot2');
    const nameEl = document.getElementById(`slot-${idx}-name`);
    const ammoEl = document.getElementById(`slot-${idx}-ammo`);
    if (nameEl) nameEl.textContent = slotSpec.name;
    if (ammoEl) ammoEl.textContent = `${state.ammo[slotWId]}/${slotSpec.magSize}`;
    if (btn) {
      if (state.activeSlotIndex === idx) {
        btn.classList.add('border-white/50', 'bg-neutral-800/90');
        nameEl.className = 'text-[11px] font-extrabold text-white truncate';
      } else {
        btn.classList.remove('border-white/50', 'bg-neutral-800/90');
        nameEl.className = 'text-[11px] font-bold text-slate-300 truncate';
      }
    }
  });

  const badge = document.getElementById('backpack-badge');
  if (state.trophies.length > 0) {
    badge.textContent = String(state.trophies.length);
    badge.classList.remove('hidden');
  } else {
    badge.classList.add('hidden');
  }

  // Окрема кнопка посадки/висадки на ATV
  const vehBtn = document.getElementById('hud-el-vehicle');
  const vehLabel = document.getElementById('vehicle-label');
  if (vehBtn && vehLabel) {
    const dAtv = Math.hypot(player.pos.x - atv.pos.x, player.pos.z - atv.pos.z);
    if (state.ridingAtv) {
      vehLabel.textContent = 'Вийти з ATV';
      vehBtn.classList.remove('hidden');
    } else if (dAtv < 4.5) {
      vehLabel.textContent = 'Сісти на ATV';
      vehBtn.classList.remove('hidden');
    } else if (!settings.hudEditorOpen) {
      vehBtn.classList.add('hidden');
    }
  }

  const interactBtn = document.getElementById('hud-el-interact');
  const interactLabel = document.getElementById('interact-label');
  const target = findNearestInteraction();
  if (target) {
    interactLabel.textContent = target.label;
    interactBtn.classList.remove('hidden');
  } else if (!settings.hudEditorOpen) {
    interactBtn.classList.add('hidden');
  }

  const sensInput = document.getElementById('input-sensitivity');
  const sensLabel = document.getElementById('sens-val-label');
  if (sensInput) sensInput.value = String(settings.sensitivity);
  if (sensLabel) sensLabel.textContent = `${settings.sensitivity.toFixed(1)}x`;

  const adsSensInput = document.getElementById('input-ads-sensitivity');
  const adsSensLabel = document.getElementById('ads-sens-val-label');
  if (adsSensInput) adsSensInput.value = String(settings.adsSensitivity);
  if (adsSensLabel) adsSensLabel.textContent = `${settings.adsSensitivity.toFixed(2)}x`;
}

function applySavedHudLayout() {
  HUD_IDS.forEach((id) => {
    const el = document.getElementById(`hud-el-${id}`);
    if (!el) return;
    const cfg = settings.hudLayout[id];
    if (!cfg) {
      el.style.left = '';
      el.style.top = '';
      el.style.right = '';
      el.style.bottom = '';
      el.style.transform = '';
      el.style.opacity = '1';
      el.style.display = '';
      return;
    }
    if (typeof cfg.x === 'number' && typeof cfg.y === 'number') {
      el.style.left = `${cfg.x}px`;
      el.style.top = `${cfg.y}px`;
      el.style.right = 'auto';
      el.style.bottom = 'auto';
    }
    const scale = cfg.scale || 1;
    el.style.transform = id === 'interact' && typeof cfg.x !== 'number'
      ? `translateX(-50%) scale(${scale})`
      : `scale(${scale})`;
    el.style.transformOrigin = 'center center';
    el.style.opacity = String(cfg.alpha !== undefined ? cfg.alpha : 1);
    el.style.display = cfg.hidden ? 'none' : '';
  });
}

function setHudEditorMode(open) {
  settings.hudEditorOpen = open;
  const bar = document.getElementById('hud-editor-bar');
  bar.classList.toggle('hidden', !open);

  const interactBtn = document.getElementById('hud-el-interact');
  const vehBtn = document.getElementById('hud-el-vehicle');
  if (open) {
    interactBtn.classList.remove('hidden');
    document.getElementById('interact-label').textContent = 'Кнопка взаємодії';
    vehBtn.classList.remove('hidden');
    document.getElementById('vehicle-label').textContent = 'Сісти на ATV';
  }

  HUD_IDS.forEach((id) => {
    const el = document.getElementById(`hud-el-${id}`);
    if (!el) return;
    el.classList.toggle('hud-edit-outline', open);
    el.classList.toggle('hud-edit-selected', open && id === settings.selectedHudId);
    if (open) el.style.display = '';
  });

  if (!open) {
    applySavedHudLayout();
    syncAllUI();
  } else {
    selectHudElementForEdit(settings.selectedHudId);
  }
}

function selectHudElementForEdit(id) {
  settings.selectedHudId = id;
  document.getElementById('hud-element-select').value = id;
  const cfg = settings.hudLayout[id] || { scale: 1, alpha: 1, hidden: false };
  document.getElementById('hud-scale-range').value = String(cfg.scale || 1);
  document.getElementById('hud-alpha-range').value = String(cfg.alpha !== undefined ? cfg.alpha : 1);

  HUD_IDS.forEach((otherId) => {
    const el = document.getElementById(`hud-el-${otherId}`);
    if (el) el.classList.toggle('hud-edit-selected', otherId === id);
  });
}

function setupHudDragCustomization() {
  let draggingId = null;
  let startX = 0;
  let startY = 0;
  let origLeft = 0;
  let origTop = 0;

  HUD_IDS.forEach((id) => {
    const el = document.getElementById(`hud-el-${id}`);
    if (!el) return;

    el.addEventListener('pointerdown', (e) => {
      if (!settings.hudEditorOpen) return;
      e.preventDefault();
      e.stopPropagation();
      selectHudElementForEdit(id);
      draggingId = id;
      const rect = el.getBoundingClientRect();
      startX = e.clientX;
      startY = e.clientY;
      origLeft = rect.left;
      origTop = rect.top;
      el.setPointerCapture(e.pointerId);
    });

    el.addEventListener('pointermove', (e) => {
      if (!settings.hudEditorOpen || draggingId !== id) return;
      e.preventDefault();
      const nx = Math.max(4, Math.min(window.innerWidth - 40, origLeft + (e.clientX - startX)));
      const ny = Math.max(4, Math.min(window.innerHeight - 40, origTop + (e.clientY - startY)));
      el.style.left = `${nx}px`;
      el.style.top = `${ny}px`;
      el.style.right = 'auto';
      el.style.bottom = 'auto';
      if (!settings.hudLayout[id]) settings.hudLayout[id] = { scale: 1, alpha: 1, hidden: false };
      settings.hudLayout[id].x = nx;
      settings.hudLayout[id].y = ny;
      const sc = settings.hudLayout[id].scale || 1;
      el.style.transform = `scale(${sc})`;
    });

    el.addEventListener('pointerup', () => {
      draggingId = null;
    });
  });

  document.getElementById('hud-element-select').addEventListener('change', (e) => {
    selectHudElementForEdit(e.target.value);
  });

  document.getElementById('hud-scale-range').addEventListener('input', (e) => {
    const id = settings.selectedHudId;
    const val = parseFloat(e.target.value);
    if (!settings.hudLayout[id]) settings.hudLayout[id] = { scale: 1, alpha: 1, hidden: false };
    settings.hudLayout[id].scale = val;
    const el = document.getElementById(`hud-el-${id}`);
    if (el) el.style.transform = `scale(${val})`;
  });

  document.getElementById('hud-alpha-range').addEventListener('input', (e) => {
    const id = settings.selectedHudId;
    const val = parseFloat(e.target.value);
    if (!settings.hudLayout[id]) settings.hudLayout[id] = { scale: 1, alpha: 1, hidden: false };
    settings.hudLayout[id].alpha = val;
    const el = document.getElementById(`hud-el-${id}`);
    if (el) el.style.opacity = String(val);
  });

  document.getElementById('btn-hud-toggle-vis').addEventListener('click', () => {
    const id = settings.selectedHudId;
    if (!settings.hudLayout[id]) settings.hudLayout[id] = { scale: 1, alpha: 1, hidden: false };
    settings.hudLayout[id].hidden = !settings.hudLayout[id].hidden;
    showToast(settings.hudLayout[id].hidden ? 'Елемент приховано у грі' : 'Елемент видимий у грі');
  });

  document.getElementById('btn-hud-reset').addEventListener('click', () => {
    settings.hudLayout = {};
    localStorage.removeItem(HUD_STORAGE_KEY);
    applySavedHudLayout();
    setHudEditorMode(true);
    showToast('Розкладку скинуто');
  });

  document.getElementById('btn-hud-save').addEventListener('click', () => {
    try {
      localStorage.setItem(HUD_STORAGE_KEY, JSON.stringify(settings.hudLayout));
    } catch (_) {}
    setHudEditorMode(false);
    showToast('Керування збережено');
  });
}

function openBackpackModal() {
  const list = document.getElementById('backpack-list');
  list.innerHTML = '';
  let total = 0;

  if (state.trophies.length === 0) {
    list.innerHTML = '<div class="text-center py-8 text-xs text-slate-400">Рюкзак порожній. Вполюйте дичину та підберіть здобич.</div>';
  } else {
    state.trophies.forEach((t) => {
      total += t.value;
      const row = document.createElement('div');
      row.className = 'flex items-center justify-between p-2.5 rounded bg-white/[0.04] border border-white/10';
      row.innerHTML = `<span class="text-xs font-bold text-white">${t.name}</span><span class="text-xs font-extrabold text-slate-200">${t.value} грн</span>`;
      list.appendChild(row);
    });
  }
  document.getElementById('backpack-total').textContent = `${total} грн`;
  document.getElementById('backpack-modal').classList.remove('hidden');
}

function openBaseModal() {
  document.getElementById('base-money-label').textContent = `${state.money} грн`;
  renderBaseTabs();
  document.getElementById('base-modal').classList.remove('hidden');
}

function switchBaseTab(tab) {
  activeBaseTab = tab;
  ['armory', 'custom', 'sell'].forEach((t) => {
    document.getElementById(`basetab-${t}`).classList.toggle('hidden', t !== tab);
    const btn = document.getElementById(`tab-btn-${t}`);
    btn.className = t === tab
      ? 'px-3.5 py-1.5 rounded text-xs font-extrabold bg-slate-100 text-slate-950'
      : 'px-3.5 py-1.5 rounded text-xs font-extrabold bg-white/10 text-slate-300';
  });
  renderBaseTabs();
}

function renderBaseTabs() {
  document.getElementById('base-money-label').textContent = `${state.money} грн`;

  const armoryEl = document.getElementById('basetab-armory');
  armoryEl.innerHTML = '';
  Object.values(WEAPONS).forEach((w) => {
    const owned = state.ownedWeapons.includes(w.id);
    const inSlot1 = state.weaponSlots[0] === w.id;
    const inSlot2 = state.weaponSlots[1] === w.id;

    const card = document.createElement('div');
    card.className = 'p-3 rounded bg-white/[0.04] border border-white/10 flex flex-col justify-between gap-2';
    card.innerHTML = `
      <div>
        <div class="flex items-center justify-between gap-2">
          <span class="text-xs font-extrabold text-white">${w.name}</span>
          <span class="text-[11px] font-bold text-slate-300">${owned ? 'У власності' : w.price + ' грн'}</span>
        </div>
        <div class="grid grid-cols-4 gap-1 mt-2 text-[10px] text-slate-400">
          <div class="bg-black/40 p-1 rounded text-center">Урон<br><b class="text-white">${w.damage}</b></div>
          <div class="bg-black/40 p-1 rounded text-center">Точн.<br><b class="text-white">${w.accuracy}%</b></div>
          <div class="bg-black/40 p-1 rounded text-center">Дальн.<br><b class="text-white">${w.rangeStat}%</b></div>
          <div class="bg-black/40 p-1 rounded text-center">Магаз.<br><b class="text-white">${w.magSize}</b></div>
        </div>
      </div>
      <div class="flex gap-1.5 pt-1">
        ${!owned
          ? `<button data-buy-w="${w.id}" class="flex-1 py-1.5 rounded bg-slate-100 text-slate-950 font-extrabold text-xs">Купити за ${w.price} грн</button>`
          : `<button data-equip-w="${w.id}" data-slot="0" class="flex-1 py-1.5 rounded ${inSlot1 ? 'bg-slate-200 text-slate-950 font-extrabold' : 'bg-white/10 text-slate-200 font-bold'} text-xs">${inSlot1 ? 'У слоті 1' : 'В слот 1'}</button>
             <button data-equip-w="${w.id}" data-slot="1" class="flex-1 py-1.5 rounded ${inSlot2 ? 'bg-slate-200 text-slate-950 font-extrabold' : 'bg-white/10 text-slate-200 font-bold'} text-xs">${inSlot2 ? 'У слоті 2' : 'В слот 2'}</button>`
        }
      </div>
    `;
    armoryEl.appendChild(card);
  });

  armoryEl.querySelectorAll('[data-buy-w]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const wId = btn.getAttribute('data-buy-w');
      const spec = WEAPONS[wId];
      if (state.money < spec.price) {
        showToast('Недостатньо коштів');
        return;
      }
      state.money -= spec.price;
      state.ownedWeapons.push(wId);
      state.ammo[wId] = spec.magSize;
      playSound('coin');
      saveGameProgress(false);
      syncAllUI();
      renderBaseTabs();
    });
  });

  armoryEl.querySelectorAll('[data-equip-w]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const wId = btn.getAttribute('data-equip-w');
      const slotIdx = parseInt(btn.getAttribute('data-slot'), 10);
      const otherIdx = slotIdx === 0 ? 1 : 0;
      if (state.weaponSlots[otherIdx] === wId) {
        state.weaponSlots[otherIdx] = state.weaponSlots[slotIdx];
      }
      state.weaponSlots[slotIdx] = wId;
      state.activeSlotIndex = slotIdx;
      state.switchTimer = 0;
      state.isReloading = false;
      state.needsBoltCycle = false;
      state.isAiming = false;
      updateScopeUI();
      buildFirstPersonWeaponMesh(getActiveWeaponId());
      saveGameProgress(false);
      syncAllUI();
      renderBaseTabs();
    });
  });

  const customEl = document.getElementById('basetab-custom');
  const activeId = getActiveWeaponId();
  const activeSpec = WEAPONS[activeId];
  const upg = state.upgrades[activeId];
  const dmgCost = upg.dmgLvl * 190;

  customEl.innerHTML = `
    <div class="p-3 rounded bg-white/[0.04] border border-white/10 space-y-2.5">
      <div class="text-xs font-extrabold text-white">Обвіси: ${activeSpec.name}</div>
      <div class="flex items-center justify-between p-2 rounded bg-black/40">
        <div>
          <div class="text-xs font-bold text-white">Посилені набої (Рівень ${upg.dmgLvl}/5)</div>
          <div class="text-[11px] text-slate-400">+20% до пробивної сили</div>
        </div>
        ${upg.dmgLvl < 5
          ? `<button id="btn-upg-dmg" class="px-3 py-1.5 rounded bg-slate-100 text-slate-950 font-extrabold text-xs">${dmgCost} грн</button>`
          : `<span class="text-xs font-bold text-slate-300">Макс.</span>`
        }
      </div>
      <div class="flex items-center justify-between p-2 rounded bg-black/40">
        <div>
          <div class="text-xs font-bold text-white">Оптичний приціл PiP</div>
          <div class="text-[11px] text-slate-400">Збільшення всередині лінзи</div>
        </div>
        ${activeSpec.isBow || activeSpec.forceIron
          ? `<span class="text-[11px] text-slate-300">${activeSpec.forceIron ? 'Механічний приціл' : 'Мушка'}</span>`
          : (activeSpec.forceHolo
            ? `<span class="text-[11px] text-emerald-300 font-bold">Голограф EOTech</span>`
            : `<button id="btn-toggle-scope" class="px-3 py-1.5 rounded ${upg.scope ? 'bg-slate-200 text-slate-950' : 'bg-white/15 text-white'} font-extrabold text-xs">${upg.scope ? 'Зняти' : (upg.scopeOwned ? 'Встановити' : 'Встановити (180 грн)')}</button>`)
        }
      </div>
      <div class="flex items-center justify-between p-2 rounded bg-black/40">
        <div>
          <div class="text-xs font-bold text-white">Глушник звуку</div>
          <div class="text-[11px] text-slate-400">-58% гучності пострілу</div>
        </div>
        ${(activeSpec.soundType === 'shotgun' || activeId === 'izh27' || activeId === 'mossberg500' || activeId === 'benelliM2' || activeId === 'saiga12')
          ? `<span class="text-[11px] text-slate-300">Не ставиться</span>`
          : `<button id="btn-toggle-supp" class="px-3 py-1.5 rounded ${upg.suppressor ? 'bg-slate-200 text-slate-950' : 'bg-white/15 text-white'} font-extrabold text-xs">${upg.suppressor ? 'Зняти' : (upg.supOwned ? 'Встановити' : 'Встановити (220 грн)')}</button>`
        }
      </div>
    </div>

    <div class="p-3 rounded bg-white/[0.04] border border-white/10 space-y-2">
      <div class="text-xs font-extrabold text-white">Покриття зброї</div>
      ${Object.values(SKINS).map((sk) => {
        const ownedSkin = state.ownedSkins.includes(sk.id);
        const activeSkin = upg.skin === sk.id;
        return `
          <div class="flex items-center justify-between p-2 rounded bg-black/40">
            <span class="text-xs font-bold text-slate-200">${sk.name}</span>
            ${!ownedSkin
              ? `<button data-buy-skin="${sk.id}" class="px-2.5 py-1 rounded bg-slate-100 text-slate-950 font-extrabold text-xs">${sk.price} грн</button>`
              : `<button data-apply-skin="${sk.id}" class="px-2.5 py-1 rounded ${activeSkin ? 'bg-slate-200 text-slate-950 font-extrabold' : 'bg-white/15 text-white font-bold'} text-xs">${activeSkin ? 'Активний' : 'Обрати'}</button>`
            }
          </div>
        `;
      }).join('')}
    </div>
  `;

  const btnDmg = document.getElementById('btn-upg-dmg');
  if (btnDmg) {
    btnDmg.addEventListener('click', () => {
      if (state.money < dmgCost) return showToast('Недостатньо коштів');
      state.money -= dmgCost;
      upg.dmgLvl += 1;
      playSound('coin');
      saveGameProgress(false);
      syncAllUI();
      renderBaseTabs();
    });
  }
  const btnScope = document.getElementById('btn-toggle-scope');
  if (btnScope) {
    btnScope.addEventListener('click', () => {
      if (!upg.scope && !upg.scopeOwned && state.money < 180) return showToast('Недостатньо коштів');
      if (!upg.scope && !upg.scopeOwned) state.money -= 180;
      upg.scopeOwned = true;
      upg.scope = !upg.scope;
      updateScopeUI();
      buildFirstPersonWeaponMesh(activeId);
      saveGameProgress(false);
      syncAllUI();
      renderBaseTabs();
    });
  }
  const btnSupp = document.getElementById('btn-toggle-supp');
  if (btnSupp) {
    btnSupp.addEventListener('click', () => {
      if (!upg.suppressor && !upg.supOwned && state.money < 220) return showToast('Недостатньо коштів');
      if (!upg.suppressor && !upg.supOwned) state.money -= 220;
      upg.supOwned = true;
      upg.suppressor = !upg.suppressor;
      buildFirstPersonWeaponMesh(activeId);
      saveGameProgress(false);
      syncAllUI();
      renderBaseTabs();
    });
  }

  customEl.querySelectorAll('[data-buy-skin]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const sId = btn.getAttribute('data-buy-skin');
      const sk = SKINS[sId];
      if (state.money < sk.price) return showToast('Недостатньо коштів');
      state.money -= sk.price;
      state.ownedSkins.push(sId);
      upg.skin = sId;
      buildFirstPersonWeaponMesh(activeId);
      playSound('coin');
      saveGameProgress(false);
      syncAllUI();
      renderBaseTabs();
    });
  });

  customEl.querySelectorAll('[data-apply-skin]').forEach((btn) => {
    btn.addEventListener('click', () => {
      upg.skin = btn.getAttribute('data-apply-skin');
      buildFirstPersonWeaponMesh(activeId);
      saveGameProgress(false);
      renderBaseTabs();
    });
  });

  const sellEl = document.getElementById('basetab-sell');
  let sum = 0;
  state.trophies.forEach((t) => { sum += Math.round(t.value * 1.2); });

  sellEl.innerHTML = `
    <div class="p-3 rounded bg-white/[0.04] border border-white/10 flex flex-wrap items-center justify-between gap-2">
      <div class="text-xs font-bold text-slate-200">Оцінка здобичі на базі (+20%): <span class="text-white font-extrabold">${sum} грн</span></div>
      <div class="flex gap-2">
        <button id="btn-buy-bait-base" class="px-3 py-1.5 rounded bg-white/15 text-white font-extrabold text-xs">+2 Прикормки (90 грн)</button>
        <button id="btn-sell-all-base" class="px-3.5 py-1.5 rounded bg-slate-100 text-slate-950 font-extrabold text-xs">Здати все</button>
      </div>
    </div>
    <div class="space-y-1.5">
      ${state.trophies.length === 0
        ? '<div class="text-center py-6 text-xs text-slate-400">Здобич відсутня.</div>'
        : state.trophies.map((t) => `<div class="p-2.5 rounded bg-black/40 flex justify-between text-xs"><span class="text-white font-bold">${t.name}</span><span class="text-slate-200 font-extrabold">${Math.round(t.value * 1.2)} грн</span></div>`).join('')
      }
    </div>
  `;

  document.getElementById('btn-buy-bait-base').addEventListener('click', () => {
    if (state.money < 90) return showToast('Недостатньо коштів');
    state.money -= 90;
    state.baitCount += 2;
    playSound('coin');
    saveGameProgress(false);
    syncAllUI();
    renderBaseTabs();
  });

  document.getElementById('btn-sell-all-base').addEventListener('click', () => {
    if (state.trophies.length === 0) return;
    state.money += sum;
    state.trophies = [];
    playSound('coin');
    saveGameProgress(false);
    syncAllUI();
    renderBaseTabs();
  });
}

