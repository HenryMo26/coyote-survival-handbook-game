'use strict';
// 标题画面:夜里的校园。只负责打开游戏时的第一眼,不影响玩法。
{
  const screen = document.getElementById('title'), scene = document.getElementById('titleScene');
  const pen = scene.getContext('2d');
  document.getElementById('version').textContent = VERSION;
  const still = matchMedia('(prefers-reduced-motion: reduce)');

  // 固定的“随机”数,每次打开星星和亮灯都一样
  const noise = n => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); };
  const box = (color, x, y, w, h) => { pen.fillStyle = color; pen.fillRect(x, y, w, h); };
  const shape = (color, ...p) => {
    pen.beginPath();
    for (let i = 0; i < p.length; i += 2) pen.lineTo(p[i], p[i + 1]);
    pen.closePath(); pen.fillStyle = color; pen.fill();
  };
  const at = (x, y, scale, paint) => { pen.save(); pen.translate(x, y); pen.scale(scale, scale); paint(); pen.restore(); };

  // Geisel 正面:斜柱托着一层层玻璃,中间最宽。原点在地面中央,总高约 200
  function geisel() {
    box('#4a4660', -26, -78, 52, 78);
    for (const s of [-1, 1]) {
      shape('#77718a', s * 30, 0, s * 44, 0, s * 104, -84, s * 84, -84);
      shape('#5d5873', s * 8, 0, s * 18, 0, s * 52, -84, s * 38, -84);
    }
    [[96, 88], [124, 110], [138, 132], [116, 154], [88, 176]].forEach(([half, y], floor) => {
      box('#262a47', -half + 6, -y - 16, half * 2 - 12, 18);
      for (let x = -half + 10, i = 0; x < half - 14; x += 13, i++)
        box(noise(floor * 31 + i) < 0.62 ? '#ffcf6b' : '#46507c', x, -y - 14, 9, 13);
      box('#a39cb0', -half, -y, half * 2, 5);
    });
    box('#a39cb0', -84, -197, 168, 5);
    box('#77718a', -30, -206, 60, 9);
  }
  function tree(h) {   // 桉树
    box('#1b1a2e', -h * 0.025, -h * 0.6, h * 0.05, h * 0.6);
    for (const [x, y, w, k] of [[-0.2, -0.72, 0.34, 0.2], [-0.08, -0.92, 0.3, 0.24], [0, -0.66, 0.26, 0.17], [-0.26, -0.55, 0.22, 0.13]])
      box('#20233c', x * h, y * h, w * h, k * h);
  }
  // 侧面的郊狼,朝左看着校园。原点在前脚下,身长约 250
  function coyote(t) {
    const fur = '#b87a42', dark = '#2f2726', back = '#6f5d50', light = '#e6c79c', far = '#7d5733';
    const sway = Math.sin(t * 1.6) * 0.07;
    pen.save(); pen.translate(186, -112); pen.rotate(sway);                      // 尾巴
    shape(fur, -10, -12, 34, 2, 66, 48, 54, 70, 30, 52, -6, 16);
    shape(dark, 66, 48, 72, 84, 58, 92, 48, 62);
    pen.restore();
    shape(far, 32, -70, 50, -70, 46, 0, 32, 0);                                  // 远侧的腿
    shape(far, 146, -76, 172, -76, 166, -38, 172, 0, 158, 0, 150, -38);
    shape(fur, 2, -128, 60, -134, 150, -128, 194, -118, 200, -84, 178, -62, 120, -58, 40, -54, 8, -72);
    shape(back, 14, -132, 60, -135, 150, -129, 194, -118, 198, -96, 150, -102, 90, -98, 34, -108);
    shape(light, 14, -72, 40, -54, 120, -58, 112, -68, 40, -68);
    shape(fur, 6, -74, 30, -70, 24, -34, 22, 0, 4, 0, 8, -34);                   // 近侧的腿
    shape(fur, 164, -88, 200, -92, 192, -44, 200, 0, 182, 0, 174, -40);
    box(back, 0, -7, 22, 7); box(back, 178, -7, 22, 7);
    shape(fur, 4, -72, -18, -112, -26, -152, 14, -162, 56, -134, 40, -76);       // 脖子
    shape(light, 4, -72, -18, -112, -22, -132, -4, -126, 12, -84);
    shape(back, -14, -178, -8, -214, 10, -180);                                  // 耳朵
    shape(fur, 2, -178, 14, -216, 28, -170);
    shape(light, 9, -182, 14, -202, 20, -178);
    shape(fur, -40, -166, -20, -182, 20, -180, 30, -156, 12, -134, -26, -134);   // 头
    shape(fur, -36, -166, -78, -148, -78, -138, -24, -134);                      // 嘴
    shape(light, -78, -140, -26, -146, -12, -134, -30, -128, -76, -134);
    box('#1b1a2e', -84, -152, 11, 10);
    if (t % 5 > 0.16) { shape('#ffe27a', -32, -164, -16, -166, -18, -156, -28, -156); box('#1b1a2e', -26, -164, 5, 8); }
  }
  function rabbit() {
    box('#d9d2c4', -14, -14, 28, 14); box('#d9d2c4', -22, -22, 13, 12);
    box('#d9d2c4', -19, -36, 4, 15); box('#d9d2c4', -13, -36, 4, 15);
    box('#f7f3ea', 12, -13, 6, 6); box('#1b1a2e', -20, -18, 3, 3);
  }

  function paint(t) {
    const ratio = window.devicePixelRatio || 1, w = innerWidth, h = innerHeight;
    if (scene.width !== Math.round(w * ratio) || scene.height !== Math.round(h * ratio)) {
      scene.width = Math.round(w * ratio); scene.height = Math.round(h * ratio);
    }
    pen.setTransform(ratio, 0, 0, ratio, 0, 0);
    const narrow = w < 900, ground = h * 0.8, k = Math.min(h / 800, w / (narrow ? 620 : 1180));

    const sky = pen.createLinearGradient(0, 0, 0, ground);
    [[0, '#101430'], [0.45, '#2b2a5a'], [0.75, '#7a3f6a'], [1, '#e8794a']].forEach(([p, c]) => sky.addColorStop(p, c));
    pen.fillStyle = sky; pen.fillRect(0, 0, w, h);
    const words = document.getElementById('titleText').getBoundingClientRect();
    for (let i = 0; i < 90; i++) {
      const x = noise(i) * w, y = noise(i + 100) * h * 0.5;
      if (x < words.right + 12 && y > words.top - 12 && y < words.bottom) continue;   // 文字后面不画,免得像标点
      pen.globalAlpha = 0.45 + 0.4 * Math.sin(t * (0.5 + noise(i + 7)) + i);
      const d = noise(i + 300) < 0.15 ? 3 : 2;
      box('#fff5d6', x, y, d, d);
    }
    pen.globalAlpha = 1;

    const cx = w * (narrow ? 0.62 : 0.76);   // 郊狼的位置,月亮在它身后
    pen.beginPath(); pen.arc(cx + 30 * k, ground - 200 * k, 178 * k, 0, Math.PI * 2); pen.fillStyle = '#ffe9b8'; pen.fill();
    for (const [x, y, r] of [[-60, -290, 20], [100, -270, 28], [60, -330, 12]]) {
      pen.beginPath(); pen.arc(cx + x * k, ground + y * k, r * k, 0, Math.PI * 2); pen.fillStyle = '#f3d594'; pen.fill();
    }

    // 远处的楼和山坡
    for (let i = 0, x = -20; x < w; i++) {
      const bw = (50 + noise(i + 40) * 70) * k, bh = (36 + noise(i + 60) * 60) * k;
      box('#3a2f55', x, ground - bh - 10 * k, bw, bh + 20 * k);
      for (let a = 0; a < 4; a++) if (noise(i * 9 + a) < 0.4) box('#e9a95c', x + bw * (0.15 + a * 0.2), ground - bh * 0.75, 5 * k, 7 * k);
      x += bw + 14 * k;
    }
    at(w * (narrow ? 0.2 : 0.47), ground, k * (narrow ? 0.75 : 1), geisel);
    for (const [x, size] of narrow ? [[0.02, 190], [0.97, 240]] : [[0.02, 230], [0.31, 170], [0.62, 150], [0.98, 270]]) at(w * x, ground + 6 * k, k, () => tree(size));

    // 近处的草坡
    shape('#241f3b', 0, ground - 4 * k, w * 0.35, ground + 6 * k, w * 0.62, ground - 2 * k, w, ground - 14 * k, w, h, 0, h);
    shape('#17152a', 0, ground + 60 * k, w * 0.4, ground + 46 * k, w * 0.66, ground + 14 * k, w, ground + 6 * k, w, h, 0, h);
    at(cx - 60 * k, ground + 26 * k, k * 1.12, () => coyote(t));
    if (!narrow) {
      at(w * 0.55, ground + 52 * k, k, rabbit);
      box('#2f6f8f', w * 0.955 - 20 * k, ground - 36 * k, 40 * k, 52 * k); box('#4b90b3', w * 0.955 - 24 * k, ground - 44 * k, 48 * k, 10 * k);   // 垃圾桶
    }
  }

  function loop(now) {
    if (screen.hidden) return;
    paint(now / 1000);
    if (!still.matches) requestAnimationFrame(loop);
  }
  addEventListener('resize', () => { if (!screen.hidden && still.matches) paint(1); });

  // 标题在上面时,后面的规则页不能用键盘点到
  const intro = document.getElementById('intro');
  intro.inert = true;
  document.getElementById('titleStart').addEventListener('click', () => {
    screen.hidden = true;
    intro.inert = false;
    document.getElementById('start').focus({ preventScroll: true });
  });
  document.getElementById('titleStart').focus({ preventScroll: true });
  requestAnimationFrame(loop);

  // 浏览器会把网页存 10 分钟。还停在标题画面时,看看网站上有没有新版,有就换过去。
  // 直接重新载入可能又拿到旧的,所以用带版本号的新网址打开,打开后再把版本号从网址里去掉
  const opened = new URLSearchParams(location.search).get('v');
  if (opened && location.protocol.startsWith('http')) history.replaceState(null, '', location.pathname);
  const number = v => v.slice(1).split('.').reduce((sum, n, i) => sum + n * 1000 ** (2 - i), 0);
  async function checkVersion() {
    if (!location.protocol.startsWith('http') || screen.hidden || document.hidden) return;
    try {
      const page = await (await fetch(location.pathname, { cache: 'no-cache' })).text();
      const latest = page.match(/const VERSION = '(v[\d.]+)'/)?.[1];
      if (!latest || number(latest) <= number(VERSION) || screen.hidden || ranking) return;
      if (opened === latest) return;   // 试过一次还是旧的,就不再重来
      location.replace(`${location.pathname}?v=${latest}`);
    } catch { /* 没连上网,就用现在这一版 */ }
  }
  checkVersion();
  document.addEventListener('visibilitychange', checkVersion);
}
