// 游戏主控：主循环、场景状态机、碰撞、生成
const SCENE = { MENU: 'MENU', PLAYING: 'PLAYING', PAUSE: 'PAUSE', BOSS_INTRO: 'BOSS_INTRO', UPGRADE: 'UPGRADE', GAME_OVER: 'GAME_OVER', WIN: 'WIN' };

// 强化池
const UPGRADES = [
  { id: 'power', label: '火力强化', desc: '武器等级 +1', apply(p) { p.weaponLevel = Math.min(3, p.weaponLevel + 1); } },
  { id: 'rapid', label: '速射核心', desc: '射击间隔 -20%', apply(p) { p.cooldownMax = Math.max(0.1, p.cooldownMax * 0.8); } },
  { id: 'speed', label: '涡轮推进', desc: '移动速度 +15%', apply(p) { p.speedMul *= 1.15; p.speed = CONFIG.playerSpeed * p.speedMul; } },
  { id: 'shield', label: '能量护盾', desc: '获得 1 层护盾', apply(p) { p.shield = Math.min(3, p.shield + 1); } },
  { id: 'pierce', label: '穿透弹头', desc: '子弹穿透 +1', apply(p) { p.pierce += 1; } },
  { id: 'hp', label: '装甲强化', desc: '生命上限 +1 并回满', apply(p) { p.maxHp += 1; p.hp = p.maxHp; } },
];

