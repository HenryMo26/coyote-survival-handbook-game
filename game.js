'use strict';

const canvas = document.getElementById('game');
let ctx = canvas.getContext('2d');   // 画说明图标时会临时换成图标的画布
const C = CONFIG.COLORS;

// ---------- 手机和平板:用屏幕上的摇杆和按钮 ----------
const touch = matchMedia('(hover: none) and (pointer: coarse)').matches;
const small = touch && Math.min(screen.width, screen.height) < 600;   // 手机
document.body.classList.toggle('touch', touch);
document.body.classList.toggle('small', small);
if (touch) CONFIG.PIXELS_PER_METER = Math.min(CONFIG.PIXELS_PER_METER, Math.min(screen.width, screen.height) / CONFIG.TOUCH_VIEW);

// ---------- 难度:把所选难度的数值放进 CONFIG ----------
let difficulty = DEFAULT_DIFFICULTY;
function setDifficulty(id) {
  difficulty = id;
  Object.assign(CONFIG, DIFFICULTIES[id]);
  try { localStorage.setItem('coyote-level', id); } catch { /* 浏览器不让存就算了,下次用默认难度 */ }
}
{
  let saved = null;
  try {
    saved = localStorage.getItem('coyote-level');
    if (!saved && localStorage.getItem('coyote-difficulty') === 'hard') saved = 'normal';   // v0.4 之前的困难,现在叫普通
  } catch { /* 同上 */ }
  setDifficulty(saved in DIFFICULTIES ? saved : DEFAULT_DIFFICULTY);
}
// 敌对族群的开关
let packs = DEFAULT_PACKS;
const packsOn = () => packs === 'on' || CONFIG.PACKS_ALWAYS;
function setPacks(id) {
  packs = id;
  try { localStorage.setItem('coyote-packs', id); } catch { /* 同上 */ }
}
{
  let saved = null;
  try { saved = localStorage.getItem('coyote-packs'); } catch { /* 同上 */ }
  setPacks(saved === 'on' || saved === 'off' ? saved : DEFAULT_PACKS);
}
// 难度和开关只能在开始前或结束后选,一局中途不能换
for (const b of document.querySelectorAll('[data-difficulty], [data-packs]')) b.addEventListener('click', () => {
  if (started && !state.over) return;
  if (b.dataset.packs) setPacks(b.dataset.packs); else setDifficulty(b.dataset.difficulty);
  setLanguage(language);   // 说明里的数字跟着变
  if (!started) restart();
});

// ---------- 窝 ----------
let den = CONFIG.DENS[0];        // 现在住的
let startDen = CONFIG.DENS[0];   // 开局选的出生点
let picking = false;             // 正在选出生点
for (const d of CONFIG.DENS) {
  const b = document.createElement('button');
  b.dataset.den = d.id;
  b.addEventListener('click', () => pickDen(d));
  document.getElementById('denList').append(b);
}
function pickDen(d) {
  startDen = d;
  showPicker();
}
function showPicker() {
  CONFIG.DENS.forEach((d, i) => {
    const b = document.querySelector(`[data-den=${d.id}]`);
    b.textContent = `${i + 1}  ${T.dens[d.id][0]}`;
    b.setAttribute('aria-pressed', d === startDen);
  });
  document.getElementById('denInfo').textContent = T.dens[startDen.id][1](packsOn());
}
// 开局和“再玩一次”都先选出生点
function openPicker() {
  picking = paused = true;
  keys.clear();
  document.getElementById('intro').hidden = true;
  document.getElementById('help').hidden = true;
  document.getElementById('mapSide').hidden = true;
  document.getElementById('pickSide').hidden = false;
  document.getElementById('map').hidden = false;
  document.getElementById('map').classList.add('picking');
  showPicker();
  document.getElementById(nameInput.value || touch ? 'denStart' : 'playerName').focus({ preventScroll: true });
}
function startAt(d) {
  startDen = d;
  picking = false;
  document.getElementById('map').hidden = true;
  document.getElementById('map').classList.remove('picking');
  document.getElementById('mapSide').hidden = false;
  document.getElementById('pickSide').hidden = true;
  restart();
  closeIntro();
}
const begin = d => { if (saveName()) startAt(d); };
document.getElementById('denStart').addEventListener('click', () => begin(startDen));
document.getElementById('denRandom').addEventListener('click', () => begin(CONFIG.DENS[Math.floor(Math.random() * CONFIG.DENS.length)]));

// ---------- 语言 ----------
let language = DEFAULT_LANGUAGE;
const wording = id => touch ? { ...STRINGS[id], ...STRINGS[id].touch } : STRINGS[id];   // 手机上说“动作”,不说“空格”
let T = wording(DEFAULT_LANGUAGE);
let started = false, paused = true;   // 开始页或说明打开时游戏暂停
function setLanguage(id) {
  language = id;
  T = wording(id);
  document.documentElement.lang = T.htmlLang;
  document.title = T.title;
  for (const e of document.querySelectorAll('[data-text]')) {
    const text = T[e.dataset.text];
    e.textContent = typeof text === 'function' ? text() : text;
  }
  for (const e of document.querySelectorAll('[data-icon-name]')) e.textContent = T.icons[e.dataset.iconName][0];
  for (const e of document.querySelectorAll('[data-icon-info]')) e.textContent = T.spaceWord(T.icons[e.dataset.iconInfo][1]());
  for (const b of document.querySelectorAll('[data-difficulty]')) {
    b.textContent = T.difficulties[b.dataset.difficulty];
    b.setAttribute('aria-pressed', b.dataset.difficulty === difficulty);
  }
  for (const b of document.querySelectorAll('[data-packs]')) {
    b.textContent = T.packsOptions[b.dataset.packs];
    b.setAttribute('aria-pressed', (b.dataset.packs === 'on') === packsOn());
    b.disabled = CONFIG.PACKS_ALWAYS && b.dataset.packs === 'off';
  }
  document.body.classList.toggle('no-packs', !packsOn());   // 关掉时,图例里也不列
  showPicker();
  document.getElementById('start').textContent = started ? T.resume : T.start;
  document.getElementById('help').title = T.help;
  document.getElementById('help').setAttribute('aria-label', T.help);
  for (const b of document.querySelectorAll('[data-language]')) b.setAttribute('aria-pressed', b.dataset.language === id);
  try { localStorage.setItem('coyote-language', id); } catch { /* 浏览器不让存就算了,下次用默认语言 */ }
}
for (const b of document.querySelectorAll('[data-language]')) b.addEventListener('click', () => {
  setLanguage(b.dataset.language);
  showOver();
  if (ranking) showBoard();
  placeTimer = 0;
  b.blur();   // 不然按空格会再次触发按钮
});
{
  let saved = null;
  try { saved = localStorage.getItem('coyote-language'); } catch { /* 同上 */ }
  setLanguage(saved in STRINGS ? saved : DEFAULT_LANGUAGE);
}

// ---------- 地图:预先建好绘图路径 ----------
function makeShape(rings, extra) {
  const path = new Path2D();
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const r of rings) {
    for (let i = 0; i < r.length; i += 2) {
      if (i) path.lineTo(r[i], r[i + 1]); else path.moveTo(r[i], r[i + 1]);
      x0 = Math.min(x0, r[i]); x1 = Math.max(x1, r[i]);
      y0 = Math.min(y0, r[i + 1]); y1 = Math.max(y1, r[i + 1]);
    }
    if (!extra) path.closePath();
  }
  const pad = extra ? extra.width : 0;
  return { path, x0: x0 - pad, y0: y0 - pad, x1: x1 + pad, y1: y1 + pad, ...extra };
}
const buildings = MAP_DATA.buildings.map(b => makeShape(b));
const greens = MAP_DATA.greens.map(g => Object.assign(makeShape(g.rings), { color: C[g.kind] }));
const plazas = MAP_DATA.plazas.map(p => makeShape(p));
const sands = MAP_DATA.sands.map(p => makeShape(p));
const sea = makeShape([MAP_DATA.sea]);
const lines = MAP_DATA.roads.map(r => makeShape([r.pts], { width: r.width, isPath: r.path, bridge: r.bridge }));
const paths = lines.filter(l => l.isPath);
const roads = lines.filter(l => !l.isPath);

const colleges = MAP_DATA.colleges.map(c => Object.assign(makeShape([c.ring]), { id: c.id, ring: c.ring }));

// 校园边界,以及边界外的遮罩
const boundary = makeShape([MAP_DATA.boundary]).path;
const outside = new Path2D();
outside.rect(-5000, -5000, MAP_DATA.width + 10000, MAP_DATA.height + 10000);
outside.addPath(boundary);

// ---------- 碰撞:所有墙边放进网格,只查附近的 ----------
const GRID = 20;
const wallGrid = new Map();
const cellKey = (i, j) => i * 100000 + j;
function addWalls(ring) {
  for (let i = 0, n = ring.length; i < n; i += 2) {
    const w = [ring[i], ring[i + 1], ring[(i + 2) % n], ring[(i + 3) % n]];
    const pad = CONFIG.COYOTE_RADIUS + 1;
    const i1 = Math.floor((Math.max(w[0], w[2]) + pad) / GRID), j1 = Math.floor((Math.max(w[1], w[3]) + pad) / GRID);
    for (let a = Math.floor((Math.min(w[0], w[2]) - pad) / GRID); a <= i1; a++)
      for (let b = Math.floor((Math.min(w[1], w[3]) - pad) / GRID); b <= j1; b++) {
        const k = cellKey(a, b);
        if (!wallGrid.has(k)) wallGrid.set(k, []);
        wallGrid.get(k).push(w);
      }
  }
}
MAP_DATA.buildings.forEach(b => b.forEach(addWalls));
addWalls(MAP_DATA.boundary);

const wallsNear = (x, y) => wallGrid.get(cellKey(Math.floor(x / GRID), Math.floor(y / GRID))) || [];

function closestOnWall(w, x, y) {
  const dx = w[2] - w[0], dy = w[3] - w[1], len2 = dx * dx + dy * dy;
  const t = len2 ? Math.max(0, Math.min(1, ((x - w[0]) * dx + (y - w[1]) * dy) / len2)) : 0;
  return [w[0] + t * dx, w[1] + t * dy];
}
function crosses(w, ax, ay, bx, by) {
  const side = (px, py, qx, qy, rx, ry) => (qx - px) * (ry - py) - (qy - py) * (rx - px);
  return side(w[0], w[1], w[2], w[3], ax, ay) * side(w[0], w[1], w[2], w[3], bx, by) <= 0
      && side(ax, ay, bx, by, w[0], w[1]) * side(ax, ay, bx, by, w[2], w[3]) <= 0;
}

// 走一小步:碰到墙就沿法线推开(所以会贴墙滑动);推不开就留在原地
function step(e, dx, dy, radius) {
  let x = e.x + dx, y = e.y + dy, hit = true;
  for (let n = 0; n < 6 && hit; n++) {
    hit = false;
    for (const w of wallsNear(x, y)) {
      const [px, py] = closestOnWall(w, x, y);
      const d = Math.hypot(x - px, y - py);
      if (d < radius - 0.001 && d > 0) {
        x = px + (x - px) / d * radius;
        y = py + (y - py) / d * radius;
        hit = true;
      }
    }
  }
  for (const w of wallsNear(x, y)) {
    const [px, py] = closestOnWall(w, x, y);
    if (Math.hypot(x - px, y - py) < radius - 0.05 || crosses(w, e.x, e.y, x, y)) return;
  }
  e.x = x; e.y = y;
}
function move(e, dx, dy, radius) {
  const n = Math.ceil(Math.hypot(dx, dy) / (radius * 0.4));
  for (let i = 0; i < n; i++) step(e, dx / n, dy / n, radius);
}

