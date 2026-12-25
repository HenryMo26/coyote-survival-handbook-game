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

let waiting = store.get('coyote-waiting', []);   // 还没传上去的成绩
let board = null;                                 // { rows, status },结束画面显示的前 10 名
let lastGame = null;                                  // 刚结束的这一局
const byBest = (a, b) => b.generation - a.generation || b.seconds - a.seconds;
const localTop = level => store.get('coyote-results', []).filter(r => r.difficulty === level).sort(byBest).slice(0, 10);

function recordResult() {
  lastGame = {
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 10),
    name: nameInput.value, generation: state.generation, seconds: Math.round(state.lived),
    difficulty: state.difficulty, packs: state.packs ? 'on' : 'off', start: startDen.id, cause: state.cause,
  };
  store.set('coyote-results', [...store.get('coyote-results', []), lastGame].sort(byBest).slice(0, 200));
  waiting = [...waiting, lastGame].slice(-50);
  store.set('coyote-waiting', waiting);
  board = { rows: localTop(lastGame.difficulty), status: CONFIG.RESULTS_URL ? 'sending' : 'local' };
  sendResults();
}

async function sendResults() {
  if (!CONFIG.RESULTS_URL || !waiting.length) return;
  const sent = waiting, mine = lastGame;
  let answer = null;
  try {
    // 纯文本请求:Google 脚本不支持带 JSON 类型的跨站请求
    const reply = await fetch(CONFIG.RESULTS_URL, {
      method: 'POST', body: JSON.stringify({ difficulty: mine ? mine.difficulty : difficulty, results: sent }), signal: AbortSignal.timeout(20000),
    });
    answer = await reply.json();
  } catch { /* 没连上,成绩留着下次再传 */ }
  const ok = !!answer && answer.ok === true && Array.isArray(answer.top);
  if (ok) {
    waiting = waiting.filter(r => !sent.some(s => s.id === r.id));
    store.set('coyote-waiting', waiting);
  }
  if (!mine || mine !== lastGame) return;   // 这期间又结束了一局,那一局会自己更新画面
  board = ok ? { rows: answer.top, status: 'online' } : { rows: localTop(mine.difficulty), status: 'failed' };
  showBoard();
}

function showBoard() {
  if (!board || !lastGame) return;
  document.getElementById('boardTitle').textContent = T.boardTitle(T.difficulties[lastGame.difficulty], board.status === 'online');
  document.getElementById('boardStatus').textContent = T.boardStatus[board.status];
  const body = document.getElementById('boardRows');
  body.replaceChildren(...board.rows.map((r, i) => {
    const row = document.createElement('tr');
    if (r.id === lastGame.id) row.className = 'mine';
    const seconds = Math.max(0, Math.round(Number(r.seconds) || 0));
    for (const text of [i + 1, r.name, T.boardGeneration(r.generation), `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`]) {
      const cell = document.createElement('td');
      cell.textContent = text;   // 名字是别人写的,只当文字显示
      row.append(cell);
    }
    return row;
  }));
}

sendResults();   // 打开游戏时补传上次没传成的
