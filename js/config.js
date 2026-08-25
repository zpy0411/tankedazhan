// 全局配置与常量 —— 调参都集中在这里
const CONFIG = {
  canvas: { width: 960, height: 540, bg: '#0a0e17' },

  // —— 赛博配色 ——
  colors: {
    bg: '#0a0e17',
    grid: 'rgba(0,240,255,0.06)',
    neonCyan: '#00f0ff',
    neonMagenta: '#ff00e6',
    neonPurple: '#8a2be2',
    neonGreen: '#00ff9d',
    neonYellow: '#ffe600',
    player: '#00f0ff',
    enemy: '#ff2d55',
    boss: '#ff00e6',
    bulletPlayer: '#00ff9d',
    bulletEnemy: '#ff2d55',
    brick: '#3a1f5e',
    steel: '#6c7a9c',
    laser: '#ff0055',
    base: '#00ff9d',
  },

  // —— 地图与物理 ——
  tile: 30,                 // 格子尺寸 px
  cols: 32,                 // 960/30
  rows: 18,                 // 540/30

  // —— 玩家 ——
  playerSpeed: 170,         // px/秒
  bulletSpeed: 440,
  playerCooldown: 0.32,     // 射击间隔（秒）
  maxPlayerHp: 5,

  // —— 敌人默认 ——
  enemySpeed: 60,
  enemyBulletSpeed: 220,

  // —— 波次 ——
  bossEvery: 5,             // 每 N 波一个 Boss

  // —— 特效 ——
  glow: { shadowBlur: 16, shadowColor: 'rgba(0,240,255,0.9)' },

  // —— 调色剂：地图格子像素坐标
  tilePx: (c) => c * 30,
  center: (c) => c * 30 + 15,
};

// —— 工具函数 ——
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rand = (a, b) => a + Math.random() * (b - a);
const randInt = (a, b) => Math.floor(rand(a, b + 1));
const dist = (x1, y1, x2, y2) => Math.hypot(x2 - x1, y2 - y1);
function choice(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function angleTo(x1, y1, x2, y2) { return Math.atan2(y2 - y1, x2 - x1); }