// ---------- 操作 ----------
const keys = new Set();
const ARROWS = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
addEventListener('keydown', e => {
  if (e.key === 'Tab' && !picking && !state.over && document.getElementById('intro').hidden) {
    e.preventDefault();
    if (!e.repeat) toggleMap();
    return;
  }
  if (paused) return;
  if (ARROWS.includes(e.key) || (e.key === ' ' && !state.over)) e.preventDefault();
  if (e.key === ' ' && e.repeat) return;   // 空格要重新按下才算,换代后不会接着算
  if (e.key === ' ') interact();
  keys.add(e.key);
});
addEventListener('keyup', e => keys.delete(e.key));
addEventListener('blur', () => keys.clear());

// 摇杆:手指按在左下区域哪里,摇杆就出现在哪里。方向放在 stick 里,不推时是 null
let stick = null, sprintHeld = false;   // sprintHeld:手指正按着冲刺键
{
  const zone = document.getElementById('stickZone'), base = document.getElementById('stick'), knob = document.getElementById('knob');
  let finger = null, x0 = 0, y0 = 0;
  const steer = e => {
    const dx = e.clientX - x0, dy = e.clientY - y0, d = Math.hypot(dx, dy), k = Math.min(1, 42 / (d || 1));
    stick = d > 9 ? { x: dx / d, y: dy / d } : null;
    knob.style.transform = `translate(${dx * k}px, ${dy * k}px)`;
  };
  const release = e => {
    if (e && e.pointerId !== finger) return;
    if (!sprintHeld) keys.delete('Shift');
    finger = stick = null;
    base.style.left = base.style.top = base.style.bottom = knob.style.transform = '';
  };
  zone.addEventListener('pointerdown', e => {
    if (finger !== null) return;
    finger = e.pointerId;
    zone.setPointerCapture(finger);
    const box = zone.getBoundingClientRect(), r = base.offsetWidth / 2;
    x0 = Math.max(box.left + r, e.clientX); y0 = Math.min(box.bottom - r, e.clientY);
    base.style.left = x0 - box.left - r + 'px'; base.style.top = y0 - box.top - r + 'px'; base.style.bottom = 'auto';
    steer(e);
  });
  zone.addEventListener('pointermove', e => { if (e.pointerId === finger) steer(e); });
  zone.addEventListener('pointerup', release);
  zone.addEventListener('pointercancel', release);
  addEventListener('blur', () => release());
  // 冲刺等于 Shift,动作等于空格。点一下冲刺就一直冲(再点一下、放开摇杆或精力用光才停),拇指可以去按动作;按住也行
  let heldAt = 0, wasOn = false;
  for (const [id, key] of [['sprint', 'Shift'], ['act', ' ']]) {
    const b = document.getElementById(id);
    b.addEventListener('pointerdown', e => {
      b.setPointerCapture(e.pointerId);
      if (paused || state.over) return;
      if (key === ' ') interact();
      else { wasOn = keys.has(key); heldAt = e.timeStamp; sprintHeld = true; }
      keys.add(key);
    });
    for (const end of ['pointerup', 'pointercancel']) b.addEventListener(end, e => {
      const tapped = key === 'Shift' && sprintHeld && !wasOn && end === 'pointerup' && e.timeStamp - heldAt < 300;
      if (key === 'Shift') sprintHeld = false;
      if (!tapped) keys.delete(key);
    });
  }
  document.getElementById('touchControls').addEventListener('contextmenu', e => e.preventDefault());
}

// ---------- 状态 ----------
const coyote = { x: 0, y: 0, angle: 0 };
const state = { difficulty, packs: false, biteRest: 0,   // biteRest:被咬后,敌对郊狼还要停多久
  satiety: 0, stamina: 0, exhausted: false,   // stamina:还能冲刺几秒;exhausted:用光了,要先缓一缓
  tolerance: 0, time: 0, age: 0,   // time:现在几点,0 到 24
   generation: 1, over: false, cause: '',
  moved: false,      // 这一代搬过家没有
  fed: null,         // 幼崽喂过几次;null 表示还没有幼崽
  carrying: false,   // 是否带着一份食物
  feedTimer: 0,      // 离伴侣下次喂食还有多久
  hold: 0, holdKind: null };   // 按住空格多久了,在做什么:'mate' 结伴,'birth' 生幼崽,'move' 搬家
const pupGrown = () => state.fed !== null && state.fed >= CONFIG.PUP_FEEDS;
const bins = MAP_DATA.bins.map(b => ({ x: b.x, y: b.y, wait: 0, seen: false }));   // wait:还要多久恢复;seen:见过,会记在地图上
let rabbits = [];
let rabbitTimer = 0;
let rats = [];
let ratTimer = 0;

function restart() {
  for (const b of bins) { b.wait = 0; b.seen = false; }
  state.tolerance = CONFIG.TOLERANCE_MAX;
  state.difficulty = difficulty;
  state.packs = packsOn();
  state.time = CONFIG.START_HOUR;
  state.lived = 0;   // 整个家族活了多少秒
  state.walked = 0;  // 整个家族走了多少米
  den = startDen;
  resetExplored();
  startLife(1);
  state.over = false;
  document.getElementById('over').hidden = true;
}
// 新的一代从窝里开始
function startLife(generation) {
  Object.assign(coyote, { x: den.x, y: den.y, angle: 0 });
  Object.assign(state, { satiety: CONFIG.SATIETY_MAX, stamina: CONFIG.STAMINA_MAX, exhausted: false, age: 0, generation, moved: false, fed: null, carrying: false, hold: 0, holdKind: null });
  keys.delete(' ');
  rabbits = [];
  for (let i = 0; i < rabbitMax(); i++) spawnRabbit(true);
  rabbitTimer = CONFIG.RABBIT_RESPAWN;
  rats = [];
  for (let i = 0, n = ratMax(); i < n; i++) spawnRat(true);
  ratTimer = CONFIG.RAT_RESPAWN;
  mate = null;
  loner = lonerSpot(true);
  lonerTimer = CONFIG.MATE_RESPAWN;
  people = [];
  strays = [];
  peopleTimer = dogTimer = 0;
  fillPeople(true);
  chasers = [];   // 需要的话会在远处重新出现
  alerted = null;
  spawnRivals();
}
function die(cause) {
  state.lived += state.age;
  if (pupGrown()) {
    state.tolerance = Math.min(CONFIG.TOLERANCE_MAX, state.tolerance + CONFIG.TOLERANCE_PER_GENERATION);
    startLife(state.generation + 1);
    return;
  }
  state.over = true;
  state.cause = cause;
  recordResult();
  showOver();
}
function showOver() {
  if (!state.over) return;
  document.getElementById('cause').textContent = T[state.cause];
  document.getElementById('total').textContent = T.total(state.generation, T.difficulties[state.difficulty], state.packs);
  document.getElementById('journey').textContent = T.journey(T.dens[startDen.id][0], explored(), T.distance(state.walked), T.devices[touch ? 'phone' : 'computer']);
  showBoard();
  document.getElementById('over').hidden = false;
}
document.getElementById('restart').addEventListener('click', openPicker);

const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

// ---------- 时间:昼夜决定人流、兔子、老鼠和你有多显眼 ----------
const isDay = () => state.time >= CONFIG.DAY_START && state.time < CONFIG.DAY_END;
const nearDistance = () => isDay() ? CONFIG.PERSON_NEAR_DISTANCE_DAY : CONFIG.PERSON_NEAR_DISTANCE;
const rabbitMax = () => isDay() ? CONFIG.RABBIT_MAX_DAY : CONFIG.RABBIT_MAX;
const inHousing = o => o.x > CONFIG.HOUSING_X;
const ratMax = () => Math.round((inHousing(coyote) ? CONFIG.RAT_MAX_HOUSING : CONFIG.RAT_MAX) * (isDay() ? CONFIG.RAT_DAY : 1));
function crowd(o) {   // 这里现在的人流,0 到 1
  const hours = inHousing(o) ? CONFIG.CROWD.housing : CONFIG.CROWD.campus;
  const h = Math.floor(state.time) % 24, t = state.time - Math.floor(state.time);
  return hours[h] * (1 - t) + hours[(h + 1) % 24] * t;
}
const dogMax = () => Math.round((inHousing(coyote) ? CONFIG.DOG_MAX_HOUSING : CONFIG.DOG_MAX) * crowd(coyote));
// 天有多黑,0 到 1;日出和日落前后各一小时渐变
function darkness() {
  const fade = (h, from) => Math.max(0, Math.min(1, (h - from + 1) / 2));
  return 1 - fade(state.time, CONFIG.DAY_START) * (1 - fade(state.time, CONFIG.DAY_END));
}

// ---------- 兔子 ----------
function inRings(x, y, rings) {
  let r = false;
  for (const g of rings) for (let i = 0, n = g.length; i < n; i += 2) {
    const x1 = g[i], y1 = g[i + 1], x2 = g[(i + 2) % n], y2 = g[(i + 3) % n];
    if ((y1 > y) !== (y2 > y) && x < (x2 - x1) * (y - y1) / (y2 - y1) + x1) r = !r;
  }
  return r;
}
const inBox = (o, x, y) => x > o.x0 && x < o.x1 && y > o.y0 && y < o.y1;

// 绿地上、校园内、不在建筑或天井里,而且郊狼站得下
function goodRabbitSpot(x, y) {
  return inRings(x, y, [MAP_DATA.boundary])
    && greens.some((g, i) => inBox(g, x, y) && inRings(x, y, MAP_DATA.greens[i].rings))
    && !buildings.some((b, i) => inBox(b, x, y) && MAP_DATA.buildings[i].some(r => inRings(x, y, [r])))
    && wallsNear(x, y).every(w => { const [px, py] = closestOnWall(w, x, y); return Math.hypot(x - px, y - py) > CONFIG.COYOTE_RADIUS; });
}
// 离画面边缘多远(画面内为 0)
function offScreen(x, y) {
  const s = CONFIG.PIXELS_PER_METER;
  return Math.max(0, Math.abs(x - coyote.x) - viewW / 2 / s, Math.abs(y - coyote.y) - viewH / 2 / s);
}
// 在附近找一个 ok 的出现位置:平时在画面外,开局时允许在画面内,但不会比 far 更近
function findSpot(allowOnScreen, far, ok) {
  const s = CONFIG.PIXELS_PER_METER, w = viewW / s + CONFIG.RABBIT_SPAWN_RANGE * 2, h = viewH / s + CONFIG.RABBIT_SPAWN_RANGE * 2;
  for (let n = 0; n < 50; n++) {
    const x = coyote.x + (Math.random() - 0.5) * w, y = coyote.y + (Math.random() - 0.5) * h;
    if (!allowOnScreen && offScreen(x, y) < CONFIG.RABBIT_LENGTH) continue;
    if (Math.hypot(x - coyote.x, y - coyote.y) < far || !ok(x, y)) continue;
    return { x, y, angle: Math.random() * Math.PI * 2, turn: 0 };
  }
  return null;
}
const grassSpot = allowOnScreen => findSpot(allowOnScreen, CONFIG.RABBIT_CALM_DISTANCE, goodRabbitSpot);
function spawnRabbit(allowOnScreen) {
  const spot = grassSpot(allowOnScreen);
  if (spot) rabbits.push({ ...spot, fleeing: false });
  return !!spot;
}
// 朝背离郊狼的方向跑;前面有墙就换一个走得通的角度
function fleeAngle(r, radius) {
  const away = Math.atan2(r.y - coyote.y, r.x - coyote.x), look = 8;
  let best = away, bestScore = -Infinity;
  for (const off of [0, 0.5, -0.5, 1, -1, 1.5, -1.5, 2, -2]) {
    const p = { x: r.x, y: r.y };
    move(p, Math.cos(away + off) * look, Math.sin(away + off) * look, radius);
    const score = distance(p, coyote);
    if (score > bestScore + 0.01) { bestScore = score; best = away + off; }
  }
  return best;
}
function updateRabbits(dt) {
  rabbits = rabbits.filter(r => offScreen(r.x, r.y) < CONFIG.RABBIT_LOST_RANGE);
  if (rabbits.length < rabbitMax()) {
    rabbitTimer -= dt;
    if (rabbitTimer <= 0 && spawnRabbit(false)) rabbitTimer = CONFIG.RABBIT_RESPAWN;
  }
  const kind = { near: CONFIG.RABBIT_FLEE_DISTANCE, far: CONFIG.RABBIT_CALM_DISTANCE, run: CONFIG.RABBIT_SPEED, walk: CONFIG.RABBIT_WANDER_SPEED, radius: CONFIG.RABBIT_RADIUS, ok: goodRabbitSpot };
  for (const r of rabbits) movePrey(r, dt, kind);
}
// 兔子和老鼠共用:你靠近就逃,平时在自己的地盘(ok)里闲逛
function movePrey(r, dt, kind) {
  const d = distance(r, coyote);
  if (d < kind.near) r.fleeing = true;
  else if (d > kind.far) r.fleeing = false;
  r.turn -= dt;
  if (r.fleeing) {
    if (r.turn <= 0 || r.turn > 0.15) { r.angle = fleeAngle(r, kind.radius); r.turn = 0.15; }
  } else if (r.turn <= 0) {
    r.angle = Math.random() * Math.PI * 2;
    r.turn = 1 + Math.random() * 2;
  }
  const v = (r.fleeing ? kind.run : kind.walk) * dt;
  const dx = Math.cos(r.angle) * v, dy = Math.sin(r.angle) * v;
  if (r.fleeing || kind.ok(r.x + dx, r.y + dy)) move(r, dx, dy, kind.radius);
}

