// 道具系统：掉落与拾取
const POWERUP_TYPES = {
  power:    { color: '#ff9500', label: '火力' },
  rapid:    { color: '#ffe600', label: '速射' },
  speed:    { color: '#00f0ff', label: '加速' },
  shield:   { color: '#00ff9d', label: '护盾' },
  pierce:   { color: '#b388ff', label: '穿透' },
  freeze:   { color: '#7fdfff', label: '冰冻' },
  nuke:     { color: '#ff2d55', label: '核弹' },
  repair:   { color: '#ff5c8a', label: '回血' },
};

class PowerUp {
  constructor(x, y, type) {
    this.x = x;
    this.y = y;
    this.type = type;
    this.cfg = POWERUP_TYPES[type];
    this.alive = true;
    this.life = 10;
    this.t = rand(0, Math.PI * 2);
  }

  update(dt) {
    this.t += dt;
    this.life -= dt;
    if (this.life <= 0) this.alive = false;
  }

  apply(player) {
    switch (this.type) {
      case 'power': player.weaponLevel = Math.min(3, player.weaponLevel + 1); break;
      case 'rapid': player.cooldownMax = Math.max(0.12, player.cooldownMax * 0.8); break;
      case 'speed': player.speedMul *= 1.15; player.speed = CONFIG.playerSpeed * player.speedMul; break;
      case 'shield': player.shield = Math.min(3, player.shield + 1); break;
      case 'pierce': player.pierce += 1; break;
      case 'freeze': return { freeze: true };
      case 'nuke': return { nuke: true };
      case 'repair': player.hp = Math.min(player.maxHp, player.hp + 1); break;
    }
    return {};
  }

  draw(ctx) {
    const bob = Math.sin(this.t * 3) * 4;
    const y = this.y + bob;
    const c = this.cfg.color;
    ctx.save();
    ctx.shadowBlur = 16;
    ctx.shadowColor = c;
    ctx.strokeStyle = c;
    ctx.fillStyle = 'rgba(10,14,23,0.9)';
    ctx.lineWidth = 2;

    // 旋转六边形外框
    ctx.translate(this.x, y);
    ctx.rotate(this.t);
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const px = Math.cos(a) * 14, py = Math.sin(a) * 14;
      i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // 标签文字
    ctx.save();
    ctx.fillStyle = c;
    ctx.shadowBlur = 8;
    ctx.shadowColor = c;
    ctx.font = 'bold 11px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(this.cfg.label, this.x, y + 28);
    ctx.restore();
    ctx.shadowBlur = 0;
  }
}

function randomDrop(x, y, chance = 0.35) {
  if (Math.random() > chance) return null;
  const types = Object.keys(POWERUP_TYPES);
  const type = types[Math.floor(Math.random() * types.length)];
  return new PowerUp(x, y, type);
}