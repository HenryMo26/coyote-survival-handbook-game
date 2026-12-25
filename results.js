'use strict';
// 玩家名字和成绩。成绩先存在这台电脑上,再传到 CONFIG.RESULTS_URL(Google 表格,见 tools/results-sheet.gs)。
const nameInput = document.getElementById('playerName');
const store = {
  get(key, fallback) { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } },
  set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* 浏览器不让存就算了 */ } },
};
nameInput.value = store.get('coyote-name', '');
document.getElementById('nameHint').hidden = !CONFIG.RESULTS_URL;   // 没联网时别人看不到名字

// 开始前必须有名字;没有就提示,不开始
function saveName() {
  const name = nameInput.value.trim().replace(/\s+/g, ' ');
  document.getElementById('nameError').hidden = !!name;
  if (!name) { nameInput.focus(); return false; }
  nameInput.value = name;
  store.set('coyote-name', name);
  return true;
}
nameInput.addEventListener('input', () => { document.getElementById('nameError').hidden = true; });
nameInput.addEventListener('keydown', e => {
  if (e.key === 'Enter' && !e.isComposing) document.getElementById('denStart').click();   // 用输入法选字时的回车不算
});

const RULES = 2;   // 难度的叫法:v0.4 起有普通;更早的成绩没有这个标记,那时的 hard 就是现在的 normal
const OLD_VERSION = '≤ v0.5';   // 从 v0.6 起成绩才记版本;更早的用旧地图,没有 Scripps
let waiting = store.get('coyote-waiting', []).map(r => r.rules === RULES ? r : { ...r, difficulty: r.difficulty === 'hard' ? 'normal' : r.difficulty, rules: RULES });   // 还没传上去的成绩
let board = null;                                 // { generation, explored, status },结束画面或排行榜显示的两种前 20 名;explored 为 null 表示表格还不支持
let boardBy = 'generation';                       // 现在看哪一种排名
let boardLevel = null;                            // 看的是哪种难度
let ranking = false;                              // 正在从开始页看排行榜
let lastGame = null;                              // 刚结束的这一局
const byBest = (a, b) => b.generation - a.generation || b.seconds - a.seconds;
const byExplored = (a, b) => (b.explored || 0) - (a.explored || 0) || byBest(a, b);
const localTop = (level, order) => store.get('coyote-results-2', []).filter(r => r.difficulty === level && (order === byBest || r.explored > 0)).sort(order).slice(0, 20);
const localBoard = (level, status) => ({ generation: localTop(level, byBest), explored: localTop(level, byExplored), status });

function recordResult() {
  lastGame = {
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 10),
    name: nameInput.value, generation: state.generation, seconds: Math.round(state.lived),
    difficulty: state.difficulty, packs: state.packs ? 'on' : 'off', start: startDen.id, cause: state.cause, explored: explored(),
    device: touch ? 'phone' : 'computer', version: VERSION, rules: RULES,
  };
  // 每种难度的两种排名各留前 50,免得只会探索的成绩被挤掉
  const all = [...store.get('coyote-results-2', []), lastGame], keep = new Set();
  for (const level of Object.keys(DIFFICULTIES)) for (const order of [byBest, byExplored])
    all.filter(r => r.difficulty === level).sort(order).slice(0, 50).forEach(r => keep.add(r));
  store.set('coyote-results-2', [...keep]);
  waiting = [...waiting, lastGame].slice(-50);
  store.set('coyote-waiting', waiting);
  boardLevel = lastGame.difficulty;
  board = localBoard(boardLevel, CONFIG.RESULTS_URL ? 'sending' : 'local');
  sendResults();
}

// 把没传的成绩传上去,同时拿回这种难度的排名;没连上时返回 null
async function askServer(level) {
  const sent = waiting;
  let answer = null;
  try {
    // 纯文本请求:Google 脚本不支持带 JSON 类型的跨站请求
    const reply = await fetch(CONFIG.RESULTS_URL, {
      method: 'POST', body: JSON.stringify({ difficulty: level, rules: RULES, results: sent }), signal: AbortSignal.timeout(20000),
    });
    answer = await reply.json();
  } catch { /* 没连上,成绩留着下次再传 */ }
  if (!answer || answer.ok !== true || !Array.isArray(answer.top)) return null;
  waiting = waiting.filter(r => !sent.some(s => s.id === r.id));
  store.set('coyote-waiting', waiting);
  return { generation: answer.top, explored: Array.isArray(answer.topExplored) ? answer.topExplored : null, status: 'online' };
}
async function sendResults() {
  if (!CONFIG.RESULTS_URL || !waiting.length) return;
  const mine = lastGame, online = await askServer(mine ? mine.difficulty : difficulty);
  if (!mine || mine !== lastGame) return;   // 这期间又结束了一局,那一局会自己更新画面
  board = online || localBoard(mine.difficulty, 'failed');
  showBoard();
}