// ---------- 可走网格:给行人和追捕者用,只含从窝能走到的格子 ----------
const CELL = 3, NX = Math.ceil(MAP_DATA.width / CELL) + 1, NY = Math.ceil(MAP_DATA.height / CELL) + 1;
const cellOf = (x, y) => Math.round(y / CELL) * NX + Math.round(x / CELL);
const walkable = new Uint8Array(NX * NY);
const queue = new Int32Array(NX * NY);
{
  const clear = c => {
    const x = c % NX * CELL, y = Math.floor(c / NX) * CELL;
    return wallsNear(x, y).every(w => { const [px, py] = closestOnWall(w, x, y); return Math.hypot(x - px, y - py) > CONFIG.CHASER_RADIUS; });
  };
  const seen = new Uint8Array(NX * NY);
  let head = 0, tail = 0;
  queue[tail++] = cellOf(den.x, den.y); seen[queue[0]] = 1; walkable[queue[0]] = 1;
  while (head < tail) {
    const c = queue[head++];
    for (const d of [1, -1, NX, -NX]) {
      const n = c + d;
      if (n < 0 || n >= seen.length || seen[n]) continue;
      seen[n] = 1;
      if (clear(n)) { walkable[n] = 1; queue[tail++] = n; }
    }
  }
}
// 离某点最近的可走格子(3 格以内),没有则 -1
function nearCell(x, y) {
  const c = cellOf(x, y);
  let best = -1, bestD = Infinity;
  for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) {
    const n = c + j * NX + i, d = i * i + j * j;
    if (walkable[n] && d < bestD) { best = n; bestD = d; }
  }
  return best;
}

// ---------- 探索:整个家族走到过校园的多少,换代不清空 ----------
const reachable = walkable.reduce((sum, w) => sum + w, 0);
const exploredCells = new Uint8Array(NX * NY);
const fog = document.createElement('canvas');   // 盖在大地图上的阴影,一格一个像素
fog.width = NX; fog.height = NY;
const fogPixels = new ImageData(NX, NY);
let exploredCount = 0, exploredAt = null, fogChanged = true;
const explored = () => Math.floor(exploredCount / reachable * 1000) / 10;   // 百分比,一位小数
function resetExplored() {
  exploredCells.fill(0);
  exploredCount = 0;
  exploredAt = null;
  for (let i = 0; i < fogPixels.data.length; i += 4) fogPixels.data.set(C.unexplored, i);
  fogChanged = true;
}
function explore() {
  if (exploredAt && distance(exploredAt, coyote) < CELL) return;
  exploredAt = { x: coyote.x, y: coyote.y };
  const cx = Math.round(coyote.x / CELL), cy = Math.round(coyote.y / CELL), r = CONFIG.EXPLORE_DISTANCE / CELL;
  for (let y = Math.max(0, Math.ceil(cy - r)); y <= Math.min(NY - 1, cy + r); y++)
    for (let x = Math.max(0, Math.ceil(cx - r)); x <= Math.min(NX - 1, cx + r); x++) {
      const c = y * NX + x;
      if (exploredCells[c] || Math.hypot(x - cx, y - cy) > r) continue;
      exploredCells[c] = 1;
      exploredCount += walkable[c];
      fogPixels.data[c * 4 + 3] = 0;
      fogChanged = true;
    }
}
function drawFog(scale) {
  if (fogChanged) { fog.getContext('2d').putImageData(fogPixels, 0, 0); fogChanged = false; }
  ctx.save();
  ctx.scale(scale, scale);
  ctx.clip(boundary);
  ctx.drawImage(fog, -CELL / 2, -CELL / 2, NX * CELL, NY * CELL);
  ctx.restore();
}

// ---------- 老鼠:在建筑和垃圾桶旁边 ----------
const ratHome = new Uint8Array(NX * NY);
{
  const mark = (x, y, range) => {
    const c = cellOf(x, y), n = Math.ceil(range / CELL);
    for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++)
      if (Math.hypot(i, j) * CELL <= range && walkable[c + j * NX + i]) ratHome[c + j * NX + i] = 1;
  };
  for (const b of MAP_DATA.buildings) for (const r of b) for (let i = 0; i < r.length; i += 2) {
    const x = r[i], y = r[i + 1], dx = r[(i + 2) % r.length] - x, dy = r[(i + 3) % r.length] - y;
    const n = Math.ceil(Math.hypot(dx, dy) / CELL) || 1;
    for (let k = 0; k < n; k++) mark(x + dx * k / n, y + dy * k / n, CONFIG.RAT_HOME_WALL);
  }
  for (const b of bins) mark(b.x, b.y, CONFIG.RAT_HOME_BIN);
}
const goodRatSpot = (x, y) => ratHome[cellOf(x, y)] === 1;
function spawnRat(allowOnScreen) {
  const spot = findSpot(allowOnScreen, CONFIG.RAT_CALM_DISTANCE, goodRatSpot);
  if (spot) rats.push({ ...spot, fleeing: false });
  return !!spot;
}
function updateRats(dt) {
  rats = rats.filter(r => offScreen(r.x, r.y) < CONFIG.RABBIT_LOST_RANGE);
  if (rats.length < ratMax()) {
    ratTimer -= dt;
    if (ratTimer <= 0 && spawnRat(false)) ratTimer = CONFIG.RAT_RESPAWN;
  }
  const kind = { near: CONFIG.RAT_FLEE_DISTANCE, far: CONFIG.RAT_CALM_DISTANCE, run: CONFIG.RAT_SPEED, walk: CONFIG.RAT_WANDER_SPEED, radius: CONFIG.RAT_RADIUS, ok: goodRatSpot };
  for (const r of rats) movePrey(r, dt, kind);
}

// ---------- 行人:沿小路走 ----------
const nodes = new Map();   // 路口和拐点 -> { x, y, next: [相邻的点] }
const edges = [];          // [点, 点, 长度]
{
  const inBuilding = (x, y) => buildings.some((b, i) => inBox(b, x, y) && inRings(x, y, MAP_DATA.buildings[i]));
  const node = (x, y) => {
    const k = x + ',' + y;
    if (!nodes.has(k)) nodes.set(k, { x, y, next: [], ok: x > 0 && y > 0 && x < MAP_DATA.width && y < MAP_DATA.height && nearCell(x, y) >= 0 && inRings(x, y, [MAP_DATA.boundary]) && !inBuilding(x, y) });
    return nodes.get(k);
  };
  const clearLine = (a, b) => {
    const n = Math.ceil(distance(a, b) / 6);
    for (let i = 0; i <= n; i++) {
      const x = a.x + (b.x - a.x) * i / n, y = a.y + (b.y - a.y) * i / n;
      if (wallsNear(x, y).some(w => crosses(w, a.x, a.y, b.x, b.y))) return false;
    }
    return true;
  };
  for (const r of MAP_DATA.roads) if (r.path) for (let i = 2; i < r.pts.length; i += 2) {
    const a = node(r.pts[i - 2], r.pts[i - 1]), b = node(r.pts[i], r.pts[i + 1]);
    if (a === b || !a.ok || !b.ok || a.next.includes(b) || !clearLine(a, b)) continue;
    a.next.push(b); b.next.push(a);
    edges.push([a, b, distance(a, b)]);
  }
  // 去掉不到 60 米的孤立小段,免得行人原地打转
  const seen = new Set();
  for (const start of nodes.values()) {
    if (seen.has(start)) continue;
    const group = [start]; seen.add(start);
    let length = 0;
    for (const n of group) for (const m of n.next) { length += distance(n, m) / 2; if (!seen.has(m)) { seen.add(m); group.push(m); } }
    for (const n of group) n.ok = length >= 60;
  }
}
const walkEdges = edges.filter(e => e[0].ok);

let people = [];
let peopleTimer = 0, dogTimer = 0;

function fillPeople(allowOnScreen) {
  const near = walkEdges.filter(([a, b]) => offScreen((a.x + b.x) / 2, (a.y + b.y) / 2) < CONFIG.PERSON_SPAWN_RANGE);
  const weight = near.map(e => e[2] * crowd(e[0]));   // 人流大的地方,小路上的人多
  const length = near.reduce((sum, e) => sum + e[2], 0), total = weight.reduce((sum, w) => sum + w, 0);
  const want = length ? Math.round(Math.min(CONFIG.PERSON_MAX, length / CONFIG.PERSON_PATH_METERS) * total / length) : 0;
  // 人流变少时,画面外的人先离开,每次最多 3 个
  for (let n = 0; n < 3 && people.length > want; n++) {
    const far = people.reduce((a, b) => offScreen(a.x, a.y) > offScreen(b.x, b.y) ? a : b);
    if (offScreen(far.x, far.y) < CONFIG.DOG_LEASH * 2) break;
    people = people.filter(p => p !== far);
  }
  for (let n = 0; n < 100 && people.length < want; n++) {
    let pick = Math.random() * total;
    const e = near[Math.max(0, weight.findIndex(w => (pick -= w) <= 0))];
    const t = Math.random(), flip = Math.random() < 0.5, from = e[flip ? 1 : 0], to = e[flip ? 0 : 1];
    const p = { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t, from, to, dog: null };
    if (distance(p, coyote) < nearDistance() * 2 || (!allowOnScreen && offScreen(p.x, p.y) < CONFIG.PERSON_SIZE)) continue;
    people.push(p);
  }
}
function updatePeople(dt) {
  people = people.filter(p => offScreen(p.x, p.y) < CONFIG.PERSON_LOST_RANGE);
  peopleTimer -= dt;
  if (peopleTimer <= 0) { peopleTimer = 1; fillPeople(false); }
  // 狗不够时,让画面外的一个行人牵上狗
  dogTimer = Math.max(0, dogTimer - dt);
  if (dogTimer === 0 && people.filter(p => p.dog).length < dogMax()) {
    const p = people.find(p => !p.dog && offScreen(p.x, p.y) > CONFIG.DOG_LEASH * 2);
    if (p) p.dog = { x: p.x, y: p.y, angle: 0 };
  }
  for (const p of people) {
    let left = CONFIG.PERSON_SPEED * dt;
    for (let n = 0; n < 10 && left > 0; n++) {
      const d = distance(p, p.to);
      if (d > left) { p.x += (p.to.x - p.x) / d * left; p.y += (p.to.y - p.y) / d * left; break; }
      left -= d;
      p.x = p.to.x; p.y = p.to.y;
      const choices = p.to.next.filter(m => m !== p.from);   // 不掉头,除非是死路
      const next = choices.length ? choices[Math.floor(Math.random() * choices.length)] : p.from;
      p.from = p.to; p.to = next;
    }
    if (p.dog) {
      const g = p.dog, d = distance(g, p);
      if (d > CONFIG.DOG_LEASH * 2) { g.x = p.x; g.y = p.y; }   // 被墙角挡住时回到主人身边
      else if (d > CONFIG.DOG_LEASH) {
        g.angle = Math.atan2(p.y - g.y, p.x - g.x);
        move(g, Math.cos(g.angle) * (d - CONFIG.DOG_LEASH), Math.sin(g.angle) * (d - CONFIG.DOG_LEASH), 0.5);
      }
    }
  }
  if (people.some(p => distance(p, coyote) < nearDistance())) loseTolerance(CONFIG.PERSON_NEAR_TOLERANCE * dt);
}
// 狗挡路:你不能走近到 DOG_BLOCK 以内,会沿着它周围滑开
function blockByDogs(from) {
  for (const { dog } of people) {
    if (!dog) continue;
    const d = distance(dog, coyote), limit = Math.min(CONFIG.DOG_BLOCK, distance(dog, from));
    if (d >= limit || d === 0) continue;
    move(coyote, (coyote.x - dog.x) / d * (limit - d), (coyote.y - dog.y) / d * (limit - d), CONFIG.COYOTE_RADIUS);
  }
}
let strays = [];   // 被攻击后跑开的狗
function attackDog(p) {
  strays.push({ ...p.dog, turn: 0, left: CONFIG.DOG_FLEE_TIME });
  people = people.filter(o => o !== p);
  chasers.push({ x: p.x, y: p.y, wait: CONFIG.OWNER_WAIT, left: CONFIG.OWNER_CHASE });
  dogTimer = CONFIG.DOG_RESPAWN;
}
function updateStrays(dt) {
  strays = strays.filter(g => (g.left -= dt) > 0 && offScreen(g.x, g.y) < CONFIG.DOG_LENGTH);
  for (const g of strays) {
    if ((g.turn -= dt) <= 0) { g.angle = fleeAngle(g, 0.5); g.turn = 0.15; }
    move(g, Math.cos(g.angle) * CONFIG.DOG_FLEE_SPEED * dt, Math.sin(g.angle) * CONFIG.DOG_FLEE_SPEED * dt, 0.5);
  }
}
// 主人放弃后变回行人,走回最近的小路;附近没有路就离开
function ownerGivesUp(c) {
  let best = null, bestD = 60;
  for (const n of nodes.values()) {
    const d = distance(n, c);
    if (n.ok && n.next.length && d < bestD && openLine(c.x, c.y, n.x, n.y)) { best = n; bestD = d; }
  }
  if (best) people.push({ x: c.x, y: c.y, from: best, to: best, dog: null });
}
function loseTolerance(n) { state.tolerance = Math.max(0, state.tolerance - n); }

