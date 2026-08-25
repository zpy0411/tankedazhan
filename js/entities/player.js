// 玩家坦克
class Player extends Tank {
  constructor(x, y) {
    super(x, y, {
      w: 26, h: 26,
      speed: CONFIG.playerSpeed,
      hp: CONFIG.maxPlayerHp,
      color: CONFIG.colors.player,
      cooldown: CONFIG.playerCooldown,
    });
    this.weaponLevel = 1;  // 1 单发 / 2 双发 / 3 三发散射
    this.pierce = 0;       // 额外穿透
    this.shield = 0;       // 护盾层数
    this.invincible = 0;   // 受击无敌时间
    this.speedMul = 1;
  }

  update(dt, map, addBullet) {
    if (!this.alive) return;
    this.cooldown -= dt;
    this.invincible -= dt;

    // 移动输入
    let dx = 0, dy = 0;
    if (Input.isDown('ArrowUp','KeyW','TouchUp')) dy -= 1;
    if (Input.isDown('ArrowDown','KeyS','TouchDown')) dy += 1;
    if (Input.isDown('ArrowLeft','KeyA','TouchLeft')) dx -= 1;
    if (Input.isDown('ArrowRight','KeyD','TouchRight')) dx += 1;
    if (dx || dy) {
      this.move(dt, dx, dy, map);
      // 移动拖尾
      if (Math.random() < 0.5) {
        Particles.emitDir(this.x, this.y, Math.atan2(dy, dx) + Math.PI, this.color, 1, 60);
      }
    }

    // 射击
    const fire = Input.isDown('Space','KeyJ','TouchFire');
    if (fire && this.canShoot()) {
      this.shoot(addBullet);
    }
  }

  shoot(addBullet) {
    this.cooldown = this.cooldownMax;
    AudioSys.play('shoot');

    const baseAngle = { up: -Math.PI/2, down: Math.PI/2, left: Math.PI, right: 0 }[this.dir];
    const muzzle = 18;
    const mx = this.x + Math.cos(baseAngle) * muzzle;
    const my = this.y + Math.sin(baseAngle) * muzzle;

    const angles = [];
    if (this.weaponLevel === 1) angles.push(baseAngle);
    else if (this.weaponLevel === 2) angles.push(baseAngle - 0.12, baseAngle + 0.12);
    else angles.push(baseAngle - 0.22, baseAngle, baseAngle + 0.22);

    for (const a of angles) {
      addBullet(new Bullet(mx, my, a, {
        owner: 'player',
        pierce: this.pierce + 1,
        color: CONFIG.colors.bulletPlayer,
      }));
    }
    Particles.emitDir(mx, my, baseAngle, this.color, 5, 160);
  }

  takeDamage(n) {
    if (this.invincible > 0) return;
    if (this.shield > 0) {
      this.shield--;
      this.invincible = 1;
      AudioSys.play('shield');
      Particles.spawn('ring', this.x, this.y, { color: '#00ff9d', count: 20, size: 6 });
      return;
    }
    AudioSys.play('damage');
    this.invincible = 1;
    super.takeDamage(n);
    Particles.spawn('spark', this.x, this.y, { color: this.color, count: 16 });
  }

  draw(ctx) {
    super.draw(ctx);
    // 护盾光环
    if (this.shield > 0) {
      ctx.save();
      ctx.shadowBlur = 14;
      ctx.shadowColor = '#00ff9d';
      ctx.strokeStyle = '#00ff9d';
      ctx.globalAlpha = 0.6 + Math.sin(performance.now() / 150) * 0.2;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(this.x, this.y, 20, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      ctx.shadowBlur = 0;
    }
  }
}