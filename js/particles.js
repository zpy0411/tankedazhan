// 粒子特效系统
const Particles = {
  list: [],

  spawn(type, x, y, opts = {}) {
    const color = opts.color || '#00f0ff';
    const count = opts.count ?? 8;
    for (let i = 0; i < count; i++) {
      this.list.push({
        type,
        x, y,
        vx: opts.vx ?? Math.random() * 2 - 1,
        vy: opts.vy ?? Math.random() * 2 - 1,
        life: opts.life ?? rand(0.3, 0.7),
        maxLife: opts.life ?? 0.7,
        size: opts.size ?? rand(2, 5),
        color,
        gravity: opts.gravity ?? 0,
        drag: opts.drag ?? 0.98,
      });
    }
  },

  // 定向粒子（开火闪光/拖尾）
  emitDir(x, y, angle, color, count = 4, speed = 120) {
    for (let i = 0; i < count; i++) {
      const a = angle + rand(-0.3, 0.3);
      this.list.push({
        type: 'spark',
        x, y,
        vx: Math.cos(a) * speed * rand(0.6, 1),
        vy: Math.sin(a) * speed * rand(0.6, 1),
        life: 0.3, maxLife: 0.3,
        size: rand(1.5, 3),
        color, gravity: 0, drag: 0.9,
      });
    }
  },

  update(dt) {
    for (let i = this.list.length - 1; i >= 0; i--) {
      const p = this.list[i];
      p.life -= dt;
      if (p.life <= 0) { this.list.splice(i, 1); continue; }
      p.x += p.vx * 60 * dt;
      p.y += p.vy * 60 * dt;
      p.vy += p.gravity * 60 * dt;
      p.vx *= p.drag;
      p.vy *= p.drag;
    }
  },

  draw(ctx) {
    for (const p of this.list) {
      const a = clamp(p.life / p.maxLife, 0, 1);
      ctx.globalAlpha = a;
      ctx.fillStyle = p.color;
      ctx.shadowBlur = 8;
      ctx.shadowColor = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
  },
};