const Game = {
  ctx: null,
  state: SCENE.MENU,
  sceneTime: 0,
  player: null,
  enemies: [],
  bullets: [],
  powerups: [],
  boss: null,
  map: null,
  wave: 0,
  score: 0,
  highScore: 0,
  spawnQueue: [],
  spawnTimer: 0,
  freezeTimer: 0,
  shake: 0,
  laserOn: true,
  laserTimer: 0,
  upgradeChoices: [],

  init(ctx) {
    this.ctx = ctx;
    Input.init();
    AudioSys.init();
    this.highScore = parseInt(localStorage.getItem('tank_highscore') || '0', 10);
    this.reset();
  },

  reset() {
    this.player = new Player(CONFIG.center(12), CONFIG.center(15));
    this.enemies = [];
    this.bullets = [];
    this.powerups = [];
    this.boss = null;
    this.map = MAP.map((row) => row.slice());
    this.wave = 0;
    this.score = 0;
    this.spawnQueue = [];
    this.spawnTimer = 0;
    this.freezeTimer = 0;
    this.shake = 0;
    this.laserTimer = 0;
    this.upgradeChoices = [];
  },

  start() {
    this.reset();
    this.wave = 1;
    this.state = SCENE.PLAYING;
    this.loadWave(this.wave);
    AudioSys.resume();
    AudioSys.startBgm();
  },

  loadWave(n) {
    if (n % CONFIG.bossEvery === 0) {
      // Boss 波
      this.state = SCENE.BOSS_INTRO;
      this.sceneTime = 0;
      AudioSys.play('alarm');
    } else {
      this.spawnQueue = buildWave(n);
    }
  },

  // 波次结束 -> 强化选择（或胜利）
  onWaveClear() {
    this.saveScore();
    if (this.wave >= 15) {
      AudioSys.play('bigExplode');
      AudioSys.stopBgm();
      this.state = SCENE.WIN;
      return;
    }
    AudioSys.play('upgrade');
    this.upgradeChoices = this.pickUpgrades();
    this.state = SCENE.UPGRADE;
  },

  pickUpgrades() {
    const shuffled = [...UPGRADES].sort(() => Math.random() - 0.5);
    return shuffled.slice(0, 3);
  },

  applyUpgrade(idx) {
    if (idx >= 0 && idx < this.upgradeChoices.length) {
      this.upgradeChoices[idx].apply(this.player);
    }
    this.wave++;
    this.state = SCENE.PLAYING;
    this.loadWave(this.wave);
  },

  addBullet(b) { this.bullets.push(b); },

  spawnEnemy(type) {
    const spawnCols = [3, 15, 27];
    const c = spawnCols[Math.floor(Math.random() * spawnCols.length)];
    const x = CONFIG.center(c);
    const y = CONFIG.tile + 20;
    const e = new Enemy(x, y, type);
    e.scored = false;
    this.enemies.push(e);
  },

  createBoss() {
    this.boss = new Boss(CONFIG.canvas.width / 2, 70);
  },

  // —— 主更新 ——
  update(dtRaw) {
    const dt = Math.min(dtRaw, 0.05);
    switch (this.state) {
      case SCENE.MENU:
        if (Input.consume('Enter') || Input.consume('Tap')) this.start();
        break;
      case SCENE.PLAYING:
        this.updatePlaying(dt);
        break;
      case SCENE.BOSS_INTRO:
        this.sceneTime += dt;
        if (this.sceneTime >= 2.2) {
          this.createBoss();
          this.state = SCENE.PLAYING;
        }
        break;
      case SCENE.UPGRADE:
        if (Input.consume('Digit1') || Input.consume('Numpad1')) this.applyUpgrade(0);
        else if (Input.consume('Digit2') || Input.consume('Numpad2')) this.applyUpgrade(1);
        else if (Input.consume('Digit3') || Input.consume('Numpad3')) this.applyUpgrade(2);
        break;
      case SCENE.PAUSE:
        if (Input.consume('KeyP') || Input.consume('Escape')) this.state = SCENE.PLAYING;
        break;
      case SCENE.GAME_OVER:
      case SCENE.WIN:
        if (Input.consume('Enter') || Input.consume('Tap')) this.start();
        break;
    }
  },

  updatePlaying(dt) {
    this.sceneTime += dt;
    if (Input.consume('KeyP') || Input.consume('Escape')) { this.state = SCENE.PAUSE; return; }

    // 激光墙周期明灭
    this.laserTimer += dt;
    if (this.laserTimer > 1.6) { this.laserTimer = 0; this.laserOn = !this.laserOn; }

    // 冰冻
    this.freezeTimer = Math.max(0, this.freezeTimer - dt);
    const frozen = this.freezeTimer > 0;

    // 玩家
    this.player.update(dt, this.map, (b) => this.addBullet(b));

    // 敌人（冰冻时减速）
    for (const e of this.enemies) {
      e.speed = frozen ? e.cfg.speed * 0.25 : e.cfg.speed;
      e.update(dt, this.map, this.player, (b) => this.addBullet(b), (t, x, y) => {
        const ne = new Enemy(x, y, t); ne.scored = false; this.enemies.push(ne);
      });
    }

    // Boss
    if (this.boss && this.boss.alive) {
      this.boss.update(dt, this.player, (b) => this.addBullet(b));
    }

    // 子弹
    this.updateBullets(dt);

    // 道具
    for (const p of this.powerups) {
      p.update(dt);
      if (p.alive && dist(p.x, p.y, this.player.x, this.player.y) < 26) {
        p.alive = false;
        AudioSys.play('pickup');
        const fx = p.apply(this.player);
        if (fx.freeze) { this.freezeTimer = 3; Particles.spawn('ring', this.player.x, this.player.y, { color: '#7fdfff', count: 24, size: 10 }); }
        if (fx.nuke) { this.nukeAll(); }
      }
    }

    // 移除死亡对象
    this.cleanup();

    // 激光墙伤害（玩家/敌人踩到）
    this.applyLaserDamage();

    // 波次/胜负判定
    this.checkWave(dt);
    this.checkGameOver();

    // 粒子
    Particles.update(dt);
    // 屏幕震动衰减
    this.shake = Math.max(0, this.shake - dt * 30);
  },

  updateBullets(dt) {
    for (const b of this.bullets) {
      if (!b.alive) continue;
      b.update(dt);

      // 子弹 vs 墙
      const c = Math.floor(b.x / CONFIG.tile);
      const r = Math.floor(b.y / CONFIG.tile);
      if (r >= 0 && r < CONFIG.rows && c >= 0 && c < CONFIG.cols) {
        const t = this.map[r][c];
        if (t === TILE.BRICK) {
          this.map[r][c] = TILE.EMPTY;
          Particles.spawn('spark', b.x, b.y, { color: '#b388ff', count: 6 });
          b.alive = false;
        } else if (t === TILE.STEEL) {
          Particles.spawn('spark', b.x, b.y, { color: '#ffffff', count: 4 });
          b.alive = false;
        } else if (t === TILE.BASE) {
          this.destroyBase(b);
        }
      }

      // 子弹 vs 玩家 / 敌人 / Boss
      if (b.owner === 'player') this.bulletHitTarget(b, this.enemies);
      else if (b.owner === 'enemy') {
        if (this.hitPlayer(b)) b.alive = false;
      }
    }
  },

  hitPlayer(b) {
    const p = this.player;
    if (!p.alive) return false;
    if (Math.abs(b.x - p.x) < p.w / 2 + b.radius && Math.abs(b.y - p.y) < p.h / 2 + b.radius) {
      p.takeDamage(b.damage);
      return true;
    }
    return false;
  },

  bulletHitTarget(b, targets) {
    // 普通弹
    for (const t of targets) {
      if (!t.alive) continue;
      if (Math.abs(b.x - t.x) < t.w / 2 + b.radius && Math.abs(b.y - t.y) < t.h / 2 + b.radius) {
        t.takeDamage(b.damage);
        b.pierce--;
        if (b.pierce <= 0) { b.alive = false; return; }
      }
    }
    // Boss
    if (this.boss && this.boss.alive) {
      const bb = this.boss;
      if (Math.abs(b.x - bb.x) < bb.w / 2 + b.radius && Math.abs(b.y - bb.y) < bb.h / 2 + b.radius) {
        bb.takeDamage(b.damage);
        b.alive = false;
      }
    }
  },

  destroyBase(b) {
    // 基地被摧毁 -> 游戏结束
    if (!this.findBase()) return;
    AudioSys.play('bigExplode');
    Particles.spawn('explode', this.baseX, this.baseY, { color: '#00ff9d', count: 30, size: 14 });
    for (const [r, c] of this.baseCells) this.map[r][c] = TILE.EMPTY;
    b.alive = false;
    this.baseCells = [];
    this.player.hp = 0;
    this.player.alive = false; // 直接失败
  },

  findBase() {
    if (this.baseCells && this.baseCells.length) return true;
    this.baseCells = [];
    for (let r = 0; r < CONFIG.rows; r++) {
      for (let c = 0; c < CONFIG.cols; c++) {
        if (this.map[r][c] === TILE.BASE) {
          this.baseCells.push([r, c]);
          this.baseX = CONFIG.center(c);
          this.baseY = CONFIG.center(r);
        }
      }
    }
    return this.baseCells.length > 0;
  },

  nukeAll() {
    AudioSys.play('bigExplode');
    for (const e of this.enemies) {
      if (e.alive) { e.alive = false; e.scored = true; this.score += e.cfg.score; Particles.spawn('explode', e.x, e.y, { color: e.color, count: 12 }); }
    }
    this.shake = 20;
  },

  applyLaserDamage() {
    if (!this.laserOn) return;
    for (let r = 0; r < CONFIG.rows; r++) {
      for (let c = 0; c < CONFIG.cols; c++) {
        if (this.map[r][c] !== TILE.LASER) continue;
        const px = CONFIG.center(c), py = CONFIG.center(r);
        if (dist(px, py, this.player.x, this.player.y) < 22) this.player.takeDamage(1);
        for (const e of this.enemies) {
          if (e.alive && dist(px, py, e.x, e.y) < e.w / 2) e.takeDamage(1);
        }
      }
    }
  },

  cleanup() {
    // 记录死亡敌人得分与掉落
    for (const e of this.enemies) {
      if (!e.alive && !e.scored) {
        e.scored = true;
        this.score += e.cfg.score;
        const drop = randomDrop(e.x, e.y, 0.3);
        if (drop) this.powerups.push(drop);
      }
    }
    this.enemies = this.enemies.filter((e) => e.alive);
    this.bullets = this.bullets.filter((b) => b.alive);
    this.powerups = this.powerups.filter((p) => p.alive);
  },

  checkWave(dt) {
    // 非 Boss 波：清空生成队列与敌人
    if (this.spawnQueue.length > 0) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        const next = this.spawnQueue.shift();
        this.spawnEnemy(next.type);
        this.spawnTimer = next.delay;
      }
      return;
    }
    const bossActive = this.boss && this.boss.alive;
    if (bossActive) {
      // Boss 被击杀才结算
      if (!this.boss.alive) {
        this.score += 1000;
        this.boss = null;
        this.shake = 24;
        this.onWaveClear();
      }
      return;
    }
    if (this.enemies.length === 0) {
      this.onWaveClear();
    }
  },

  checkGameOver() {
    if (!this.player.alive && this.state === SCENE.PLAYING) {
      this.state = SCENE.GAME_OVER;
      this.saveScore();
      AudioSys.stopBgm();
    }
  },

  saveScore() {
    if (this.score > this.highScore) {
      this.highScore = this.score;
      localStorage.setItem('tank_highscore', String(this.highScore));
    }
  },

  // —— 渲染 ——
  render() {
    const ctx = this.ctx;
    if (!ctx) return;
    ctx.clearRect(0, 0, CONFIG.canvas.width, CONFIG.canvas.height);

    // 屏幕震动
    ctx.save();
    if (this.shake > 0) {
      ctx.translate(rand(-this.shake, this.shake) * 0.5, rand(-this.shake, this.shake) * 0.5);
    }

    this.drawGrid(ctx);
    this.drawMap(ctx);
    for (const p of (this.powerups || [])) p.draw(ctx);
    for (const e of (this.enemies || [])) e.draw(ctx);
    for (const b of (this.bullets || [])) b.draw(ctx);
    if (this.player && this.player.alive) this.player.draw(ctx);
    if (this.boss && this.boss.alive) this.boss.draw(ctx);
    Particles.draw(ctx);

    ctx.restore();

    // UI（不受震动影响）
    switch (this.state) {
      case SCENE.MENU: UI.drawMenu(ctx); break;
      case SCENE.PLAYING: UI.drawHUD(ctx, this); break;
      case SCENE.BOSS_INTRO: UI.drawHUD(ctx, this); UI.drawBossIntro(ctx, this); break;
      case SCENE.PAUSE: UI.drawHUD(ctx, this); UI.drawPause(ctx); break;
      case SCENE.UPGRADE: UI.drawUpgrade(ctx, this); break;
      case SCENE.GAME_OVER: UI.drawGameOver(ctx, this); break;
      case SCENE.WIN: UI.drawWin(ctx, this); break;
    }
  },

  drawGrid(ctx) {
    const { width, height, tile } = CONFIG;
    ctx.strokeStyle = CONFIG.colors.grid;
    ctx.lineWidth = 1;
    for (let x = 0; x <= width; x += tile) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, height); ctx.stroke();
    }
    for (let y = 0; y <= height; y += tile) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(width, y); ctx.stroke();
    }
  },

  drawMap(ctx) {
    if (!this.map) return;
    const { tile } = CONFIG;
    const C = CONFIG.colors;
    for (let r = 0; r < CONFIG.rows; r++) {
      for (let c = 0; c < CONFIG.cols; c++) {
        const t = this.map[r][c];
        const x = c * tile, y = r * tile;
        if (t === TILE.BRICK) {
          ctx.fillStyle = C.brick;
          ctx.fillRect(x, y, tile, tile);
          ctx.strokeStyle = 'rgba(138,43,226,0.6)';
          ctx.lineWidth = 1;
          ctx.strokeRect(x + 2, y + 2, tile - 4, tile - 4);
        } else if (t === TILE.STEEL) {
          ctx.fillStyle = C.steel;
          ctx.fillRect(x, y, tile, tile);
          ctx.strokeStyle = 'rgba(255,255,255,0.5)';
          ctx.strokeRect(x + 2, y + 2, tile - 4, tile - 4);
        } else if (t === TILE.BASE) {
          ctx.save();
          ctx.shadowBlur = 12;
          ctx.shadowColor = C.base;
          ctx.fillStyle = C.base;
          ctx.fillRect(x + 4, y + 4, tile - 8, tile - 8);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(x + tile/2 - 4, y + tile/2 - 4, 8, 8);
          ctx.restore();
        } else if (t === TILE.LASER) {
          ctx.save();
          ctx.fillStyle = this.laserOn ? C.laser : 'rgba(255,0,85,0.3)';
          ctx.shadowBlur = this.laserOn ? 16 : 4;
          ctx.shadowColor = C.laser;
          ctx.fillRect(x + tile/2 - 2, y, 4, tile);
          ctx.restore();
        } else if (t === TILE.SPAWN || t === TILE.PLAYER) {
          ctx.fillStyle = 'rgba(0,240,255,0.15)';
          ctx.fillRect(x + 2, y + 2, tile - 4, tile - 4);
        }
      }
    }
    // 护盾/出生标记
  },
};