// ---------- 追捕者:绕开建筑追郊狼 ----------
let chasers = [];   // 有 left 的是狗主人:先愣 wait 秒,再追 left 秒
let routeTimer = 0;
const steps = new Int32Array(NX * NY);   // 每格走到郊狼要几步,-1 表示没算到

function chaserCount() {
  const level = CONFIG.CHASER_LEVELS.filter(l => state.tolerance < l.below);
  return Math.max(0, ...level.map(l => l.count));
}
function spawnChaser() {
  for (let n = 0; n < 2000; n++) {
    const a = Math.random() * Math.PI * 2, d = CONFIG.CHASER_SPAWN_MIN + Math.random() * (CONFIG.CHASER_SPAWN_MAX - CONFIG.CHASER_SPAWN_MIN);
    const x = coyote.x + Math.cos(a) * d, y = coyote.y + Math.sin(a) * d;
    if (x < 0 || y < 0 || x > MAP_DATA.width || y > MAP_DATA.height || !walkable[cellOf(x, y)]) continue;
    if (n < 1000 && offScreen(x, y) < CONFIG.CHASER_SIZE) continue;
    const c = cellOf(x, y);
    chasers.push({ x: c % NX * CELL, y: Math.floor(c / NX) * CELL });
    return;
  }
}
function updateRoutes() {
  steps.fill(-1);
  const start = nearCell(coyote.x, coyote.y);
  if (start < 0) return;
  let head = 0, tail = 0;
  queue[tail++] = start; steps[start] = 0;
  while (head < tail) {
    const c = queue[head++];
    for (const n of [c + 1, c - 1, c + NX, c - NX])
      if (walkable[n] && steps[n] < 0) { steps[n] = steps[c] + 1; queue[tail++] = n; }
  }
}
function refreshRoutes(dt) {
  routeTimer -= dt;
  if (routeTimer <= 0) { routeTimer = 0.3; updateRoutes(); }
}
// 两点之间能不能直着走过去
function openLine(ax, ay, bx, by) {
  const n = Math.ceil(Math.hypot(bx - ax, by - ay) / 1.5);
  for (let i = 1; i < n; i++) if (!walkable[cellOf(ax + (bx - ax) * i / n, ay + (by - ay) * i / n)]) return false;
  return true;
}
function chaserTarget(c) {
  if (distance(c, coyote) < 200 && openLine(c.x, c.y, coyote.x, coyote.y)) return coyote;
  let cell = nearCell(c.x, c.y), target = null;
  if (cell < 0 || steps[cell] < 0) return coyote;
  for (let i = 0; i < 12 && steps[cell] > 0; i++) {
    cell = [cell + 1, cell - 1, cell + NX, cell - NX].find(n => steps[n] === steps[cell] - 1);
    if (cell === undefined) break;
    const p = { x: cell % NX * CELL, y: Math.floor(cell / NX) * CELL };
    if (target && !openLine(c.x, c.y, p.x, p.y)) break;
    target = p;
  }
  return target || coyote;
}
function updateChasers(dt) {
  const count = chaserCount();
  const owners = chasers.filter(c => c.left !== undefined);
  for (const c of owners) if (c.wait > 0) c.wait -= dt; else c.left -= dt;
  owners.filter(c => c.left <= 0).forEach(ownerGivesUp);
  chasers = chasers.filter(c => c.left === undefined).slice(0, count);
  while (chasers.length < count) { const before = chasers.length; spawnChaser(); if (chasers.length === before) break; }
  chasers.push(...owners.filter(c => c.left > 0));
  if (!chasers.length) return false;
  refreshRoutes(dt);
  const active = chasers.filter(c => !(c.wait > 0));
  for (const c of active) {
    const t = chaserTarget(c), d = distance(c, t), v = Math.min(d, (c.left === undefined ? CONFIG.CHASER_SPEED : CONFIG.OWNER_SPEED) * dt);
    if (d > 0) move(c, (t.x - c.x) / d * v, (t.y - c.y) / d * v, CONFIG.CHASER_RADIUS);
  }
  return active.some(c => distance(c, coyote) <= CONFIG.CHASER_CATCH_DISTANCE);
}

// ---------- 敌对族群:各守一块领地,你进去才追,不会追出领地 ----------
let rivals = [];   // { x, y, angle, turn, pack }
const inTerritory = (o, pack) => distance(o, pack) <= pack.radius;
const territoryAt = o => state.packs ? CONFIG.PACKS.find(p => inTerritory(o, p)) : undefined;

function spawnRivals() {
  rivals = [];
  state.biteRest = 0;
  if (!state.packs) return;
  for (const pack of CONFIG.PACKS) for (let i = 0, n = 0; i < pack.count && n < 1000; n++) {
    const a = Math.random() * Math.PI * 2, d = Math.random() * pack.radius * 0.8;
    const c = cellOf(pack.x + Math.cos(a) * d, pack.y + Math.sin(a) * d);
    if (!walkable[c]) continue;
    rivals.push({ x: c % NX * CELL, y: Math.floor(c / NX) * CELL, angle: a, turn: 0, pack });
    i++;
  }
}
// 返回这一帧有没有被咬
function updateRivals(dt) {
  state.biteRest = Math.max(0, state.biteRest - dt);
  const pack = territoryAt(coyote);
  const group = rivals.filter(r => r.pack === pack);
  // 一只发现你,整群都来追;你离开领地才停
  if (!group.length) { alerted = null; } else if (group.some(r => distance(r, coyote) < CONFIG.PACK_NOTICE_DISTANCE)) alerted = pack;
  if (alerted && !chasers.length) refreshRoutes(dt);
  for (const r of rivals) {
    if (r.pack !== alerted) {
      wander(r, dt, (x, y) => inTerritory({ x, y }, r.pack) && walkable[cellOf(x, y)]);
      continue;
    }
    const t = chaserTarget(r), d = distance(r, t), v = Math.min(d, CONFIG.PACK_SPEED * dt);
    if (d > 0.01) r.angle = Math.atan2(t.y - r.y, t.x - r.x);
    if (state.biteRest > 0 || d === 0) continue;
    const x = r.x, y = r.y;
    move(r, (t.x - x) / d * v, (t.y - y) / d * v, CONFIG.CHASER_RADIUS);
    if (!inTerritory(r, r.pack)) { r.x = x; r.y = y; }
  }
  if (!alerted || state.biteRest > 0 || !group.some(r => distance(r, coyote) <= CONFIG.PACK_BITE_DISTANCE)) return false;
  state.biteRest = CONFIG.PACK_BITE_REST;
  state.satiety = Math.max(0, state.satiety - CONFIG.PACK_BITE);
  return true;
}
let alerted = null;   // 正在追你的族群

// ---------- 互动:吃最近的食物;没有食物时攻击最近的狗 ----------
function interact() {
  if (state.over) return;
  // 带着食物回到窝里:喂幼崽
  if (state.carrying && state.fed !== null && !pupGrown() && inDen()) {
    state.carrying = false;
    state.fed++;
    return;
  }
  const eat = n => {
    state.satiety = Math.min(CONFIG.SATIETY_MAX, state.satiety + n);
    if (state.fed !== null && !pupGrown()) state.carrying = true;   // 有幼崽要喂时,留一份带回窝
  };
  const options = [
    ...rabbits.map(r => [r, () => {
      if (rabbits.length >= rabbitMax()) rabbitTimer = CONFIG.RABBIT_RESPAWN;
      rabbits = rabbits.filter(o => o !== r);
      eat(CONFIG.RABBIT_FOOD);
    }]),
    ...bins.filter(b => b.wait <= 0).map(b => [b, () => {
      b.wait = CONFIG.BIN_RESET;
      eat(CONFIG.BIN_FOOD);
      loseTolerance(CONFIG.BIN_TOLERANCE);
    }]),
    ...rats.map(r => [r, () => {
      if (rats.length >= ratMax()) ratTimer = CONFIG.RAT_RESPAWN;
      rats = rats.filter(o => o !== r);
      eat(CONFIG.RAT_FOOD);
    }]),
  ];
  const nearest = list => list.filter(([o]) => distance(o, coyote) <= CONFIG.INTERACT_DISTANCE)
    .sort((a, b) => distance(a[0], coyote) - distance(b[0], coyote))[0];
  const food = nearest(options);
  if (food) { food[1](); return; }
  // 正要结伴、生幼崽或搬家时,不会误伤旁边的狗
  if ((!mate && loner && distance(loner, coyote) <= CONFIG.MATE_DISTANCE) || inDen() || spotHere()) return;
  const dog = nearest(people.filter(p => p.dog).map(p => [p.dog, p]));
  if (dog) attackDog(dog[1]);
}

// ---------- 伴侣 ----------
let loner = null, lonerTimer = 0;   // 附近那只独行的郊狼
let mate = null;                    // 已经结伴的;trail 是你走过的路,它沿着走,所以不会穿墙

const inDen = () => distance(coyote, den) <= CONFIG.DEN_RADIUS;

