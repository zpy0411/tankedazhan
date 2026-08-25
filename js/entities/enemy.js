// 敌人坦克：多种 AI 类型
// 敌人类型配置
const ENEMY_TYPES = {
  scout:     { hp: 1, speed: 105, color: '#00ffbb', cooldown: 2.2, size: 24, score: 100 },
  grunt:     { hp: 2, speed: 66,  color: '#ff2d55', cooldown: 1.5, size: 26, score: 150 },
  heavy:     { hp: 5, speed: 40,  color: '#b388ff', cooldown: 1.8, size: 30, score: 300 },
  sniper:    { hp: 2, speed: 48,  color: '#ff00e6', cooldown: 2.8, size: 26, score: 250 },
  kamikaze:  { hp: 1, speed: 150, color: '#ffe600', cooldown: 0,   size: 24, score: 200 },
  summoner:  { hp: 3, speed: 46,  color: '#00ff9d', cooldown: 3.0, size: 28, score: 350 },
  elite:     { hp: 4, speed: 60,  color: '#ff9a3c', cooldown: 1.3, size: 27, score: 400 },
};

class Enemy extends Tank {
  constructor(x, y, type) {
    const cfg = ENEMY_TYPES[type];
    super(x, y, {
      w: cfg.size, h: cfg.size,
      speed: cfg.speed,
      hp: cfg.hp,
      color: cfg.color,
      cooldown: cfg.cooldown,
    });
    this.type = type;
    this.cfg = cfg;
    this.summonCooldown = 0;
    this.wanderAngle = rand(0, Math.PI * 2);
  }

  update(dt, map, player, addBullet, addEnemy) {
    if (!this.alive) return;
    this.cooldown -= dt;
    this.summonCooldown -= dt;
    this.moveTimer -= dt;

    const dx = player.x - this.x;
    const dy = player.y - this.y;
    const distToPlayer = Math.hypot(dx, dy);
    const toPlayer = angleTo(this.x, this.y, player.x, player.y);

    let mvx = 0, mvy = 0;

    switch (this.type) {
      case 'scout':
        // 冲向玩家
        mvx = Math.cos(toPlayer); mvy = Math.sin(toPlayer);
        if (this.canShoot()) this.fireToward(toPlayer, 1, addBullet);
        break;

      case 'grunt':
        // 随机游走 + 射击
        if (this.moveTimer <= 0) { this.wanderAngle = rand(0, Math.PI*2); this.moveTimer = rand(1, 2.5); }
        mvx = Math.cos(this.wanderAngle); mvy = Math.sin(this.wanderAngle);
        if (distToPlayer < 260 && this.canShoot()) this.fireToward(toPlayer, 1, addBullet);
        break;

      case 'heavy':
        // 慢速逼近 + 二连/散射
        mvx = Math.cos(toPlayer) * 0.6; mvy = Math.sin(toPlayer) * 0.6;
        if (distToPlayer < 320 && this.canShoot()) {
          if (Math.random() < 0.5) this.fireFan(toPlayer, 3, addBullet);
          else { this.fireToward(toPlayer, 1, addBullet); this.fireToward(toPlayer + 0.15, 1, addBullet); }
        }
        break;

      case 'sniper':
        // 远程狙击，保持距离
        if (distToPlayer > 220) { mvx = Math.cos(toPlayer)*0.5; mvy = Math.sin(toPlayer)*0.5; }
        else { mvx = -Math.cos(toPlayer)*0.5; mvy = -Math.sin(toPlayer)*0.5; }
        if (this.canShoot()) this.fireToward(toPlayer, 1, addBullet, { speed: 340, radius: 4 });
        break;

      case 'kamikaze':
        // 冲向玩家，接触自爆
        mvx = Math.cos(toPlayer); mvy = Math.sin(toPlayer);
        if (distToPlayer < 30) this.explode(player);
        break;

      case 'summoner':
        // 远程召唤
        if (distToPlayer > 180) { mvx = Math.cos(toPlayer)*0.4; mvy = Math.sin(toPlayer)*0.4; }
        if (this.summonCooldown <= 0 && this.alive) {
          this.summonCooldown = 6;
          addEnemy('scout', this.x + 30, this.y);
          addEnemy('scout', this.x - 30, this.y);
          Particles.spawn('ring', this.x, this.y, { color: this.color, count: 12, size: 8 });
        }
        if (this.canShoot()) this.fireToward(toPlayer, 1, addBullet);
        break;

      case 'elite':
        // 扇形三连
        mvx = Math.cos(toPlayer); mvy = Math.sin(toPlayer);
        if (this.canShoot()) this.fireFan(toPlayer, 3, addBullet);
        break;
    }

    this.move(dt, mvx, mvy, map);
  }

  fireToward(angle, n, addBullet, opts = {}) {
    this.cooldown = this.cfg.cooldown;
    for (let i = 0; i < n; i++) {
      addBullet(new Bullet(this.x, this.y, angle, {
        owner: 'enemy',
        damage: 1,
        color: this.color,
        speed: opts.speed || CONFIG.enemyBulletSpeed,
        radius: opts.radius || 3,
      }));
    }
  }

  fireFan(angle, n, addBullet) {
    this.cooldown = this.cfg.cooldown;
    for (let i = 0; i < n; i++) {
      const a = angle + (i - (n - 1) / 2) * 0.25;
      addBullet(new Bullet(this.x, this.y, a, { owner: 'enemy', damage: 1, color: this.color }));
    }
  }

  explode(player) {
    if (!this.alive) return;
    this.alive = false;
    AudioSys.play('explode');
    Particles.spawn('explode', this.x, this.y, { color: this.color, count: 24, size: 12 });
    // 范围伤害
    if (Math.hypot(player.x-this.x, player.y-this.y) < 60) player.takeDamage(1);
  }

  die() {
    super.die();
    AudioSys.play('explode');
    Particles.spawn('explode', this.x, this.y, { color: this.color, count: 18, size: 10 });
  }
}