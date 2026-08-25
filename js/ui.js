// UI 绘制：HUD / 菜单 / 升级选择 / Boss 血条 / 结算
const C = CONFIG.colors;
const FONT = '"Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif';

function neonText(ctx, text, x, y, size, color, align = 'center', blur = 18) {
  ctx.save();
  ctx.font = `bold ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.shadowBlur = blur;
  ctx.shadowColor = color;
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.restore();
}

// 故障风格标题：随机水平切片错位
function drawGlitchTitle(ctx, text, x, y, size) {
  const main = { up: '#00f0ff', mid: '#ff00e6' };
  ctx.font = `bold ${size}px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  for (let i = 0; i < 3; i++) {
    ctx.save();
    ctx.shadowBlur = 24;
    ctx.shadowColor = i === 0 ? main.up : main.mid;
    ctx.fillStyle = i === 0 ? main.up : i === 1 ? '#ffffff' : main.mid;
    const ox = (Math.random() - 0.5) * 8;
    const oy = (Math.random() - 0.5) * 4;
    ctx.fillText(text, x + ox, y + oy);
    ctx.restore();
  }
  // 随机横切
  if (Math.random() < 0.3) {
    ctx.save();
    ctx.fillStyle = 'rgba(255,0,230,0.5)';
    const sx = x - size, sw = size * 2;
    const sy = y - 20 + Math.random() * 40;
    ctx.fillRect(sx, sy, sw, 4);
    ctx.restore();
  }
}

function drawPanel(ctx, x, y, w, h) {
  ctx.save();
  ctx.fillStyle = 'rgba(10,14,23,0.85)';
  ctx.strokeStyle = 'rgba(0,240,255,0.6)';
  ctx.lineWidth = 2;
  ctx.shadowBlur = 20;
  ctx.shadowColor = 'rgba(0,240,255,0.5)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeRect(x, y, w, h);
  ctx.restore();
}

