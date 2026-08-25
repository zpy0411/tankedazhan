// 坦克基类（玩家/敌人共用）
class Tank {
  constructor(x, y, opts = {}) {
    this.x = x;
    this.y = y;
    this.w = opts.w ?? 26;
    this.h = opts.h ?? 26;
    this.speed = opts.speed ?? CONFIG.enemySpeed;
    this.hp = opts.hp ?? 1;
    this.maxHp = this.hp;
    this.color = opts.color ?? CONFIG.colors.enemy;
    this.dir = 'up'; // up/down/left/right
    this.cooldown = 0;
    this.cooldownMax = opts.cooldown ?? 1.5;
    this.alive = true;
    this.moveTimer = 0; // AI 换向计时
  }

  // 归一化移动，做碰撞检测（轴分离，可贴墙滑动）
  move(dt, dx, dy, map) {
    if (dx === 0 && dy === 0) return;
    const len = Math.hypot(dx, dy);
    dx /= len; dy /= len;

    // 更新朝向
    if (Math.abs(dx) > Math.abs(dy)) this.dir = dx > 0 ? 'right' : 'left';
    else this.dir = dy > 0 ? 'down' : 'up';

    const step = this.speed * dt;

    // X 轴
    const nx = this.x + dx * step;
    if (!tankHitWall(map, nx, this.y, this.w, this.h)) this.x = nx;
    // Y 轴
    const ny = this.y + dy * step;
    if (!tankHitWall(map, this.x, ny, this.w, this.h)) this.y = ny;

    // 边界约束
    const margin = this.w / 2 + 2;
    this.x = clamp(this.x, margin, CONFIG.canvas.width - margin);
    this.y = clamp(this.y, margin, CONFIG.canvas.height - margin);
  }

  takeDamage(n) {
    this.hp -= n;
    if (this.hp <= 0) { this.hp = 0; this.die(); }
  }

  die() {
    this.alive = false;
  }

  canShoot() { return this.cooldown <= 0; }

  draw(ctx) {
    const { x, y, w, h } = this;
    ctx.save();
    ctx.translate(x, y);
    // 朝向旋转
    const rot = { up: 0, down: Math.PI, left: -Math.PI / 2, right: Math.PI / 2 }[this.dir];
    ctx.rotate(rot);

    ctx.shadowBlur = CONFIG.glow.shadowBlur;
    ctx.shadowColor = this.color;

    // 履带
    ctx.fillStyle = this.color;
    ctx.fillRect(-w/2, -h/2, w/5, h);
    ctx.fillRect(w/2 - w/5, -h/2, w/5, h);

    // 车身
    ctx.fillStyle = 'rgba(10,14,23,0.9)';
    ctx.fillRect(-w/2 + w/5, -h/2, w*3/5, h);
    ctx.strokeStyle = this.color;
    ctx.lineWidth = 2;
    ctx.strokeRect(-w/2 + w/5, -h/2, w*3/5, h);

    // 炮管
    ctx.fillStyle = this.color;
    ctx.fillRect(-3, -h/2 - 8, 6, 12);

    ctx.restore();
    ctx.shadowBlur = 0;
  }
}