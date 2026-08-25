// 子弹/弹幕
let nextId = 1;

class Bullet {
  constructor(x, y, angle, opts = {}) {
    this.id = nextId++;
    this.x = x;
    this.y = y;
    this.speed = opts.speed ?? CONFIG.bulletSpeed;
    this.angle = angle;
    this.vx = Math.cos(angle) * this.speed;
    this.vy = Math.sin(angle) * this.speed;
    this.owner = opts.owner ?? 'enemy'; // 'player' | 'enemy'
    this.damage = opts.damage ?? 1;
    this.color = opts.color ?? (this.owner === 'player' ? CONFIG.colors.bulletPlayer : CONFIG.colors.bulletEnemy);
    this.radius = opts.radius ?? 3;
    this.type = opts.type ?? 'normal'; // normal | homing | pierce | explosion
    this.pierce = opts.pierce ?? 1;    // 可穿透次数（每命中一次-1）
    this.target = opts.target ?? null; // 追踪目标
    this.life = opts.life ?? 5;
    this.alive = true;
  }

  update(dt) {
    if (this.type === 'homing' && this.target && this.target.alive) {
      const a = angleTo(this.x, this.y, this.target.x, this.target.y);
      const diff = a - this.angle;
      // 平滑转向
      this.angle += Math.atan2(Math.sin(diff), Math.cos(diff)) * 3 * dt;
      this.vx = Math.cos(this.angle) * this.speed;
      this.vy = Math.sin(this.angle) * this.speed;
    }
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.life -= dt;
    if (this.life <= 0) this.alive = false;

    // 出界
    if (this.x < -10 || this.x > CONFIG.canvas.width + 10 ||
        this.y < -10 || this.y > CONFIG.canvas.height + 10) {
      this.alive = false;
    }
  }

  draw(ctx) {
    ctx.save();
    ctx.shadowBlur = 10;
    ctx.shadowColor = this.color;
    ctx.fillStyle = this.color;

    // 拖尾
    ctx.globalAlpha = 0.4;
    ctx.beginPath();
    ctx.arc(this.x - this.vx * 0.02, this.y - this.vy * 0.02, this.radius * 1.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    // 弹头
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.fill();

    // 核芯
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius * 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.shadowBlur = 0;
  }
}