const UI = {
  drawHUD(ctx, g) {
    const { width } = CONFIG.canvas;
    neonText(ctx, `分数 ${g.score}`, 80, 26, 18, C.neonYellow, 'left', 10);
    neonText(ctx, `波次 ${g.wave}`, width / 2, 26, 18, C.neonCyan, 'center', 10);
    neonText(ctx, `最高 ${g.highScore}`, width - 80, 26, 16, C.neonMagenta, 'right', 10);

    // 生命条
    const hpX = 24, hpY = 48, hpW = 200, hpH = 14;
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(hpX, hpY, hpW, hpH);
    const ratio = g.player.hp / g.player.maxHp;
    ctx.shadowBlur = 10;
    ctx.shadowColor = C.neonGreen;
    ctx.fillStyle = C.neonGreen;
    ctx.fillRect(hpX, hpY, hpW * ratio, hpH);
    ctx.restore();
    neonText(ctx, '生命', hpX - 2, hpY + 2, 10, '#ffffff', 'right', 0);

    // 武器等级 / 护盾
    neonText(ctx, `火力 Lv${g.player.weaponLevel}`, 24, 80, 12, C.neonYellow, 'left', 6);
    neonText(ctx, `护盾 ${g.player.shield}`, 24, 100, 12, C.neonGreen, 'left', 6);

    // Boss 血条
    if (g.boss && g.boss.alive) this.drawBossBar(ctx, g.boss);
  },

  drawBossBar(ctx, boss) {
    const w = 480, h = 16;
    const x = (CONFIG.canvas.width - w) / 2;
    const y = 46;
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(x, y, w, h);
    // 血量
    const ratio = boss.hp / boss.maxHp;
    const color = ratio > 0.66 ? C.neonGreen : ratio > 0.33 ? C.neonYellow : C.neonMagenta;
    ctx.shadowBlur = 12;
    ctx.shadowColor = color;
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w * ratio, h);
    // 护盾条（叠加下方）
    ctx.fillStyle = 'rgba(0,240,255,0.7)';
    ctx.shadowColor = C.neonCyan;
    ctx.fillRect(x, y + h + 3, w * (boss.shield / boss.shieldMax), 5);
    ctx.restore();
    neonText(ctx, 'BOSS', x + w / 2, y - 12, 16, color, 'center', 12);
    if (boss.exposed) neonText(ctx, '弱点暴露!', x + w / 2, y + h + 24, 14, '#ffffff', 'center', 14);
  },

  drawMenu(ctx) {
    const { width, height } = CONFIG.canvas;
    ctx.fillStyle = 'rgba(10,14,23,0.6)';
    ctx.fillRect(0, 0, width, height);
    drawGlitchTitle(ctx, '赛博坦克大战', width / 2, height / 2 - 70, 60);
    neonText(ctx, 'CYBER BATTLE CITY', width / 2, height / 2 - 20, 20, C.neonMagenta, 'center', 12);

    const blink = Math.sin(performance.now() / 300) > 0;
    if (blink) neonText(ctx, '点击屏幕开始', width / 2, height / 2 + 50, 24, C.neonCyan, 'center', 16);

    neonText(ctx, '电脑可按 Enter 开始 · 方向键/WASD 移动 · 空格/J 射击 · P 暂停', width / 2, height / 2 + 100, 13, 'rgba(255,255,255,0.7)', 'center', 6);
  },

  drawPause(ctx) {
    const { width, height } = CONFIG.canvas;
    ctx.fillStyle = 'rgba(10,14,23,0.7)';
    ctx.fillRect(0, 0, width, height);
    neonText(ctx, '已暂停', width / 2, height / 2 - 30, 46, C.neonCyan, 'center', 20);
    neonText(ctx, '按 P 继续', width / 2, height / 2 + 30, 20, C.neonMagenta, 'center', 12);
  },

  drawBossIntro(ctx, g) {
    const { width, height } = CONFIG.canvas;
    ctx.fillStyle = 'rgba(30,0,20,0.55)';
    ctx.fillRect(0, 0, width, height);
    const blink = Math.floor(g.sceneTime * 6) % 2 === 0;
    if (blink) {
      drawGlitchTitle(ctx, '警告 WARNING', width / 2, height / 2, 58);
      neonText(ctx, 'BOSS 来袭', width / 2, height / 2 + 55, 28, C.neonMagenta, 'center', 18);
    }
  },

  drawUpgrade(ctx, g) {
    const { width, height } = CONFIG.canvas;
    ctx.fillStyle = 'rgba(10,14,23,0.8)';
    ctx.fillRect(0, 0, width, height);
    neonText(ctx, '波次清除 · 选择强化', width / 2, height / 2 - 130, 34, C.neonCyan, 'center', 20);

    const cards = g.upgradeChoices;
    const cardW = 240, cardH = 150, gap = 30;
    const totalW = cards.length * cardW + (cards.length - 1) * gap;
    let startX = (width - totalW) / 2;
    const centerY = height / 2;

    cards.forEach((c, i) => {
      const x = startX + i * (cardW + gap);
      const y = centerY - cardH / 2;
      drawPanel(ctx, x, y, cardW, cardH);
      neonText(ctx, `[${i + 1}]`, x + 22, y + 30, 18, C.neonYellow, 'left', 10);
      neonText(ctx, c.label, x + cardW / 2, y + 62, 24, C.neonGreen, 'center', 14);
      neonText(ctx, c.desc, x + cardW / 2, y + 108, 14, 'rgba(255,255,255,0.85)', 'center', 6);
    });
  },

  drawGameOver(ctx, g) {
    const { width, height } = CONFIG.canvas;
    ctx.fillStyle = 'rgba(20,0,10,0.75)';
    ctx.fillRect(0, 0, width, height);
    drawGlitchTitle(ctx, '游戏结束', width / 2, height / 2 - 60, 62);
    neonText(ctx, 'GAME OVER', width / 2, height / 2 - 10, 20, C.neonMagenta, 'center', 12);
    neonText(ctx, `最终分数 ${g.score} · 到达波次 ${g.wave}`, width / 2, height / 2 + 40, 20, C.neonCyan, 'center', 8);
    const blink = Math.sin(performance.now() / 300) > 0;
    if (blink) neonText(ctx, '点击屏幕重新开始 · 电脑按 Enter', width / 2, height / 2 + 100, 20, C.neonYellow, 'center', 16);
  },

  drawWin(ctx, g) {
    const { width, height } = CONFIG.canvas;
    ctx.fillStyle = 'rgba(0,20,10,0.7)';
    ctx.fillRect(0, 0, width, height);
    drawGlitchTitle(ctx, '胜利', width / 2, height / 2 - 60, 70);
    neonText(ctx, 'VICTORY', width / 2, height / 2 - 10, 22, C.neonGreen, 'center', 14);
    neonText(ctx, `最终分数 ${g.score} · 到达波次 ${g.wave}`, width / 2, height / 2 + 40, 20, C.neonCyan, 'center', 8);
    const blink = Math.sin(performance.now() / 300) > 0;
    if (blink) neonText(ctx, '点击屏幕再来一局 · 电脑按 Enter', width / 2, height / 2 + 100, 20, C.neonYellow, 'center', 16);
  },
};