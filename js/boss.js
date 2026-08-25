// Boss 系统：多阶段弹幕 + 护盾/弱点
class Boss {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.w = 90;
    this.h = 70;
    this.maxHp = 500;
    this.hp = this.maxHp;
    this.shield = 120;       // 护盾值，打光后暴露弱点
    this.shieldMax = 120;
    this.shieldRegen = 8;    // 每秒回复
    this.exposed = false;    // 弱点暴露
    this.exposeTimer = 0;
    this.alive = true;
    this.color = CONFIG.colors.boss;
    this.t = 0;
    this.phase = 1;
    this.spiralAngle = 0;
    this.rainTimer = 0;
    this.laserTimer = 0;
    this.laserActive = 0;
    this.laserY = 0;
    this.flash = 0;
  }

  getPhase() {
    const p = this.hp / this.maxHp;
    return p > 0.66 ? 1 : p > 0.33 ? 2 : 3;
  }

  update(dt, player, addBullet) {
    if (!this.alive) return;
    this.t += dt;
    this.phase = this.getPhase();
    this.flash = Math.max(0, this.flash - dt);

    // 护盾回复与暴露计时
    if (!this.exposed) {
      this.shield = Math.min(this.shieldMax, this.shield + this.shieldRegen * dt);
    } else {
      this.exposeTimer -= dt;
      if (this.exposeTimer <= 0) { this.exposed = false; this.shield = this.shieldMax * 0.4; }
    }

    // 缓慢左右漂移
    this.x += Math.sin(this.t * 0.5) * 40 * dt;

    // —— 弹幕模式（按阶段叠加）——
    this.emitPatterns(dt, player, addBullet);
  }

  emitPatterns(dt, player, addBullet) {
    const emitters = [];

    // 阶段 1：环形弹 + 扇形弹
    if (this.phase >= 1) {
      if (Math.floor(this.t * 2) !== Math.floor((this.t - dt) * 2)) {
        emitters.push(() => this.ring(player, addBullet, 12));
      }
      if (this.t % 3 < dt) emitters.push(() => this.fan(player, addBullet, 7));
    }

    // 阶段 2：螺旋弹 + 追踪弹
    if (this.phase >= 2) {
      this.spiralAngle += dt * 1.5;
      if (this.t % 0.12 < dt) emitters.push(() => this.spiral(addBullet));
      if (Math.floor(this.t * 1.2) !== Math.floor((this.t - dt) * 1.2)) {
        emitters.push(() => this.homing(player, addBullet, 3));
      }
    }

    // 阶段 3：激光扫射 + 随机弹雨
    if (this.phase >= 3) {
      this.laserSweep(dt, player, addBullet, emitters);
      if (Math.floor(this.t * 2.5) !== Math.floor((this.t - dt) * 2.5)) {
        emitters.push(() => this.rain(addBullet, 5));
      }
    }

    emitters.forEach((e) => e());
  }

  // 环形弹
  ring(player, addBullet, n) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      addBullet(new Bullet(this.x, this.y, a, { owner: 'enemy', damage: 1, color: '#ff00e6', speed: 150 }));
    }
    AudioSys.play('hit');
  }

  // 扇形弹
  fan(player, addBullet, n) {
    const base = angleTo(this.x, this.y, player.x, player.y);
    for (let i = 0; i < n; i++) {
      const a = base + (i - (n - 1) / 2) * 0.2;
      addBullet(new Bullet(this.x, this.y, a, { owner: 'enemy', damage: 1, color: '#ff2d55', speed: 200 }));
    }
  }

  // 螺旋弹
  spiral(addBullet) {
    const a = this.spiralAngle;
    addBullet(new Bullet(this.x, this.y, a, { owner: 'enemy', damage: 1, color: '#b388ff', speed: 170 }));
    addBullet(new Bullet(this.x, this.y, a + Math.PI, { owner: 'enemy', damage: 1, color: '#b388ff', speed: 170 }));
  }

  // 追踪弹
  homing(player, addBullet, n) {
    for (let i = 0; i < n; i++) {
      const a = rand(0, Math.PI * 2);
      const b = new Bullet(this.x, this.y, a, {
        owner: 'enemy', damage: 1, color: '#ffe600', speed: 110, type: 'homing',
      });
      b.target = player;
      addBullet(b);
    }
  }

  // 激光扫射（简化：水平带预警后伤害）
  laserSweep(dt, player, addBullet, emitters) {
    this.laserTimer -= dt;
    if (this.laserActive > 0) {
      this.laserActive -= dt;
      // 激光带持续伤害
      if (Math.abs(player.y - this.laserY) < 14) player.takeDamage(1);
      if (this.laserActive <= 0) this.laserTimer = 3;
    } else if (this.laserTimer <= 0) {
      this.laserY = CONFIG.canvas.height / 2;
      this.laserActive = 1.2;
      this.laserTimer = 5;
      AudioSys.play('laser');
    }
  }

  // 随机弹雨
  rain(addBullet, n) {
    for (let i = 0; i < n; i++) {
      const x = rand(20, CONFIG.canvas.width - 20);
      addBullet(new Bullet(x, 0, Math.PI / 2, { owner: 'enemy', damage: 1, color: '#00f0ff', speed: 220 }));
    }
  }

  // 吃伤害：护盾 > 本体，弱点 2x
  takeDamage(n) {
    this.flash = 0.12;
    if (this.exposed) {
      this.hp -= n * 2;
    } else {
      this.shield -= n;
      if (this.shield <= 0) { this.shield = 0; this.exposed = true; this.exposeTimer = 4; AudioSys.play('alarm'); }
    }
    if (this.hp <= 0) { this.hp = 0; this.die(); }
  }

  die() {
    this.alive = false;
    AudioSys.play('bigExplode');
    for (let i = 0; i < 6; i++) {
      Particles.spawn('explode', this.x + rand(-40,40), this.y + rand(-30,30), { color: this.color, count: 20, size: 14 });
    }
  }

  draw(ctx) {
    if (!this.alive) return;
    const { x, y, w, h } = this;
    ctx.save();
    ctx.shadowBlur = 24;
    ctx.shadowColor = this.exposed ? '#00ff9d' : this.color;

    // 主体
    ctx.fillStyle = 'rgba(20,10,30,0.95)';
    ctx.strokeStyle = this.exposed ? '#00ff9d' : this.color;
    ctx.lineWidth = 3;
    const grd = ctx.createLinearGradient(x, y-h/2, x, y+h/2);
    grd.addColorStop(0, this.exposed ? '#00ff9d' : this.color);
    grd.addColorStop(1, '#0a0e17');
    ctx.fillStyle = grd;

    // 机甲轮廓（六边形）
    ctx.beginPath();
    ctx.moveTo(x - w/2, y);
    ctx.lineTo(x - w/3, y - h/2);
    ctx.lineTo(x + w/3, y - h/2);
    ctx.lineTo(x + w/2, y);
    ctx.lineTo(x + w/3, y + h/2);
    ctx.lineTo(x - w/3, y + h/2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 弱点核心
    ctx.shadowBlur = 30;
    ctx.shadowColor = '#00ff9d';
    ctx.fillStyle = this.exposed ? '#ffffff' : '#00ff9d';
    ctx.beginPath();
    ctx.arc(x, y, 12 + Math.sin(this.t * 5) * 2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
    ctx.shadowBlur = 0;

    if (this.flash > 0) {
      ctx.save();
      ctx.globalAlpha = 0.4;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(x, y, w/2, 0, Math.PI*2);
      ctx.fill();
      ctx.restore();
    }
  }
}