function wander(o, dt, ok) {
  o.turn -= dt;
  if (o.turn <= 0) { o.angle = Math.random() * Math.PI * 2; o.turn = 1 + Math.random() * 3; }
  const dx = Math.cos(o.angle) * CONFIG.MATE_WANDER_SPEED * dt, dy = Math.sin(o.angle) * CONFIG.MATE_WANDER_SPEED * dt;
  if (ok(o.x + dx, o.y + dy)) move(o, dx, dy, CONFIG.COYOTE_RADIUS); else o.turn = 0;
}
// 独行的郊狼不进别人的领地
function lonerSpot(allowOnScreen) {
  const spot = grassSpot(allowOnScreen);
  return spot && !territoryAt(spot) ? spot : null;
}
function updateLoner(dt) {
  if (mate) return;
  if (loner && offScreen(loner.x, loner.y) > CONFIG.MATE_LOST_RANGE) loner = null;
  if (!loner) {
    lonerTimer -= dt;
    if (lonerTimer <= 0 && (loner = lonerSpot(false))) lonerTimer = CONFIG.MATE_RESPAWN;
    return;
  }
  if (distance(loner, coyote) < CONFIG.MATE_CALM_DISTANCE) loner.angle = Math.atan2(coyote.y - loner.y, coyote.x - loner.x);
  else wander(loner, dt, (x, y) => goodRabbitSpot(x, y) && !territoryAt({ x, y }));
}
function updateMate(dt) {
  if (!mate) return;
  if (state.fed !== null && distance(mate, den) <= CONFIG.MATE_DEN_RANGE) {
    wander(mate, dt, (x, y) => Math.hypot(x - den.x, y - den.y) < CONFIG.MATE_DEN_RANGE);
    return;
  }
  let trail = mate.trail;
  const end = trail.at(-1);
  if (state.fed === null && distance(end, coyote) > 1) trail.push({ x: coyote.x, y: coyote.y });
  // 离得近、中间没墙就抄近路,不用重走你绕过的圈
  if (state.fed === null && distance(mate, coyote) < 40 && openLine(mate.x, mate.y, coyote.x, coyote.y)) trail = mate.trail = trail.slice(-1);
  let left = CONFIG.WALK_SPEED * CONFIG.SPRINT_MULTIPLIER * 1.1 * dt;
  while (left > 0 && trail.length && (state.fed !== null || distance(mate, coyote) > CONFIG.MATE_FOLLOW_GAP)) {
    const p = trail[0], d = distance(mate, p);
    if (d > 0.01) mate.angle = Math.atan2(p.y - mate.y, p.x - mate.x);
    if (d > left) { mate.x += (p.x - mate.x) / d * left; mate.y += (p.y - mate.y) / d * left; break; }
    left -= d;
    mate.x = p.x; mate.y = p.y;
    if (trail.length === 1) break;
    trail.shift();
  }
}

// ---------- 按住空格:在独行郊狼旁边结伴,在窝里生幼崽,在空窝点搬家 ----------
const spotHere = () => CONFIG.DENS.find(d => d !== den && distance(d, coyote) <= CONFIG.DEN_RADIUS);
function moveText() {   // 能不能搬到脚下这个窝点,不能的话差什么
  if (state.fed !== null) return T.moveHasPup;
  if (state.moved) return T.moveDone;
  if (!mate) return T.moveNeedMate;
  if (state.satiety < CONFIG.MOVE_MIN_SATIETY && state.holdKind !== 'move') return T.moveNeedFood(CONFIG.MOVE_MIN_SATIETY);
  return T.moveReady;
}
function holdKind() {
  if (!keys.has(' ')) return null;
  if (!mate && loner && distance(loner, coyote) <= CONFIG.MATE_DISTANCE) return 'mate';
  if (spotHere()) return moveText() === T.moveReady ? 'move' : null;
  // 年龄和饱腹值只在开始时检查,按住期间掉到 80 以下不会中断
  const ready = state.satiety >= CONFIG.PUP_MIN_SATIETY && state.age >= CONFIG.PUP_MIN_AGE;
  return mate && state.fed === null && inDen() && (ready || state.holdKind === 'birth') ? 'birth' : null;
}
const holdTime = () => ({ mate: CONFIG.MATE_HOLD_TIME, birth: CONFIG.PUP_HOLD_TIME, move: CONFIG.MOVE_HOLD_TIME })[state.holdKind];

function updateFamily(dt) {
  const kind = holdKind();
  state.hold = kind && kind === state.holdKind ? state.hold + dt : 0;
  state.holdKind = kind;
  if (kind && state.hold >= holdTime()) {
    state.hold = 0;
    state.holdKind = null;
    if (kind === 'mate') {
      mate = { ...loner, trail: [{ x: coyote.x, y: coyote.y }] };
      loner = null;
    } else if (kind === 'move') {
      den = spotHere();
      state.moved = true;
      state.satiety -= CONFIG.MOVE_COST;
      state.tolerance = Math.min(CONFIG.TOLERANCE_MAX, state.tolerance + CONFIG.MOVE_TOLERANCE);
    } else {
      state.fed = 0;
      state.satiety -= CONFIG.PUP_COST;
      state.feedTimer = CONFIG.MATE_FEED_INTERVAL;
    }
  }
  // 伴侣隔一段时间喂一次
  if (state.fed !== null && !pupGrown() && (state.feedTimer -= dt) <= 0) {
    state.fed++;
    state.feedTimer = CONFIG.MATE_FEED_INTERVAL;
  }
  if (pupGrown()) state.carrying = false;
}

// ---------- 更新 ----------
function update(dt) {
  if (paused || state.over) return;
  const from = { x: coyote.x, y: coyote.y };
  const sprinting = moveCoyote(dt);
  state.walked += distance(from, coyote);   // 只算真的走动的,撞墙不算
  explore();
  state.stamina = Math.max(0, Math.min(CONFIG.STAMINA_MAX, state.stamina + (sprinting ? -dt : CONFIG.STAMINA_RECOVERY * dt)));
  if (state.stamina === 0) {
    state.exhausted = true;
    if (touch && !sprintHeld) keys.delete('Shift');
  }
  else if (state.stamina >= CONFIG.STAMINA_MAX * CONFIG.STAMINA_RESTART) state.exhausted = false;
  updateRabbits(dt);
  updateRats(dt);
  updatePeople(dt);
  updateStrays(dt);
  const caught = updateChasers(dt), bitten = updateRivals(dt);
  updateLoner(dt);
  updateMate(dt);
  updateFamily(dt);
  for (const b of bins) {
    b.wait = Math.max(0, b.wait - dt);
    if (offScreen(b.x, b.y) === 0) b.seen = true;
  }
  const hunger = CONFIG.HUNGER_PER_SECOND * CONFIG.HUNGER_GROWTH ** (state.generation - 1);
  state.satiety = Math.max(0, state.satiety - hunger * (sprinting ? CONFIG.SPRINT_HUNGER_MULTIPLIER : 1) * dt);
  state.age += dt;
  state.time = (state.time + dt * 24 / CONFIG.DAY_LENGTH) % 24;
  if (caught) die('caught');
  else if (state.satiety <= 0) die(bitten ? 'bitten' : 'starved');
  else if (state.age >= CONFIG.MAX_AGE) die('oldAge');
}

// 返回这一帧是不是在冲刺
function moveCoyote(dt) {
  const dx = stick ? stick.x : keys.has('ArrowRight') - keys.has('ArrowLeft');
  const dy = stick ? stick.y : keys.has('ArrowDown') - keys.has('ArrowUp');
  if (!dx && !dy) return false;
  const sprinting = keys.has('Shift') && !state.exhausted;
  const speed = CONFIG.WALK_SPEED * (sprinting ? CONFIG.SPRINT_MULTIPLIER : 1);
  const len = Math.hypot(dx, dy);
  coyote.angle = Math.atan2(dy, dx);
  const from = { x: coyote.x, y: coyote.y };
  move(coyote, dx / len * speed * dt, dy / len * speed * dt, CONFIG.COYOTE_RADIUS);
  blockByDogs(from);
  return sprinting;
}

// ---------- 画面 ----------
let viewW = 0, viewH = 0, dpr = 1;
function resize() {
  dpr = window.devicePixelRatio || 1;
  viewW = innerWidth; viewH = innerHeight;
  canvas.width = Math.round(viewW * dpr);
  canvas.height = Math.round(viewH * dpr);
}
addEventListener('resize', resize);
resize();

// 不会动的部分:地面、学院底色、道路、建筑、地标。小地图和大地图也用它
function drawWorld(visible) {
  if (visible(sea)) { ctx.fillStyle = C.sea; ctx.fill(sea.path); }
  ctx.fillStyle = C.sand;
  for (const p of sands) if (visible(p)) ctx.fill(p.path, 'evenodd');
  for (const g of greens) if (visible(g)) { ctx.fillStyle = g.color; ctx.fill(g.path, 'evenodd'); }
  for (const c of colleges) if (visible(c)) { ctx.fillStyle = C.colleges[c.id]; ctx.fill(c.path); }
  ctx.fillStyle = C.path;
  for (const p of plazas) if (visible(p)) ctx.fill(p.path, 'evenodd');
  ctx.lineCap = ctx.lineJoin = 'round';
  for (const [list, color] of [[paths, C.path], [roads, C.road]]) {
    ctx.strokeStyle = color;
    for (const r of list) if (visible(r)) { ctx.lineWidth = r.width; ctx.stroke(r.path); }
  }
  // 桥:两边留出人行道的颜色,才看得出架在公路上面
  ctx.lineCap = 'butt';
  for (const [extra, color] of [[14, C.path], [0, C.road]]) {
    ctx.strokeStyle = color;
    for (const r of roads) if (r.bridge && visible(r)) { ctx.lineWidth = r.width + extra; ctx.stroke(r.path); }
  }
  drawSnakePath();
  ctx.fillStyle = C.building; ctx.strokeStyle = C.buildingEdge; ctx.lineWidth = 0.6;
  for (const b of buildings) if (visible(b)) { ctx.fill(b.path, 'evenodd'); ctx.stroke(b.path); }
  drawGeisel();
  drawFallenStar();
}

function draw() {
  const s = CONFIG.PIXELS_PER_METER;
  const left = coyote.x - viewW / 2 / s, top = coyote.y - viewH / 2 / s;
  const right = left + viewW / s, bottom = top + viewH / s;
  const visible = o => o.x1 > left && o.x0 < right && o.y1 > top && o.y0 < bottom;

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = C.ground;
  ctx.fillRect(0, 0, viewW, viewH);
  ctx.setTransform(dpr * s, 0, 0, dpr * s, -left * s * dpr, -top * s * dpr);

  drawWorld(visible);
  if (state.packs) CONFIG.PACKS.forEach(p => drawTerritory(p.x, p.y, p.radius, 1.2, 6));
  bins.forEach(drawBin);

  drawSunGod();

  ctx.fillStyle = C.outside;
  ctx.fill(outside, 'evenodd');
  if (visible(sea)) {   // 边界外的海不变暗
    ctx.save();
    ctx.clip(outside, 'evenodd');
    ctx.fillStyle = C.sea; ctx.fill(sea.path);
    ctx.restore();
  }
  ctx.strokeStyle = C.boundary; ctx.lineWidth = 1;
  ctx.stroke(boundary);

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  drawLabels(left, top, s);
  ctx.setTransform(dpr * s, 0, 0, dpr * s, -left * s * dpr, -top * s * dpr);

  for (const d of CONFIG.DENS) if (d !== den) drawSpot(d);
  drawDen();
  rabbits.forEach(drawRabbit);
  rats.forEach(drawRat);
  if (state.fed !== null) drawPup({ x: den.x - 4, y: den.y + CONFIG.DEN_RADIUS + 3, angle: 0 }, state.fed);
  people.forEach(drawPerson);
  strays.forEach(drawDog);
  if (loner) {
    drawMate(loner);
    if (state.holdKind === 'mate') drawHold(loner.x, loner.y, CONFIG.COYOTE_LENGTH * 0.7);
  }
  if (mate) drawMate(mate);
  drawCoyote();
  if (state.holdKind === 'move') drawHold(coyote.x, coyote.y, CONFIG.DEN_RADIUS);
  if (state.carrying) drawFood(coyote);
  rivals.forEach(drawRival);
  for (const c of chasers) drawDot(c, CONFIG.CHASER_SIZE, C.chaser);

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = `rgba(${C.night}, ${0.42 * darkness()})`;
  ctx.fillRect(0, 0, viewW, viewH);
  drawMoveText(left, top, s);
  drawBite();
  drawDenArrow((den.x - left) * s, (den.y - top) * s);
}

