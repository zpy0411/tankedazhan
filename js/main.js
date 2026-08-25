// 入口：初始化 canvas 与游戏循环
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

Game.init(ctx);

let lastTime = 0;
function loop(timestamp) {
  const dt = Math.min((timestamp - lastTime) / 1000, 0.05);
  lastTime = timestamp;

  Game.update(dt);
  Game.render();
  Input.endFrame();

  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);