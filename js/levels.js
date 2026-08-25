// 关卡：地图数据 + 波次配置
// 格子类型：0空地 1砖墙 2钢墙 3激光墙 4基地 5玩家出生 6敌人出生
const TILE = { EMPTY: 0, BRICK: 1, STEEL: 2, LASER: 3, BASE: 4, PLAYER: 5, SPAWN: 6 };

// 生成一张 32x18 的经典地图
function buildMap() {
  const { cols, rows } = CONFIG;
  const m = Array.from({ length: rows }, () => new Array(cols).fill(TILE.EMPTY));

  // 外围钢墙
  for (let c = 0; c < cols; c++) { m[0][c] = TILE.STEEL; m[rows - 1][c] = TILE.STEEL; }
  for (let r = 0; r < rows; r++) { m[r][0] = TILE.STEEL; m[r][cols - 1] = TILE.STEEL; }

  // 基地（底部中央）及其保护砖墙
  const baseC = 15;
  m[rows - 2][baseC] = TILE.BASE;
  m[rows - 2][baseC + 1] = TILE.BASE;
  m[rows - 3][baseC - 1] = TILE.BRICK; m[rows - 3][baseC] = TILE.BRICK;
  m[rows - 3][baseC + 1] = TILE.BRICK; m[rows - 3][baseC + 2] = TILE.BRICK;

  // 玩家出生点
  m[rows - 3][baseC - 3] = TILE.PLAYER; // 左侧
  m[rows - 3][baseC + 4] = TILE.PLAYER; // 右侧（预留双人）

  // 敌人出生点（顶部）
  m[0][3] = TILE.SPAWN; m[0][15] = TILE.SPAWN; m[0][27] = TILE.SPAWN;

  // 砖墙矩阵（对称装饰，兼顾遮挡）
  const bricks = [
    // 上区
    [2, 1], [2, 2], [3, 1], [3, 2], [5, 11], [5, 12], [6, 11], [6, 12],
    [2, 13], [2, 14], [3, 13], [3, 14], [2, 17], [2, 18], [2, 19], [2, 20],
    [2, 23], [2, 24], [2, 25], [2, 26], [2, 28], [2, 29],
    // 中区
    [5, 5], [5, 6], [6, 5], [6, 6], [7, 5], [7, 6],
    [5, 25], [5, 26], [6, 25], [6, 26], [7, 25], [7, 26],
    [8, 26], [8, 27], [9, 26], [9, 27],
    [10, 1], [10, 2], [11, 1], [11, 2], [12, 1], [12, 2],
    [10, 29], [10, 30], [11, 29], [11, 30], [12, 29], [12, 30],
    // 下区
    [12, 11], [12, 12], [12, 15], [12, 16], [12, 19], [12, 20],
    [14, 5], [14, 6], [14, 25], [14, 26],
    [15, 8], [15, 9], [15, 22], [15, 23],
  ];
  for (const [r, c] of bricks) {
    if (m[r] && m[r][c] === TILE.EMPTY) m[r][c] = TILE.BRICK;
  }

  // 钢墙加固点
  const steels = [[8, 29], [8, 1], [4, 8], [4, 23], [11, 15], [11, 16], [13, 15], [13, 16]];
  for (const [r, c] of steels) {
    if (m[r] && m[r][c] === TILE.EMPTY) m[r][c] = TILE.STEEL;
  }

  // 激光墙（周期明灭）
  const lasers = [[9, 8], [9, 9], [9, 22], [9, 23]];
  for (const [r, c] of lasers) {
    if (m[r] && m[r][c] === TILE.EMPTY) m[r][c] = TILE.LASER;
  }

  return m;
}

const MAP = buildMap();

// 敌人种类列表（供波次随机生成）
const ENEMY_POOL = ['scout', 'grunt', 'heavy', 'sniper', 'kamikaze', 'summoner', 'elite'];

function buildWave(n) {
  const size = Math.min(6 + n * 2, 16);
  const list = [];
  for (let i = 0; i < size; i++) {
    // 越往后敌人越强
    let pool = ENEMY_POOL;
    if (n < 2) pool = ['scout', 'grunt'];
    else if (n < 4) pool = ['scout', 'grunt', 'sniper', 'kamikaze'];
    else if (n < 6) pool = ['grunt', 'heavy', 'sniper', 'kamikaze', 'summoner'];
    else pool = ['heavy', 'sniper', 'summoner', 'elite'];
    const type = pool[Math.floor(Math.random() * pool.length)];
    list.push({ type, delay: i * 0.9 }); // 逐一出场
  }
  return list;
}

// 查询某像素位置所在格子是否阻挡坦克（激光墙不阻挡，但会伤害穿越者）
function isSolidTile(m, px, py) {
  const c = Math.floor(px / CONFIG.tile);
  const r = Math.floor(py / CONFIG.tile);
  if (r < 0 || r >= CONFIG.rows || c < 0 || c >= CONFIG.cols) return true;
  const t = m[r][c];
  return t === TILE.BRICK || t === TILE.STEEL;
}

// 判断坦克（AABB）是否与格子碰撞
function tankHitWall(m, x, y, w, h) {
  return (
    isSolidTile(m, x - w / 2, y - h / 2) ||
    isSolidTile(m, x + w / 2, y - h / 2) ||
    isSolidTile(m, x - w / 2, y + h / 2) ||
    isSolidTile(m, x + w / 2, y + h / 2)
  );
}