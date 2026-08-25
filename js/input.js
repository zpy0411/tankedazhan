// 输入管理：键盘 + 触摸
const Input = {
  keys: {},
  pressed: {}, // 单次触发（用于菜单/升级选择）

  init() {
    window.addEventListener('keydown', (e) => {
      AudioSys.resume();
      if (!this.keys[e.code]) this.pressed[e.code] = true;
      this.keys[e.code] = true;
      // 阻止方向/空格滚动页面
      if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code)) {
        e.preventDefault();
      }
    });
    window.addEventListener('keyup', (e) => { this.keys[e.code] = false; });

    // 点击/触摸任意位置（排除音乐/虚拟按键）用于「点击开始」
    window.addEventListener('pointerdown', (e) => {
      AudioSys.resume();
      if (e.target && e.target.closest && e.target.closest('.bgm-btn, .tbtn, .fire')) return;
      this.pressed['Tap'] = true;
    });

    // 触摸移动方向
    const setTouch = (dir, on) => (this.keys['Touch' + dir] = on);
    document.querySelectorAll('.tbtn').forEach((btn) => {
      const dir = btn.dataset.dir;
      const cap = dir.charAt(0).toUpperCase() + dir.slice(1);
      btn.addEventListener('pointerdown', (e) => { e.preventDefault(); setTouch(cap, true); });
      btn.addEventListener('pointerup', () => setTouch(cap, false));
      btn.addEventListener('pointerleave', () => setTouch(cap, false));
    });
    const fire = document.getElementById('fireBtn');
    if (fire) {
      fire.addEventListener('pointerdown', (e) => { e.preventDefault(); this.keys['TouchFire'] = true; });
      fire.addEventListener('pointerup', () => this.keys['TouchFire'] = false);
    }
  },

  isDown(...codes) {
    return codes.some((c) => this.keys[c] === true);
  },

  // 读取并清除单次触发
  consume(code) {
    if (this.pressed[code]) { this.pressed[code] = false; return true; }
    return false;
  },

  // 每帧结束时调用，清除事件态
  endFrame() { this.pressed = {}; },
};