// ---------- 开始页的排行榜 ----------
async function openRanking(level) {
  ranking = true;
  boardLevel = level;
  document.getElementById('rankingCard').append(document.getElementById('board'));   // 和结束画面共用一张表
  document.getElementById('ranking').hidden = false;
  document.getElementById('titleText').inert = true;
  board = CONFIG.RESULTS_URL ? { generation: [], explored: [], status: 'loading' } : localBoard(level, 'local');
  const mine = board;
  showBoard();
  if (!CONFIG.RESULTS_URL) return;
  const online = await askServer(level);
  if (board !== mine) return;   // 已经换了难度或关掉了
  board = online || localBoard(level, 'offline');
  showBoard();
}
function closeRanking() {
  ranking = false;
  board = null;
  document.getElementById('ranking').hidden = true;
  document.getElementById('titleText').inert = false;
  document.getElementById('over').append(document.getElementById('board'));
  document.getElementById('titleRanking').focus({ preventScroll: true });
}
document.getElementById('titleRanking').addEventListener('click', () => {
  openRanking(difficulty);
  document.getElementById('rankingClose').focus({ preventScroll: true });
});
document.getElementById('rankingClose').addEventListener('click', closeRanking);
for (const b of document.querySelectorAll('[data-level]')) b.addEventListener('click', () => openRanking(b.dataset.level));
document.getElementById('ranking').addEventListener('click', e => { if (e.target.id === 'ranking') closeRanking(); });
addEventListener('keydown', e => { if (ranking && e.key === 'Escape') closeRanking(); });

function showBoard() {
  if (!board) return;
  const online = ['online', 'loading'].includes(board.status) && !!board[boardBy];
  const rows = board[boardBy] || localTop(boardLevel, byExplored);
  document.getElementById('boardTitle').textContent = T.boardTitle(T.difficulties[boardLevel], online);
  document.getElementById('boardStatus').textContent = T.boardStatus[online && board.status === 'online' && !rows.length ? 'empty' : board.status];
  for (const b of document.querySelectorAll('[data-level]')) {
    b.textContent = T.difficulties[b.dataset.level];
    b.setAttribute('aria-pressed', b.dataset.level === boardLevel);
  }
  for (const b of document.querySelectorAll('[data-board]')) {
    b.textContent = T.boardOrder[b.dataset.board];
    b.setAttribute('aria-pressed', b.dataset.board === boardBy);
  }
  document.getElementById('boardColumns').replaceChildren(...T.boardColumns.filter((_, i) => !small || i !== 4).map(text => {
    const cell = document.createElement('th');
    cell.textContent = text;
    return cell;
  }));
  document.getElementById('boardNote').textContent = rows.some(r => !r.version) ? T.oldVersion(OLD_VERSION) : '';
  const body = document.getElementById('boardRows');
  body.replaceChildren(...rows.map((r, i) => {
    const row = document.createElement('tr');
    if (lastGame && r.id === lastGame.id) row.className = 'mine';
    const start = Object.hasOwn(T.dens, r.start) ? T.dens[r.start][0] : '–';   // 旧成绩可能没有出生点或探索积分
    const share = r.explored > 0 ? T.percent(Number(r.explored)) : '–';
    const device = Object.hasOwn(T.devices, r.device) ? T.devices[r.device] : '–';   // v0.5 和更早的成绩没有记
    const version = r.version || OLD_VERSION;
    const played = small ? [device + '\n' + version] : [device, version];   // 手机上窄,版本写在设备下面
    for (const text of [i + 1, r.name, start, ...played, r.generation, share]) {
      const cell = document.createElement('td');
      cell.textContent = text;   // 名字是别人写的,只当文字显示
      row.append(cell);
    }
    return row;
  }));
}

for (const b of document.querySelectorAll('[data-board]')) b.addEventListener('click', () => {
  boardBy = b.dataset.board;
  showBoard();
  b.blur();
});

sendResults();   // 打开游戏时补传上次没传成的
