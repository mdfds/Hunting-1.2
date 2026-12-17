'use strict';

'use strict';

// =========================================================================
// 1. ГЛОБАЛЬНІ КОНСТАНТИ ТА ПЕРШИЙ БЛОК ОГОЛОШЕНЬ (СТРОГИЙ ПОРЯДОК)
// =========================================================================
const SAVE_STORAGE_KEY = 'forest_hunt_mobile_save_v3';
const HUD_STORAGE_KEY = 'forest_hunt_mobile_hud_v3';

const WORLD_HALF = 500;
const SOFT_BORDER = WORLD_HALF - 48;
const PLAYER_BORDER = WORLD_HALF - 8;

const BASE_POS = { x: 0, z: 0 };
const BASE_INTERACT_RADIUS = 11.5;
const TANK_POS = { x: 32, z: 28, yaw: -0.55 };

const TOWERS = [];
const CANALS = [110, 290];
const canalX = (base, z) => base + Math.sin(z * 0.014) * 18;

const HUD_IDS = [
  'fire_left', 'fire_right', 'aim', 'reload', 'crouch', 'jump',
  'bait', 'call', 'interact', 'slot1', 'slot2',
  'minimap', 'backpack', 'fullmap', 'joystick', 'binoculars', 'vehicle'
];

const SKINS = {
  classic: { id: 'classic', name: 'Класичний горіх / сталь', price: 0, bodyColor: 0x6b3e1f, metalColor: 0x22262c },
  camo: { id: 'camo', name: 'Лісовий тактичний камуфляж', price: 220, bodyColor: 0x3b5332, metalColor: 0x2a3527 },
  carbon: { id: 'carbon', name: 'Матовий графіт і карбон', price: 340, bodyColor: 0x1c2026, metalColor: 0x111418 },
  amber: { id: 'amber', name: 'Бронза та червоне дерево', price: 480, bodyColor: 0x7c2d12, metalColor: 0xb48327 }
};

const WEAPONS = {
  remington700: {
    id: 'remington700', name: 'Remington 700', price: 0, damage: 105, accuracy: 96, rangeStat: 96, stealth: 32,
    magSize: 5, reloadTime: 2.9, fireInterval: 0.45, boltCycleAfterShot: true, speed: 265, gravityScale: 0.11,
    pellets: 1, spread: 0.0015, scopeFov: 12, adsPos: { x: 0.0, y: -0.1408, z: -0.365 }, ironPos: { x: 0.0, y: -0.036, z: -0.24 },
    noiseRadius: 85, isBow: false, isCrossbow: false, soundType: 'rifle', model: 'bolt'
  },
  izh27: {
    id: 'izh27', name: 'ТОЗ-34', price: 0, damage: 98, accuracy: 68, rangeStat: 48, stealth: 26,
    magSize: 2, reloadTime: 3.4, fireInterval: 0.3, boltCycleAfterShot: false, speed: 170, gravityScale: 0.28,
    pellets: 10, spread: 0.044, scopeFov: 20, adsPos: { x: 0.0, y: -0.304, z: -0.66 }, ironPos: { x: 0.0, y: -0.221, z: -0.68 },
    noiseRadius: 95, isBow: false, isCrossbow: false, soundType: 'shotgun', model: 'break'
  },
  saiga12: {
    id: 'saiga12', name: 'Сайга-12', price: 980, damage: 110, accuracy: 66, rangeStat: 48, stealth: 20,
    magSize: 8, reloadTime: 2.9, fireInterval: 0.34, boltCycleAfterShot: false, speed: 165, gravityScale: 0.3,
    pellets: 9, spread: 0.045, scopeFov: 22,
    // root.scale = 1.6 → ironPos.y = -sightY * 1.6, щоб мушка/цілик = біла точка
    adsPos: { x: 0.0, y: -0.0672, z: -0.30 },
    ironPos: { x: 0, y: -0.112, z: -0.36 },
    noiseRadius: 105, isBow: false, isCrossbow: false, soundType: 'shotgun', model: 'saiga', forceIron: true
  }
};

const ANIMAL_SPECS = {
  hare: { type: 'hare', name: 'Заєць-русак', hp: 32, value: 85, walkSpeed: 2.4, runSpeed: 10.2, detectRadius: 24, scale: 0.88, hitRadius: 0.92, colRadius: 0.65, color: 0x9b866f, accent: 0xf8fafc, aggressive: false },
  fox: { type: 'fox', name: 'Руда лисиця', hp: 52, value: 145, walkSpeed: 3.1, runSpeed: 11.0, detectRadius: 30, scale: 1.02, hitRadius: 1.02, colRadius: 0.78, color: 0xd96b27, accent: 0xf8fafc, aggressive: false },
  deer: { type: 'deer', name: 'Благородний олень', hp: 92, value: 260, walkSpeed: 2.9, runSpeed: 12.2, detectRadius: 38, scale: 1.38, hitRadius: 1.32, colRadius: 1.05, color: 0x8b5a36, accent: 0xefe3d2, aggressive: false },
  boar: { type: 'boar', name: 'Дикий кабан', hp: 118, value: 310, walkSpeed: 2.7, runSpeed: 10.4, detectRadius: 28, scale: 1.26, hitRadius: 1.35, colRadius: 1.0, color: 0x3b2f28, accent: 0xe2e8f0, aggressive: true },
  bear: { type: 'bear', name: 'Бурий ведмідь', hp: 205, value: 520, walkSpeed: 2.5, runSpeed: 9.8, detectRadius: 34, scale: 1.68, hitRadius: 1.56, colRadius: 1.25, color: 0x452b1a, accent: 0x7c573c, aggressive: true }
};

Object.assign(ANIMAL_SPECS, {
  roe: { ...ANIMAL_SPECS.deer, type: 'roe', model: 'deer', name: 'Косуля', hp: 60, value: 210, scale: 1.0, hitRadius: 1.0, colRadius: 0.75, color: 0xa8703f },
  wolf: { ...ANIMAL_SPECS.fox, type: 'wolf', model: 'fox', name: 'Вовк', hp: 85, value: 340, scale: 1.55, hitRadius: 1.3, color: 0x6b7078, aggressive: true },
  lynx: { ...ANIMAL_SPECS.fox, type: 'lynx', model: 'fox', name: 'Рись', hp: 70, value: 420, scale: 1.3, hitRadius: 1.2, color: 0xb98a52 }
});

const BIRD_SPECS = {
  duck: { type: 'duck', name: 'Дика качка (крижень)', hp: 22, value: 75, speed: 12.5, scale: 1.05, hitRadius: 1.4, color: 0x4b5563, headColor: 0x15803d },
  partridge: { type: 'partridge', name: 'Сіра куріпка', hp: 18, value: 65, speed: 11.2, scale: 0.92, hitRadius: 1.3, color: 0x92400e, headColor: 0xd97706 }
};