// ---------- 地标造型(只改样子,碰撞不变) ----------
const placeNamed = name => MAP_DATA.places.find(p => p.name === name);
function shapeAround(name) {   // 以中心为原点的外轮廓,方便缩放
  const r = placeNamed(name).rings[0], b = makeShape([r]);
  const x = (b.x0 + b.x1) / 2, y = (b.y0 + b.y1) / 2;
  return { x, y, path: makeShape([r.map((v, i) => v - (i % 2 ? y : x))]).path };
}

// Geisel:从上往下看是一层层缩小的混凝土和玻璃
const geisel = shapeAround('Geisel Library');
function drawGeisel() {
  ctx.save();
  ctx.translate(geisel.x, geisel.y);
  [[1, '#8f9296'], [0.93, '#cfd0cc'], [0.8, '#5f8fae'], [0.75, '#d9dad6'], [0.6, '#5f8fae'], [0.55, '#e4e4e0'], [0.36, '#5f8fae'], [0.31, '#efefec']].forEach(([k, color]) => {
    ctx.save(); ctx.scale(k, k); ctx.fillStyle = color; ctx.fill(geisel.path); ctx.restore();
  });
  // 四面伸出的混凝土斜梁
  ctx.strokeStyle = '#a4a6a6'; ctx.lineWidth = 1.2;
  for (const side of [0, 1, 2, 3]) {
    ctx.save(); ctx.rotate(side * Math.PI / 2); ctx.beginPath();
    for (const o of [-9, -3, 3, 9]) { ctx.moveTo(o, -17); ctx.lineTo(o, -31); }
    ctx.stroke(); ctx.restore();
  }
  ctx.restore();
}

// Fallen Star:斜挂在 Jacobs Hall 楼角的蓝色小屋,带小花园
const fallenStar = shapeAround('Fallen Star');
function drawFallenStar() {
  ctx.save();
  ctx.translate(fallenStar.x, fallenStar.y);
  ctx.fillStyle = '#79b356'; ctx.beginPath(); ctx.arc(0, 0, 7.5, 0, Math.PI * 2); ctx.fill();   // 花园
  ctx.rotate(0.68);
  ctx.fillStyle = '#ffffff'; ctx.fillRect(-5, -4.2, 10, 8.4);
  ctx.fillStyle = '#86bfe6'; ctx.fillRect(-4.4, -3.6, 8.8, 3.6);                               // 两片屋顶
  ctx.fillStyle = '#5c9fcf'; ctx.fillRect(-4.4, 0, 8.8, 3.6);
  ctx.fillStyle = '#b5493a'; ctx.fillRect(1.8, -2.8, 1.7, 1.7);                                // 烟囱
  ctx.restore();
}

// Snake Path:蛇身是鳞片花纹,蛇头朝 Geisel
const snake = (() => {
  const line = MAP_DATA.places.filter(p => p.name === 'Snake Path').sort((a, b) => b.pts.length - a.pts.length)[0].pts;
  const pts = [];
  for (let i = 0; i < line.length; i += 2) pts.push({ x: line[i], y: line[i + 1] });
  if (Math.hypot(pts[0].x - geisel.x, pts[0].y - geisel.y) > Math.hypot(pts.at(-1).x - geisel.x, pts.at(-1).y - geisel.y)) pts.reverse();
  return { head: pts[0], angle: Math.atan2(pts[0].y - pts[1].y, pts[0].x - pts[1].x), path: makeShape([pts.flatMap(p => [p.x, p.y])], { width: 4 }).path };
})();
function drawSnakePath() {
  ctx.save();
  ctx.lineCap = 'butt';
  for (const [width, color, dash] of [[4.6, '#4b5a52', []], [3.8, '#8fa08a', []], [3.8, '#5d7a6b', [1.6, 1.6]], [1.3, '#c9b46a', [1.6, 1.6]]]) {
    ctx.strokeStyle = color; ctx.lineWidth = width; ctx.setLineDash(dash); ctx.stroke(snake.path);
  }
  ctx.setLineDash([]);
  ctx.translate(snake.head.x, snake.head.y); ctx.rotate(snake.angle);
  ctx.strokeStyle = '#c23b32'; ctx.lineWidth = 0.6;                                            // 舌头
  ctx.beginPath(); ctx.moveTo(4, 0); ctx.lineTo(7, 0); ctx.lineTo(8.4, -1); ctx.moveTo(7, 0); ctx.lineTo(8.4, 1); ctx.stroke();
  ctx.fillStyle = '#4b5a52'; ctx.beginPath(); ctx.ellipse(1, 0, 4.6, 3.3, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f3d84b';
  for (const e of [-1.5, 1.5]) { ctx.beginPath(); ctx.arc(2.6, e, 0.75, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}

// Sun God:站在拱门上的彩色大鸟,正面画出来才认得
function drawSunGod() {
  ctx.save();
  ctx.translate(MAP_DATA.sunGod.x, MAP_DATA.sunGod.y);
  const box = (color, x, y, w, h) => { ctx.fillStyle = color; ctx.fillRect(x, y, w, h); };
  box('#8d9188', -3.2, 3, 1.8, 5); box('#8d9188', 1.4, 3, 1.8, 5); box('#8d9188', -3.2, 2.6, 6.4, 1.6);   // 拱门
  for (const s of [-1, 1]) {                                                                 // 翅膀
    ctx.save(); ctx.scale(s, 1);
    box('#1f5fbf', 1.8, -4.4, 6.4, 1.5); box('#e23b2e', 1.8, -2.9, 5.6, 1.5); box('#2f9e4f', 1.8, -1.4, 4.4, 1.4);
    ctx.restore();
  }
  box('#f2b21b', -2.2, -4.6, 4.4, 7.4);                                                      // 身体
  box('#e23b2e', -1.2, -2.6, 2.4, 2.4);
  box('#1f5fbf', -1.5, -6.8, 3, 2.4);                                                        // 头
  box('#f2b21b', -0.6, -5.8, 1.2, 1.5);                                                      // 嘴
  for (const x of [-2.1, -0.4, 1.3]) box('#f6c945', x, -8.6, 0.8, 1.9);                      // 金冠
  ctx.restore();
}

function drawBin(b) {
  ctx.fillStyle = b.wait > 0 ? C.binEmpty : C.bin;
  ctx.fillRect(b.x - 1.5, b.y - 1.5, 3, 3);
}

function drawDen({ x, y } = den) {
  ctx.beginPath(); ctx.arc(x, y, CONFIG.DEN_RADIUS, 0, Math.PI * 2);
  ctx.fillStyle = C.den; ctx.fill();
  ctx.strokeStyle = C.denRing; ctx.lineWidth = 1.2; ctx.stroke();
  if (state.holdKind === 'birth') drawHold(x, y, CONFIG.DEN_RADIUS);
}

function drawSpot({ x, y }) {   // 空窝点
  ctx.beginPath(); ctx.arc(x, y, CONFIG.DEN_RADIUS, 0, Math.PI * 2);
  ctx.fillStyle = C.denSpot; ctx.fill();
  ctx.setLineDash([2.5, 1.9]);
  ctx.strokeStyle = C.den; ctx.lineWidth = 1; ctx.stroke();
  ctx.setLineDash([]);
}
function drawMoveText(left, top, s) {   // 站在空窝点上时,写明能不能搬
  const spot = spotHere();
  if (!spot || state.over) return;
  ctx.font = `600 16px ${LABEL_FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineWidth = 4; ctx.strokeStyle = '#fff'; ctx.fillStyle = C.den;
  const x = (spot.x - left) * s, y = (spot.y - top - CONFIG.DEN_RADIUS) * s - 16;
  ctx.strokeText(moveText(), x, y); ctx.fillText(moveText(), x, y);
}

function drawDot(o, size, color) {
  ctx.beginPath(); ctx.arc(o.x, o.y, size / 2, 0, Math.PI * 2);
  ctx.fillStyle = color; ctx.fill();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 0.5; ctx.stroke();
}

function drawPerson(p) {
  if (p.dog) {
    ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.dog.x, p.dog.y);                  // 牵狗绳
    ctx.strokeStyle = C.dogDark; ctx.lineWidth = 0.4; ctx.stroke();
    drawDog(p.dog);
  }
  drawDot(p, CONFIG.PERSON_SIZE, C.person);
}
function drawDog(g) {
  const L = CONFIG.DOG_LENGTH;
  ctx.save();
  ctx.translate(g.x, g.y);
  ctx.rotate(g.angle);
  ctx.fillStyle = C.dogDark; ctx.fillRect(-L * 0.5, -L * 0.25, L, L * 0.5);
  ctx.fillStyle = C.dog; ctx.fillRect(-L * 0.4, -L * 0.13, L * 0.45, L * 0.26);
  ctx.restore();
}

function drawRat(r) {
  const L = CONFIG.RAT_LENGTH;
  ctx.save();
  ctx.translate(r.x, r.y);
  ctx.rotate(r.angle);
  ctx.beginPath(); ctx.moveTo(-L * 0.4, 0); ctx.quadraticCurveTo(-L * 0.8, L * 0.25, -L * 1.1, -L * 0.05);   // 尾巴
  ctx.strokeStyle = C.ratDark; ctx.lineWidth = L * 0.12; ctx.stroke();
  ctx.beginPath(); ctx.ellipse(0, 0, L * 0.5, L * 0.27, 0, 0, Math.PI * 2);
  ctx.fillStyle = C.rat; ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(L * 0.2, -L * 0.2, L * 0.1, 0, Math.PI * 2); ctx.arc(L * 0.2, L * 0.2, L * 0.1, 0, Math.PI * 2);   // 耳朵
  ctx.fillStyle = C.ratDark; ctx.fill();
  ctx.restore();
}

function drawRabbit(r) {
  const L = CONFIG.RABBIT_LENGTH;
  ctx.save();
  ctx.translate(r.x, r.y);
  ctx.rotate(r.angle);
  ctx.fillStyle = C.rabbitDark; ctx.fillRect(-L * 0.5, -L * 0.25, L, L * 0.5);           // 描边
  ctx.fillStyle = C.rabbit; ctx.fillRect(-L * 0.42, -L * 0.17, L * 0.84, L * 0.34);      // 身体
  ctx.fillStyle = C.rabbitDark;
  ctx.fillRect(L * 0.02, -L * 0.14, L * 0.26, L * 0.09);                                 // 耳朵
  ctx.fillRect(L * 0.02, L * 0.05, L * 0.26, L * 0.09);
  ctx.restore();
}

// 按住空格的进度:白圈转满就完成
function drawHold(x, y, radius) {
  ctx.beginPath(); ctx.arc(x, y, radius, -Math.PI / 2, (state.hold / holdTime() * 2 - 0.5) * Math.PI);
  ctx.strokeStyle = C.pupProgress; ctx.lineWidth = 1.8; ctx.stroke();
}

const drawMate = o => drawCoyote(o, CONFIG.COYOTE_LENGTH, C.mate, C.mateDark);
const drawRival = o => drawCoyote(o, CONFIG.COYOTE_LENGTH, C.rival, C.rivalDark);
function drawTerritory(x, y, radius, width, dash) {
  ctx.beginPath(); ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fillStyle = C.territory; ctx.fill();
  ctx.setLineDash([dash, dash]);
  ctx.strokeStyle = C.territoryEdge; ctx.lineWidth = width; ctx.stroke();
  ctx.setLineDash([]);
}
// 刚被咬时,头上飘出扣掉的饱腹值
function drawBite() {
  const t = CONFIG.PACK_BITE_REST - state.biteRest;
  if (state.biteRest <= 0 || t > 1.2) return;
  ctx.font = `700 22px ${LABEL_FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineWidth = 4; ctx.strokeStyle = '#fff'; ctx.fillStyle = C.territoryEdge;
  const text = '−' + CONFIG.PACK_BITE, y = viewH / 2 - 26 - t * 20;
  ctx.strokeText(text, viewW / 2, y); ctx.fillText(text, viewW / 2, y);
}
// 幼崽每喂一次就大一点
const drawPup = (o, fed) => drawCoyote(o, CONFIG.COYOTE_LENGTH * (0.55 + 0.3 * Math.min(1, fed / CONFIG.PUP_FEEDS)));
function drawFood(o) {   // 叼在嘴里的食物
  const d = CONFIG.COYOTE_LENGTH * 0.5;
  ctx.fillStyle = C.food;
  ctx.fillRect(o.x + Math.cos(o.angle) * d - 1, o.y + Math.sin(o.angle) * d - 1, 2, 2);
}

function drawCoyote(o = coyote, L = CONFIG.COYOTE_LENGTH, color = C.coyote, dark = C.coyoteDark) {
  ctx.save();
  ctx.translate(o.x, o.y);
  ctx.rotate(o.angle);
  ctx.fillStyle = dark; ctx.fillRect(-L * 0.5, -L * 0.06, L * 0.25, L * 0.12);   // 尾巴
  ctx.fillStyle = color;
  ctx.fillRect(-L * 0.28, -L * 0.14, L * 0.5, L * 0.28);                                 // 身体
  ctx.fillRect(L * 0.18, -L * 0.11, L * 0.2, L * 0.22);                                  // 头
  ctx.fillRect(L * 0.38, -L * 0.05, L * 0.12, L * 0.1);                                  // 鼻子
  ctx.fillStyle = dark;
  ctx.fillRect(L * 0.18, -L * 0.16, L * 0.08, L * 0.08);                                 // 耳朵
  ctx.fillRect(L * 0.18, L * 0.08, L * 0.08, L * 0.08);
  ctx.restore();
}

// 窝不在画面里时,在屏幕边缘画一个指向它的箭头
function drawDenArrow(sx, sy) {
  if (sx > 0 && sx < viewW && sy > 0 && sy < viewH) return;
  const dx = sx - viewW / 2, dy = sy - viewH / 2, m = CONFIG.ARROW_MARGIN, a = CONFIG.ARROW_SIZE;
  const k = Math.min((viewW / 2 - m) / Math.abs(dx || 1e-9), (viewH / 2 - m) / Math.abs(dy || 1e-9));
  const x = viewW / 2 + dx * k;
  let y = viewH / 2 + dy * k;
  for (const id of ['hud', 'tools', 'legend', 'credit', 'minimap', 'stick', 'sprint', 'act']) {   // 别被界面面板挡住
    const r = document.getElementById(id).getBoundingClientRect();
    if (x > r.left - a && x < r.right + a && y > r.top - a && y < r.bottom + a) y = r.top < viewH / 2 ? r.bottom + a * 1.5 : r.top - a * 1.5;
  }
  drawArrow(x, y, Math.atan2(dy, dx));
}
function drawArrow(x, y, angle) {
  const a = CONFIG.ARROW_SIZE;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.moveTo(a, 0); ctx.lineTo(-a * 0.7, -a * 0.8); ctx.lineTo(-a * 0.3, 0); ctx.lineTo(-a * 0.7, a * 0.8);
  ctx.closePath();
  ctx.fillStyle = C.arrow; ctx.fill();
  ctx.strokeStyle = C.den; ctx.lineWidth = 2; ctx.stroke();
  ctx.restore();
}

const clock = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
function pupText() {   // 幼崽怎么样了;还没有的话,下一步该做什么
  if (pupGrown()) return T.pupGrown;
  if (state.fed !== null) return T.pupFed(state.fed, CONFIG.PUP_FEEDS, state.carrying);
  if (!mate) return T.pupNeedMate;
  if (state.age < CONFIG.PUP_MIN_AGE) return T.pupNeedAge(clock(CONFIG.PUP_MIN_AGE));
  if (state.satiety < CONFIG.PUP_MIN_SATIETY && state.holdKind !== 'birth') return T.pupNeedFood(CONFIG.PUP_MIN_SATIETY);
  return T.pupReady;
}
function drawHud() {
  document.getElementById('sprint').classList.toggle('on', keys.has('Shift') && !state.exhausted);
  const bar = document.getElementById('stamina').style;
  bar.width = state.stamina / CONFIG.STAMINA_MAX * 100 + '%';
  bar.background = state.exhausted ? C.staminaEmpty : C.stamina;
  document.getElementById('satiety').textContent = Math.ceil(state.satiety);
  document.getElementById('tolerance').textContent = Math.ceil(state.tolerance);
  document.getElementById('generation').textContent = T.generation(state.generation);
  document.getElementById('pup').textContent = pupText();
  document.getElementById('explored').textContent = T.percent(explored());
  document.getElementById('walked').textContent = T.distance(state.walked);
  // 分钟只显示到十位,不然跳得太快
  document.getElementById('time').textContent = `${Math.floor(state.time)}:${Math.floor(state.time % 1 * 6)}0 ${isDay() ? T.day : T.night}`;
  document.getElementById('age').textContent = clock(state.age) + ' / ' + clock(CONFIG.MAX_AGE);
}

// ---------- 地名:开始时排好位置,互相重叠的只留重要的 ----------
const LABEL_FONT = 'system-ui, "PingFang SC", "Microsoft YaHei", sans-serif';
const LABEL_STYLE = {
  building: { font: `600 ${CONFIG.LABEL_BUILDING_SIZE}px ${LABEL_FONT}`, size: CONFIG.LABEL_BUILDING_SIZE, color: C.labelBuilding, edge: C.labelBuildingEdge },
  road: { font: `600 ${CONFIG.LABEL_ROAD_SIZE}px ${LABEL_FONT}`, size: CONFIG.LABEL_ROAD_SIZE, color: C.labelRoad, edge: C.labelRoadEdge },
  area: { font: `italic 600 ${CONFIG.LABEL_AREA_SIZE}px ${LABEL_FONT}`, size: CONFIG.LABEL_AREA_SIZE, color: C.labelArea, edge: C.labelAreaEdge },
};
const labels = [];   // { x, y, angle, lines, style }
{
  const S = CONFIG.PIXELS_PER_METER, taken = [];
  // 把一块文字拆成一串小圆,用来判断重叠(斜着的路名也适用)
  const dots = (x, y, angle, w, h) => {
    const n = Math.max(1, Math.ceil(w / h)), out = [];
    for (let i = 0; i < n; i++) {
      const t = ((i + 0.5) / n - 0.5) * w;
      out.push({ x: x + Math.cos(angle) * t, y: y + Math.sin(angle) * t, r: h * 0.55 });
    }
    return out;
  };
  const place = (kind, name, lines, x, y, angle) => {
    const style = LABEL_STYLE[kind];
    ctx.font = style.font;
    const mine = lines.flatMap((line, i) => {
      const off = (i - (lines.length - 1) / 2) * style.size * 1.2 / S;
      return dots(x - Math.sin(angle) * off, y + Math.cos(angle) * off, angle, ctx.measureText(line).width / S, style.size * 1.2 / S);
    });
    if (mine.some(a => taken.some(b => Math.hypot(a.x - b.x, a.y - b.y) < a.r + b.r))) return false;
    taken.push(...mine);
    labels.push({ kind, name, x, y, angle, lines, style });
    return true;
  };
  const wrap = (name, style) => {
    ctx.font = style.font;
    const lines = [''];
    for (const word of name.split(' ')) {
      const longer = (lines.at(-1) + ' ' + word).trim();
      if (lines.at(-1) && ctx.measureText(longer).width > CONFIG.LABEL_WRAP) lines.push(word); else lines[lines.length - 1] = longer;
    }
    return lines;
  };
  const apart = (name, x, y, d) => labels.every(l => l.name !== name || Math.hypot(l.x - x, l.y - y) > d);

  const shapes = MAP_DATA.places.filter(p => p.kind !== 'road').sort((a, b) => b.size - a.size);
  for (const p of shapes) for (const [x, y] of p.at)
    if (apart(p.name, x, y, 150)) place(p.kind, p.name, wrap(p.name, LABEL_STYLE[p.kind]), x, y, 0);

  // 路名沿着路写:找足够直的一段
  const leftover = new Map();   // 每条路最长的一段:名字 -> { length, mid }
  for (const p of MAP_DATA.places.filter(p => p.kind === 'road')) {
    ctx.font = LABEL_STYLE.road.font;
    const half = ctx.measureText(p.name).width / S / 2, at = [0];
    for (let i = 2; i < p.pts.length; i += 2) at.push(at.at(-1) + Math.hypot(p.pts[i] - p.pts[i - 2], p.pts[i + 1] - p.pts[i - 1]));
    const total = at.at(-1);
    const point = s => {
      let i = 1; while (i < at.length - 1 && at[i] < s) i++;
      const t = (s - at[i - 1]) / (at[i] - at[i - 1] || 1), k = i * 2;
      return [p.pts[k - 2] + (p.pts[k] - p.pts[k - 2]) * t, p.pts[k - 1] + (p.pts[k + 1] - p.pts[k - 1]) * t];
    };
    for (const bend of [1.5, 5]) for (let s = half; s <= total - half; s += 8) {
      const [ax, ay] = point(s - half), [bx, by] = point(s + half), x = (ax + bx) / 2, y = (ay + by) / 2;
      if (!apart(p.name, x, y, CONFIG.LABEL_ROAD_SPACING)) continue;
      let straight = Math.hypot(bx - ax, by - ay) > half * 1.8;
      for (let t = -0.75; t < 1 && straight; t += 0.25) {
        const [mx, my] = point(s + t * half), [cx, cy] = closestOnWall([ax, ay, bx, by], mx, my);
        straight = Math.hypot(mx - cx, my - cy) < bend;
      }
      if (!straight) continue;
      let angle = Math.atan2(by - ay, bx - ax);
      if (angle > Math.PI / 2) angle -= Math.PI; else if (angle <= -Math.PI / 2) angle += Math.PI;   // 不倒着写
      place('road', p.name, [p.name], x, y, angle);
    }
    if (total > (leftover.get(p.name)?.length || 0)) leftover.set(p.name, { length: total, mid: point(total / 2) });
  }
  // 整条路都没写上的(太短或太弯),在最长一段的中间横着写一个
  for (const [name, { mid }] of leftover)
    if (labels.every(l => l.name !== name)) place('road', name, [name], ...mid, 0);
}
function drawLabels(left, top, s) {
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = 3;
  for (const l of labels) {
    const x = (l.x - left) * s, y = (l.y - top) * s;
    if (x < -200 || y < -200 || x > viewW + 200 || y > viewH + 200) continue;
    ctx.save();
    ctx.translate(x, y); ctx.rotate(l.angle);
    ctx.font = l.style.font; ctx.strokeStyle = l.style.edge; ctx.fillStyle = l.style.color;
    l.lines.forEach((line, i) => {
      const off = (i - (l.lines.length - 1) / 2) * l.style.size * 1.2;
      ctx.strokeText(line, 0, off); ctx.fillText(line, 0, off);
    });
    ctx.restore();
  }
}

// 郊狼在哪:先看踩着哪条路,再看在哪块地里,最后找最近的
function currentPlace() {
  const { x, y } = coyote;
  let near = null, nearD = CONFIG.LOCATION_RANGE, road = null, roadD = 6, area = null;
  for (const p of MAP_DATA.places) {
    const isRoad = p.kind === 'road';
    if (p.kind === 'area' && (!area || p.size < area.size) && inRings(x, y, p.rings)) area = p;
    for (const r of isRoad ? [p.pts] : p.rings) for (let i = 0, n = r.length; i < (isRoad ? n - 2 : n); i += 2) {
      const [px, py] = closestOnWall([r[i], r[i + 1], r[(i + 2) % n], r[(i + 3) % n]], x, y), d = Math.hypot(x - px, y - py);
      if (d < nearD) { near = p; nearD = d; }
      if (isRoad && d < roadD) { road = p; roadD = d; }
    }
  }
  if (road) return road.name;
  if (area) return area.name;
  return near ? T.near(near.name) : T.campus;
}
let placeTimer = 0;
function updatePlace(dt) {
  placeTimer -= dt;
  if (placeTimer > 0) return;
  placeTimer = 0.25;
  document.getElementById('place').textContent = currentPlace();
  const college = colleges.find(c => inBox(c, coyote.x, coyote.y) && inRings(coyote.x, coyote.y, [c.ring]));
  document.getElementById('college').hidden = !college;
  if (college) {
    document.getElementById('collegeName').textContent = T.colleges[college.id];
    document.getElementById('swatch').style.background = C.colleges[college.id].replace(/[\d.]+\)$/, '0.75)');
  }
}

// ---------- 开始页和说明 ----------
// 图标直接用游戏里的画法,颜色或造型改了这里会跟着变
const ICONS = {   // 名字 -> [每米多少像素, 画法]
  rabbit: [6, () => drawRabbit({ x: 0, y: 0, angle: 0 })],
  rat: [7, () => drawRat({ x: 1, y: 0, angle: 0 })],
  bin: [6, () => drawBin({ x: 0, y: 0, wait: 0 })],
  binEmpty: [6, () => drawBin({ x: 0, y: 0, wait: 1 })],
  dog: [5, () => drawPerson({ x: 3, y: -1, dog: { x: -2, y: 1, angle: -0.38 } })],
  person: [6, () => drawPerson({ x: 0, y: 0, dog: null })],
  chaser: [5, () => drawDot({ x: 0, y: 0 }, CONFIG.CHASER_SIZE, C.chaser)],
  rival: [5, () => drawRival({ x: 0, y: 0, angle: 0 })],
  territory: [1, () => drawTerritory(0, 0, 15, 1.5, 4)],
  coyote: [5, () => drawCoyote({ x: 0, y: 0, angle: 0 })],
  mate: [5, () => drawMate({ x: 0, y: 0, angle: 0 })],
  pup: [6, () => drawPup({ x: 0, y: 0, angle: 0 }, 0)],
  mapYou: [1, () => drawMark(0, 0, 14, C.coyote, '#fff', 2.8)],   // 大地图上的样子
  mapMate: [1, () => drawMark(0, 0, 11, C.mate, C.mateDark, 1.2)],
  den: [2.6, () => drawDen({ x: 0, y: 0 })],
  spot: [2.6, () => drawSpot({ x: 0, y: 0 })],
  arrow: [1, () => drawArrow(0, 0, -0.5)],
};
function drawIcons() {
  const main = ctx, w = 56, h = 40, scale = Math.max(2, dpr);
  for (const icon of document.querySelectorAll('[data-icon]')) {
    const [zoom, paint] = ICONS[icon.dataset.icon];
    icon.width = w * scale; icon.height = h * scale;
    ctx = icon.getContext('2d');
    ctx.setTransform(scale * zoom, 0, 0, scale * zoom, w * scale / 2, h * scale / 2);
    paint();
  }
  ctx = main;
}
function openIntro() {
  for (const p of document.querySelectorAll('#intro .pick')) p.hidden = started;   // 中途看说明时不能换
  document.getElementById('map').hidden = true;
  paused = true;
  keys.clear();
  document.getElementById('start').textContent = started ? T.resume : T.start;
  document.getElementById('intro').hidden = false;
  document.getElementById('help').hidden = true;
  document.getElementById('card').scrollTop = 0;
  document.getElementById('start').focus({ preventScroll: true });
}
function closeIntro() {
  started = true;
  paused = false;
  document.getElementById('intro').hidden = true;
  document.getElementById('help').hidden = false;
  document.activeElement.blur();
}
document.getElementById('start').addEventListener('click', () => started ? closeIntro() : openPicker());
document.getElementById('help').addEventListener('click', openIntro);
drawIcons();
openIntro();

// ---------- 图例:点标题可以收起 ----------
function showLegend(open) {
  document.getElementById('legendList').hidden = !open;
  document.getElementById('legendMark').textContent = open ? '−' : '+';
  document.getElementById('legendToggle').setAttribute('aria-expanded', open);
}
document.getElementById('legendToggle').addEventListener('click', e => {
  showLegend(document.getElementById('legendList').hidden);
  e.currentTarget.blur();
});
showLegend(true);

// ---------- 小地图和大地图 ----------
const minimap = document.getElementById('minimap'), bigmap = document.getElementById('bigmap');

// 把整个校园画成一张底图;窗口大小变了才重画
function fitMap(map, width) {
  width = Math.round(width);
  const scale = width / MAP_DATA.width, height = Math.round(MAP_DATA.height * scale), key = width + 'x' + dpr;
  if (map.key === key) return scale;
  map.key = key;
  map.style.width = width + 'px'; map.style.height = height + 'px';
  map.width = width * dpr; map.height = height * dpr;
  map.base = document.createElement('canvas');
  map.base.width = map.width; map.base.height = map.height;
  const main = ctx;
  ctx = map.base.getContext('2d');
  ctx.scale(scale * dpr, scale * dpr);
  ctx.fillStyle = C.sea; ctx.fill(sea.path);
  ctx.save();
  ctx.clip(boundary);
  ctx.fillStyle = C.ground; ctx.fillRect(0, 0, MAP_DATA.width, MAP_DATA.height);
  drawWorld(() => true);
  ctx.restore();
  ctx = main;
  return scale;
}
function drawMark(x, y, d, fill, line, width) {
  ctx.beginPath(); ctx.arc(x, y, d / 2, 0, Math.PI * 2);
  ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = line; ctx.lineWidth = width; ctx.stroke();
}
// 底图加上会变的标记;size 是标记大小,像素
function drawMap(map, scale, size, extra, choosing = false) {
  const main = ctx, at = o => [o.x * scale, o.y * scale];
  ctx = map.getContext('2d');
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, map.width, map.height);
  ctx.drawImage(map.base, 0, 0);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const dot = (o, ...look) => drawMark(...at(o), ...look);
  if (choosing ? packsOn() : state.packs) for (const p of CONFIG.PACKS) drawTerritory(...at(p), p.radius * scale, 1.5, 4);
  if (extra) extra(at);
  if (choosing) {   // 选出生点:只画带数字的窝点
    ctx.font = `700 14px ${LABEL_FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    CONFIG.DENS.forEach((d, i) => {
      const on = d === startDen, [x, y] = at(d);
      drawMark(x, y, on ? 30 : 24, on ? C.denRing : C.den, on ? C.den : C.denRing, 2.5);
      ctx.fillStyle = on ? C.den : '#fff'; ctx.fillText(i + 1, x, y + 1);
    });
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx = main;
    return;
  }
  for (const d of CONFIG.DENS) if (d !== den) dot(d, size * 1.4, C.denSpot, C.den, 1.5);
  for (const b of bins) if (b.seen) {
    const [x, y] = at(b);
    ctx.fillStyle = '#fff'; ctx.fillRect(x - size / 2 - 1, y - size / 2 - 1, size + 2, size + 2);
    ctx.fillStyle = b.wait > 0 ? C.binEmpty : C.bin; ctx.fillRect(x - size / 2, y - size / 2, size, size);
  }
  dot(den, size * 1.6, C.den, C.denRing, size * 0.3);
  if (mate) dot(mate, size * 1.1, C.mate, C.mateDark, 1);
  dot(coyote, size * 1.5, C.coyote, '#fff', size * 0.3);
  ctx = main;
}
function drawMinimap() {
  const scale = fitMap(minimap, small ? 120 : Math.min(CONFIG.MINIMAP_WIDTH, viewH * 0.27));
  drawMap(minimap, scale, 5, () => {   // 白框是现在看到的范围
    const w = viewW / CONFIG.PIXELS_PER_METER * scale, h = viewH / CONFIG.PIXELS_PER_METER * scale;
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5;
    ctx.strokeRect(coyote.x * scale - w / 2, coyote.y * scale - h / 2, w, h);
  });
}
// 大地图多宽:手机直着拿时地图在上、文字在下
const bigMapWidth = () => {
  const ratio = MAP_DATA.width / MAP_DATA.height;
  if (!small) return Math.min(viewW - 360, (viewH - 120) * ratio);
  return viewW < viewH ? Math.min(viewW - 44, viewH * 0.45 * ratio) : Math.min(viewW - 330, (viewH - 56) * ratio);
};
function drawBigMap() {
  if (document.getElementById('map').hidden) return;
  const scale = fitMap(bigmap, bigMapWidth());
  drawMap(bigmap, scale, 8, at => {
    if (!picking) drawFog(scale);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(255,255,255,.9)';
    // 已占的位置:垃圾桶(没发现的也算,免得地名以后跳来跳去)、窝,和写好的地名
    const taken = [...bins.map(b => [...at(b), 7, 7]), ...CONFIG.DENS.map(d => [...at(d), picking ? 16 : 7, picking ? 16 : 7])];
    const write = (text, x, y0, font, color) => {
      ctx.font = `${font} ${LABEL_FONT}`; ctx.fillStyle = color;
      const half = ctx.measureText(text).width / 2 + 3;
      x = Math.max(half, Math.min(MAP_DATA.width * scale - half, x));   // 不写出地图外
      const free = y => y > 8 && y < MAP_DATA.height * scale - 8 && taken.every(([a, b, w, h]) => Math.abs(a - x) > w + half || Math.abs(b - y) > h + 6);
      const move = [0, -8, 8, -15, 15, -22, 22].find(d => free(y0 + d));
      if (small && move === undefined) return;   // 手机上的地图小,放不下的名字不写
      const y = y0 + (move ?? 0);
      taken.push([x, y, half, 6]);
      ctx.strokeText(text, x, y); ctx.fillText(text, x, y);
    };
    for (const c of colleges) write(T.colleges[c.id], ...at({ x: (c.x0 + c.x1) / 2, y: (c.y0 + c.y1) / 2 }), '700 12px', '#8a2f0c');
    if (picking ? packsOn() : state.packs) for (const p of CONFIG.PACKS) write(T.packNames[p.id], ...at(p), '700 11px', C.territoryEdge);
    for (const name of CONFIG.MAP_PLACES) {
      const p = placeNamed(name);
      const [x, y] = p?.at ? p.at[0] : p ? [(p.pts[0] + p.pts.at(-2)) / 2, (p.pts[1] + p.pts.at(-1)) / 2] : [];   // 码头是一条线,写在中间
      if (p) write(name, ...at({ x, y }), '500 10.5px', '#3b2f27');
    }
  }, picking);
  document.getElementById('mapFound').textContent = T.mapFound(bins.filter(b => b.seen).length, bins.length);
  document.getElementById('mapExplored').textContent = T.mapExplored(explored());
}
function toggleMap() {   // 看大地图时游戏暂停
  const map = document.getElementById('map');
  map.hidden = !map.hidden;
  paused = !map.hidden;
  keys.clear();
}
minimap.addEventListener('click', () => { if (!paused && !state.over) toggleMap(); });
document.getElementById('map').addEventListener('click', () => { if (!picking) toggleMap(); });
document.getElementById('pickSide').addEventListener('click', e => e.stopPropagation());   // 不然点“从这里开始”会又打开大地图
bigmap.addEventListener('click', e => {
  if (!picking) return;
  const box = bigmap.getBoundingClientRect(), scale = box.width / MAP_DATA.width;
  const p = { x: (e.clientX - box.left) / scale, y: (e.clientY - box.top) / scale };
  const d = CONFIG.DENS.reduce((a, b) => distance(a, p) < distance(b, p) ? a : b);
  if (distance(d, p) * scale < 24) pickDen(d);
});

// ---------- 主循环 ----------
restart();
let last = performance.now();
function frame(now) {
  const dt = Math.max(0, Math.min((now - last) / 1000, 0.05));
  last = now;
  update(dt);
  draw();
  updatePlace(dt);
  drawHud();
  drawMinimap();
  drawBigMap();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
