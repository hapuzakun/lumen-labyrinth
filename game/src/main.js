// Lumen Labyrinth — game logic and UI wiring.
// Offline single-page game: generated mazes, a map that fills as you explore,
// coins and keys, timed scored runs, missions, top scores and account panels.
// Everything is virtual/demo where it looks like an account feature: no
// network requests, no real money, progress saved only in localStorage.
import { generateMaze, findPath, distances, canMove, gateKey, rng, seedFrom, DIRS } from './maze.js';

const $ = (id) => document.getElementById(id);
const canvas = $('game');
const ctx = canvas.getContext('2d');
const store = {
  get(key, fallback) {
    try { const v = localStorage.getItem('lumen-' + key); return v === null ? fallback : JSON.parse(v); }
    catch { return fallback; }
  },
  set(key, value) { try { localStorage.setItem('lumen-' + key, JSON.stringify(value)); } catch { /* private mode */ } },
};

const I18N = {
  en: { tagline: 'Find the glowing exit. Every step lights the map.', level: 'Level', balance: 'Balance', settings: 'Settings', moves: 'Moves', score: 'Score', explored: 'Explored', newMaze: 'New maze', hint: 'Hint', pause: 'Pause', tutorial: 'Tutorial', difficulty: 'Difficulty', controlsHelp: 'Keyboard: arrows / WASD · Mouse: click a cell to walk · Touch: swipe or pad', howToPlay: 'How to play', dailyMaze: 'Daily maze', sound: 'Sound', news: 'News', promotion: 'Promotion', dailyLoginText: 'Daily login: claim +50 XP once a day.', spinGacha: 'Spin gacha (virtual)', promoCode: 'Promo code', yourBest: 'Your best', missions: 'Mission centre', levelProgress: 'Level progress', chat: 'Chat room', chatNote: 'Demo room — messages stay on this device.', referral: 'Referral', referralText: 'Invite friends: you both earn 100 virtual coins when they finish level 1.', accountSettings: 'Account & settings', language: 'Language', currency: 'Currency', eyeComfort: 'Eye-comfort theme', fog: 'Fog of war (map fills as you go)', walletSecurity: 'Wallet security', security1: 'We never ask for your seed phrase or private key.', security2: 'Check the address bar before signing anything (anti-phishing).', security3: 'Use a passkey and review every transaction simulation.', monthlyPl: 'This month', depositNote: 'Deposit menu is a virtual demo — no real money moves.', deposit: 'Deposit (demo)', support: 'Live support', explore: 'Explore games', community: 'community', aboutText: 'Lumen Labyrinth is an original offline maze game. No network, no downloads — every maze is generated on your device.', youEscaped: 'You escaped!', nextLevel: 'Next level', replay: 'Replay', step1: 'You are the glowing orb. Reach the green exit portal.', step2: 'The map fills in as you explore — visited corridors stay lit.', step3: 'Grab coins for score and keys to open golden gates.', step4: 'Finish fast with few moves for a bigger score. Hints cost points.', step5: 'Each level is a bigger labyrinth. Daily maze uses today\u2019s seed.' },
  id: { tagline: 'Temukan pintu keluar yang bercahaya. Setiap langkah menerangi peta.', level: 'Level', balance: 'Saldo', settings: 'Pengaturan', moves: 'Langkah', score: 'Skor', explored: 'Terjelajah', newMaze: 'Labirin baru', hint: 'Petunjuk', pause: 'Jeda', tutorial: 'Tutorial', difficulty: 'Kesulitan', controlsHelp: 'Keyboard: panah / WASD · Mouse: klik sel untuk berjalan · Sentuh: geser atau pad', howToPlay: 'Cara bermain', dailyMaze: 'Labirin harian', sound: 'Suara', news: 'Berita', promotion: 'Promosi', dailyLoginText: 'Login harian: klaim +50 XP sekali sehari.', spinGacha: 'Putar gacha (virtual)', promoCode: 'Kode promo', yourBest: 'Terbaikmu', missions: 'Pusat misi', levelProgress: 'Progres level', chat: 'Ruang chat', chatNote: 'Ruang demo — pesan tetap di perangkat ini.', referral: 'Referral', referralText: 'Ajak teman: kalian berdua dapat 100 koin virtual saat mereka menyelesaikan level 1.', accountSettings: 'Akun & pengaturan', language: 'Bahasa', currency: 'Mata uang', eyeComfort: 'Tema nyaman di mata', fog: 'Kabut perang (peta terisi sambil berjalan)', walletSecurity: 'Keamanan wallet', security1: 'Kami tidak pernah meminta seed phrase atau private key.', security2: 'Periksa address bar sebelum menandatangani apa pun (anti-phishing).', security3: 'Pakai passkey dan periksa simulasi setiap transaksi.', monthlyPl: 'Bulan ini', depositNote: 'Menu deposit hanya demo virtual — tidak ada uang asli bergerak.', deposit: 'Deposit (demo)', support: 'Live support', explore: 'Jelajahi game', community: 'komunitas', aboutText: 'Lumen Labyrinth adalah game labirin offline orisinal. Tanpa jaringan, tanpa unduhan — setiap labirin dibuat di perangkatmu.', youEscaped: 'Kamu berhasil keluar!', nextLevel: 'Level berikutnya', replay: 'Main lagi', step1: 'Kamu adalah bola bercahaya. Capai portal keluar hijau.', step2: 'Peta terisi sambil kamu menjelajah — koridor yang dilewati tetap terang.', step3: 'Ambil koin untuk skor dan kunci untuk membuka gerbang emas.', step4: 'Selesai cepat dengan langkah sedikit untuk skor lebih besar. Petunjuk mengurangi poin.', step5: 'Setiap level labirinnya lebih besar. Labirin harian memakai seed hari ini.' },
  zh: { tagline: '找到发光的出口，每一步都会点亮地图。', level: '等级', balance: '余额', settings: '设置', moves: '步数', score: '分数', explored: '已探索', newMaze: '新迷宫', hint: '提示', pause: '暂停', tutorial: '教程', difficulty: '难度', controlsHelp: '键盘：方向键 / WASD · 鼠标：点击格子行走 · 触摸：滑动或方向键', howToPlay: '玩法', dailyMaze: '每日迷宫', sound: '声音', news: '新闻', promotion: '促销', dailyLoginText: '每日登录：每天领取 +50 XP。', spinGacha: '抽奖（虚拟）', promoCode: '优惠码', yourBest: '你的最佳', missions: '任务中心', levelProgress: '等级进度', chat: '聊天室', chatNote: '演示聊天室——消息只保存在本设备。', referral: '推荐', referralText: '邀请朋友：他们完成第 1 关时，你们各得 100 虚拟金币。', accountSettings: '账户与设置', language: '语言', currency: '货币', eyeComfort: '护眼主题', fog: '战争迷雾（地图随探索点亮）', walletSecurity: '钱包安全', security1: '我们绝不会索要你的助记词或私钥。', security2: '签名前检查地址栏（防钓鱼）。', security3: '使用通行密钥并检查每笔交易模拟。', monthlyPl: '本月', depositNote: '充值菜单是虚拟演示——不涉及真实资金。', deposit: '充值（演示）', support: '在线客服', explore: '探索游戏', community: '社区', aboutText: 'Lumen Labyrinth 是一款原创离线迷宫游戏。无网络、无下载——每个迷宫都在你的设备上生成。', youEscaped: '你成功逃出！', nextLevel: '下一关', replay: '重玩', step1: '你是发光的小球，到达绿色出口传送门。', step2: '地图随探索点亮——走过的走廊保持明亮。', step3: '收集金币得分，拿钥匙打开金色大门。', step4: '越快、步数越少，分数越高。提示会扣分。', step5: '每一关迷宫更大。每日迷宫使用今天的种子。' },
};

const DIFFICULTY = { easy: { base: 9, coins: 5, gates: 0 }, normal: { base: 13, coins: 8, gates: 1 }, hard: { base: 17, coins: 12, gates: 2 } };
const GLOBAL_TOP = [
  { name: 'nova_runner', score: 9840 }, { name: 'quietfox', score: 8610 },
  { name: 'labyrinth.leo', score: 7925 }, { name: 'sinta.exe', score: 7040 },
  { name: 'pixel_petra', score: 6315 }, { name: 'dimas_dev', score: 5480 },
];
const MISSIONS = [
  { id: 'finish1', label: 'Finish any maze', reward: 30 },
  { id: 'coins10', label: 'Collect 10 coins in total', reward: 40 },
  { id: 'nohint', label: 'Finish without a hint', reward: 50 },
  { id: 'level3', label: 'Reach level 3', reward: 60 },
  { id: 'daily', label: 'Play the daily maze', reward: 40 },
  { id: 'explore80', label: 'Explore 80% of a maze', reward: 45 },
];
const EXPLORE_GAMES = ['Lumen Labyrinth', 'Starlight Sudoku', 'Neon Kart', 'Paper Kingdom', 'Deep Sea Diver', 'Word Garden'];

const state = {
  level: store.get('level', 1),
  xp: store.get('xp', 0),
  balance: store.get('balance', 0),
  best: store.get('best', 0),
  totalCoins: store.get('totalCoins', 0),
  missionsDone: store.get('missionsDone', []),
  sound: store.get('sound', true),
  lang: store.get('lang', 'en'),
  currency: store.get('currency', 'coins'),
  comfort: store.get('comfort', false),
  fog: store.get('fog', true),
  // per-run
  maze: null, player: { x: 0, y: 0 }, drawPos: { x: 0, y: 0 }, exit: { x: 0, y: 0 },
  coins: new Map(), keysOnBoard: new Set(), gates: new Map(), visited: new Set(),
  moves: 0, runCoins: 0, runKeys: 0, hintsLeft: 3, hintsUsed: 0,
  startedAt: 0, elapsedBeforePause: 0, paused: false, finished: false,
  hintPath: [], hintUntil: 0, walkQueue: [], particles: [], seed: 0, daily: false,
};

function accountLevel() { return 1 + Math.floor(state.xp / 200); }
function levelProgress() { return Math.round(((state.xp % 200) / 200) * 100); }
function fmtTime(ms) {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
function elapsed() {
  if (!state.startedAt) return state.elapsedBeforePause;
  return state.elapsedBeforePause + (state.paused || state.finished ? 0 : Date.now() - state.startedAt);
}
function currentScore() {
  const base = state.level * 1000 + state.runCoins * 120 + state.visited.size * 4;
  const penalty = state.moves * 3 + Math.floor(elapsed() / 1000) * 5 + state.hintsUsed * 150;
  return Math.max(0, base - penalty);
}
function setStatus(text) { $('status').textContent = text; }

// ---- sound: tiny WebAudio blips, no audio files ----
let audioCtx = null;
function blip(freq, dur = 0.09, type = 'sine', gain = 0.05) {
  if (!state.sound) return;
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const osc = audioCtx.createOscillator(), g = audioCtx.createGain();
    osc.type = type; osc.frequency.value = freq;
    g.gain.setValueAtTime(gain, audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + dur);
    osc.connect(g).connect(audioCtx.destination);
    osc.start(); osc.stop(audioCtx.currentTime + dur);
  } catch { /* audio unavailable */ }
}

// ---- run setup ----
function startRun({ seed, daily = false } = {}) {
  const diff = DIFFICULTY[$('difficulty').value] || DIFFICULTY.normal;
  const size = Math.min(31, diff.base + (state.level - 1) * 2);
  state.seed = seed ?? Math.floor(Math.random() * 2 ** 31);
  state.daily = daily;
  state.maze = generateMaze(size, size, state.seed);
  state.player = { x: 0, y: 0 };
  state.drawPos = { x: 0, y: 0 };
  state.exit = { x: size - 1, y: size - 1 };
  state.visited = new Set(['0,0']);
  state.moves = 0; state.runCoins = 0; state.runKeys = 0;
  state.hintsLeft = 3; state.hintsUsed = 0;
  state.elapsedBeforePause = 0; state.startedAt = Date.now();
  state.paused = false; state.finished = false;
  state.hintPath = []; state.walkQueue = []; state.particles = [];
  $('pauseBtn').innerHTML = '⏸ <span>Pause</span>';
  $('winOverlay').hidden = true;

  // Place coins and keys away from the start, biased to far cells.
  const rand = rng(state.seed ^ 0x9e3779b9);
  const dist = distances(state.maze, state.player);
  const far = [...dist.entries()]
    .filter(([k, d]) => d >= size && k !== `${state.exit.x},${state.exit.y}`)
    .map(([k]) => k)
    .sort(() => rand() - 0.5);
  state.coins = new Map(far.slice(0, diff.coins).map((k) => [k, true]));
  state.keysOnBoard = new Set(far.slice(diff.coins, diff.coins + diff.gates));

  // Golden gates sit on the solution path so a key is worth fetching.
  state.gates = new Map();
  const solution = findPath(state.maze, state.player, state.exit) || [];
  for (let i = 0; i < diff.gates && solution.length > 8; i++) {
    const idx = Math.floor(solution.length * (0.45 + i * 0.25));
    const a = idx === 0 ? state.player : solution[idx - 1];
    const b = solution[idx];
    if (a && b) state.gates.set(gateKey(a.x, a.y, b.x, b.y), { open: false });
  }
  if (daily) completeMission('daily');
  setStatus(daily ? '📅 Daily maze — same seed for everyone today.' : `Level ${state.level}: reach the green exit!`);
  refreshPanels();
  draw();
}

function completeMission(id) {
  if (state.missionsDone.includes(id)) return;
  const mission = MISSIONS.find((m) => m.id === id);
  if (!mission) return;
  state.missionsDone.push(id);
  state.xp += mission.reward;
  store.set('missionsDone', state.missionsDone);
  store.set('xp', state.xp);
  setStatus(`🎯 Mission complete: ${mission.label} (+${mission.reward} XP)`);
  blip(880, 0.15, 'triangle', 0.06);
}

function addXp(amount, why) {
  state.xp += amount;
  store.set('xp', state.xp);
  if (why) setStatus(`${why} (+${amount} XP)`);
  refreshPanels();
}

// ---- movement ----
function tryMove(dir) {
  if (state.paused || state.finished || !state.maze) return false;
  const { x, y } = state.player;
  const d = DIRS[dir];
  const nx = x + d.dx, ny = y + d.dy;
  const gate = state.gates.get(gateKey(x, y, nx, ny));
  if (gate && !gate.open) {
    if (state.runKeys > 0 && canMove(state.maze, x, y, dir, state.gates, state.runKeys)) {
      gate.open = true; state.runKeys--;
      setStatus('🔑 Golden gate opened!');
      blip(660, 0.18, 'triangle', 0.07);
    } else if (!state.maze.at(x, y).walls[d.wall]) {
      setStatus('🔒 Golden gate — find a key first.');
      blip(180, 0.1, 'square', 0.03);
      return false;
    }
  }
  if (!canMove(state.maze, x, y, dir, state.gates, state.runKeys)) {
    blip(140, 0.06, 'square', 0.025);
    return false;
  }
  state.player = { x: nx, y: ny };
  state.moves++;
  state.visited.add(`${nx},${ny}`);
  // Light the neighbouring cells too: the map fills as you go.
  for (const dd of Object.values(DIRS)) {
    if (state.maze.at(nx + dd.dx, ny + dd.dy)) state.visited.add(`${nx + dd.dx},${ny + dd.dy}`);
  }
  const cellKey = `${nx},${ny}`;
  if (state.coins.has(cellKey)) {
    state.coins.delete(cellKey);
    state.runCoins++; state.totalCoins++; state.balance++;
    store.set('totalCoins', state.totalCoins); store.set('balance', state.balance);
    burst(nx, ny, '#ffd23f');
    blip(1180, 0.09, 'sine', 0.05);
    if (state.totalCoins >= 10) completeMission('coins10');
  }
  if (state.keysOnBoard.has(cellKey)) {
    state.keysOnBoard.delete(cellKey);
    state.runKeys++;
    setStatus('🔑 You picked up a key!');
    burst(nx, ny, '#ffb340');
    blip(920, 0.14, 'triangle', 0.06);
  }
  const exploredPct = Math.round((state.visited.size / (state.maze.cols * state.maze.rows)) * 100);
  if (exploredPct >= 80) completeMission('explore80');
  if (nx === state.exit.x && ny === state.exit.y) finishRun();
  refreshHud();
  return true;
}

function burst(cx, cy, color) {
  for (let i = 0; i < 14; i++) {
    state.particles.push({
      x: cx + 0.5, y: cy + 0.5,
      vx: (Math.random() - 0.5) * 0.09, vy: (Math.random() - 0.5) * 0.09,
      life: 1, color,
    });
  }
}

function finishRun() {
  state.finished = true;
  state.elapsedBeforePause = elapsed();
  const score = currentScore();
  const xpGain = 40 + state.level * 10 + state.runCoins * 5;
  if (score > state.best) { state.best = score; store.set('best', score); }
  state.balance += state.runCoins;
  store.set('balance', state.balance);
  completeMission('finish1');
  if (state.hintsUsed === 0) completeMission('nohint');
  if (state.level >= 3) completeMission('level3');
  addXp(xpGain);
  $('winStats').innerHTML =
    `Level ${state.level} · ⏱ ${fmtTime(state.elapsedBeforePause)} · 👣 ${state.moves} moves<br>` +
    `🪙 ${state.runCoins} coins · ⭐ <b>${score}</b> score · +${xpGain} XP`;
  $('winOverlay').hidden = false;
  burst(state.exit.x, state.exit.y, '#7ee2a0');
  [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => blip(f, 0.16, 'triangle', 0.06), i * 110));
  refreshPanels();
}

// ---- rendering ----
function draw() {
  const { maze } = state;
  if (!maze) return;
  const W = canvas.width, H = canvas.height;
  const cell = Math.min(W / maze.cols, H / maze.rows);
  const ox = (W - cell * maze.cols) / 2, oy = (H - cell * maze.rows) / 2;
  ctx.fillStyle = '#0d1430';
  ctx.fillRect(0, 0, W, H);

  const visible = (x, y) => !state.fog || state.visited.has(`${x},${y}`) ||
    Math.abs(x - state.player.x) + Math.abs(y - state.player.y) <= 2;

  // Floor: visited corridors stay lit, unexplored cells are dim under fog.
  for (const c of maze.cells) {
    if (!visible(c.x, c.y)) continue;
    const visited = state.visited.has(`${c.x},${c.y}`);
    ctx.fillStyle = visited ? '#1d2a57' : '#131c3d';
    ctx.fillRect(ox + c.x * cell + 1, oy + c.y * cell + 1, cell - 2, cell - 2);
  }

  // Hint trail.
  if (Date.now() < state.hintUntil && state.hintPath.length) {
    ctx.fillStyle = 'rgba(255,210,63,.55)';
    for (const step of state.hintPath.slice(0, 12)) {
      ctx.beginPath();
      ctx.arc(ox + (step.x + 0.5) * cell, oy + (step.y + 0.5) * cell, cell * 0.13, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Exit portal.
  const ex = ox + (state.exit.x + 0.5) * cell, ey = oy + (state.exit.y + 0.5) * cell;
  const pulse = 0.34 + Math.sin(Date.now() / 280) * 0.05;
  ctx.fillStyle = '#123d27';
  ctx.fillRect(ox + state.exit.x * cell + 2, oy + state.exit.y * cell + 2, cell - 4, cell - 4);
  ctx.strokeStyle = '#7ee2a0'; ctx.lineWidth = Math.max(2, cell * 0.08);
  ctx.beginPath(); ctx.arc(ex, ey, cell * pulse, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#7ee2a0';
  ctx.font = `700 ${Math.max(9, cell * 0.3)}px system-ui`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('EXIT', ex, ey);

  // Coins and keys.
  ctx.font = `${Math.max(12, cell * 0.55)}px system-ui`;
  for (const k of state.coins.keys()) {
    const [x, y] = k.split(',').map(Number);
    if (visible(x, y)) ctx.fillText('🪙', ox + (x + 0.5) * cell, oy + (y + 0.52) * cell);
  }
  for (const k of state.keysOnBoard) {
    const [x, y] = k.split(',').map(Number);
    if (visible(x, y)) ctx.fillText('🔑', ox + (x + 0.5) * cell, oy + (y + 0.52) * cell);
  }

  // Walls.
  ctx.strokeStyle = state.comfort ? '#8fa0cc' : '#aebdf5';
  ctx.lineWidth = Math.max(2, cell * 0.09);
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (const c of maze.cells) {
    if (!visible(c.x, c.y)) continue;
    const x0 = ox + c.x * cell, y0 = oy + c.y * cell, x1 = x0 + cell, y1 = y0 + cell;
    if (c.walls.N) { ctx.moveTo(x0, y0); ctx.lineTo(x1, y0); }
    if (c.walls.W) { ctx.moveTo(x0, y0); ctx.lineTo(x0, y1); }
    if (c.x === maze.cols - 1 && c.walls.E) { ctx.moveTo(x1, y0); ctx.lineTo(x1, y1); }
    if (c.y === maze.rows - 1 && c.walls.S) { ctx.moveTo(x0, y1); ctx.lineTo(x1, y1); }
  }
  ctx.stroke();

  // Golden gates.
  for (const [k, gate] of state.gates) {
    if (gate.open) continue;
    const [a, b] = k.split('-').map((p) => p.split(',').map(Number));
    if (!visible(a[0], a[1]) && !visible(b[0], b[1])) continue;
    ctx.strokeStyle = '#ffb340'; ctx.lineWidth = Math.max(3, cell * 0.16);
    ctx.beginPath();
    if (a[0] !== b[0]) { const gx = ox + Math.max(a[0], b[0]) * cell; ctx.moveTo(gx, oy + a[1] * cell); ctx.lineTo(gx, oy + (a[1] + 1) * cell); }
    else { const gy = oy + Math.max(a[1], b[1]) * cell; ctx.moveTo(ox + a[0] * cell, gy); ctx.lineTo(ox + (a[0] + 1) * cell, gy); }
    ctx.stroke();
  }

  // Player orb with a soft glow, smoothly chasing the logical position.
  state.drawPos.x += (state.player.x - state.drawPos.x) * 0.35;
  state.drawPos.y += (state.player.y - state.drawPos.y) * 0.35;
  const px = ox + (state.drawPos.x + 0.5) * cell, py = oy + (state.drawPos.y + 0.5) * cell;
  const glow = ctx.createRadialGradient(px, py, 0, px, py, cell * 1.5);
  glow.addColorStop(0, 'rgba(255,210,63,.45)');
  glow.addColorStop(1, 'rgba(255,210,63,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(px - cell * 1.5, py - cell * 1.5, cell * 3, cell * 3);
  ctx.fillStyle = '#ffd23f';
  ctx.beginPath(); ctx.arc(px, py, cell * 0.3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#111';
  ctx.beginPath(); ctx.arc(px - cell * 0.1, py - cell * 0.05, cell * 0.045, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(px + cell * 0.1, py - cell * 0.05, cell * 0.045, 0, Math.PI * 2); ctx.fill();

  // Particles.
  state.particles = state.particles.filter((p) => p.life > 0);
  for (const p of state.particles) {
    p.x += p.vx; p.y += p.vy; p.vy += 0.002; p.life -= 0.03;
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(ox + p.x * cell, oy + p.y * cell, cell * 0.07, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;

  if (state.paused) {
    ctx.fillStyle = 'rgba(5,8,20,.55)';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#e8ecf8';
    ctx.font = '700 40px system-ui';
    ctx.fillText('⏸ Paused', W / 2, H / 2);
  }
}

let lastWalkStep = 0;
function loop(now) {
  // Click-to-walk: step along the queued path at a steady pace.
  if (state.walkQueue.length && now - lastWalkStep > 110 && !state.paused && !state.finished) {
    lastWalkStep = now;
    const next = state.walkQueue.shift();
    const dx = next.x - state.player.x, dy = next.y - state.player.y;
    const dir = Object.keys(DIRS).find((k) => DIRS[k].dx === dx && DIRS[k].dy === dy);
    if (!dir || !tryMove(dir)) state.walkQueue = [];
  }
  draw();
  $('hudTime').textContent = fmtTime(elapsed());
  requestAnimationFrame(loop);
}

// ---- panels ----
function refreshHud() {
  $('hudLevel').textContent = state.level;
  $('hudMoves').textContent = state.moves;
  $('hudScore').textContent = currentScore();
  $('hudCoins').textContent = state.runCoins;
  $('hudKeys').textContent = state.runKeys;
  $('hintsLeft').textContent = state.hintsLeft;
  if (state.maze) {
    $('hudExplored').textContent =
      Math.round((state.visited.size / (state.maze.cols * state.maze.rows)) * 100) + '%';
  }
}

function refreshPanels() {
  refreshHud();
  $('accountLevel').textContent = accountLevel();
  $('accountXp').textContent = state.xp;
  const rates = { coins: 1, IDR: 16000, PHP: 56, USD: 1 };
  const symbols = { coins: 'coins', IDR: 'Rp', PHP: '₱', USD: '$' };
  $('balanceValue').textContent = (state.balance * (rates[state.currency] || 1)).toLocaleString('en-US');
  $('currencyLabel').textContent = symbols[state.currency] || 'coins';
  $('myBest').textContent = state.best;
  $('levelProgressPct').textContent = levelProgress() + '%';
  $('levelMeter').style.width = levelProgress() + '%';
  const members = 87 + Math.min(13, state.missionsDone.length * 2);
  $('gachaMembers').textContent = members;
  $('gachaMeter').style.width = Math.min(100, members) + '%';
  const pl = state.best > 0 ? Math.min(99, Math.round(state.best / 90)) : 0;
  $('monthlyPl').textContent = `+${pl}%`;

  const rows = [...GLOBAL_TOP, { name: 'menunggu (you)', score: state.best, you: true }]
    .sort((a, b) => b.score - a.score);
  $('leaderboard').innerHTML = rows.map((r, i) =>
    `<div class="${r.you ? 'you' : ''}"><span><span class="rank">#${i + 1}</span>${r.name}</span><b>${r.score.toLocaleString('en-US')}</b></div>`,
  ).join('');

  $('missionList').innerHTML = MISSIONS.map((m) => {
    const done = state.missionsDone.includes(m.id);
    return `<li><span class="${done ? 'done' : ''}">${done ? '✅' : '⬜'} ${m.label}</span><b>+${m.reward} XP</b></li>`;
  }).join('');
}

function applyLanguage(lang) {
  state.lang = I18N[lang] ? lang : 'en';
  store.set('lang', state.lang);
  document.documentElement.lang = state.lang;
  for (const el of document.querySelectorAll('[data-i18n]')) {
    const text = I18N[state.lang][el.dataset.i18n];
    if (text) el.textContent = text;
  }
  $('languageSelect').value = state.lang;
}

function renderExplore(filter = '') {
  const list = EXPLORE_GAMES.filter((g) => g.toLowerCase().includes(filter.toLowerCase()));
  $('exploreList').innerHTML = list.length
    ? list.map((g) => `<li>🎮 ${g}${g === 'Lumen Labyrinth' ? ' — playing now' : ''}</li>`).join('')
    : '<li>No games found.</li>';
}

function chatSay(name, text) {
  const log = $('chatLog');
  const row = document.createElement('div');
  const who = document.createElement('b');
  who.textContent = name + ': ';
  row.append(who, document.createTextNode(text));
  log.append(row);
  log.scrollTop = log.scrollHeight;
}

// ---- input ----
const KEY_DIRS = {
  ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
  w: 'up', s: 'down', a: 'left', d: 'right', W: 'up', S: 'down', A: 'left', D: 'right',
};
document.addEventListener('keydown', (event) => {
  if (/INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName || '')) return;
  const dir = KEY_DIRS[event.key];
  if (dir) { event.preventDefault(); state.walkQueue = []; tryMove(dir); }
  if (event.key === ' ') { event.preventDefault(); togglePause(); }
});
for (const btn of document.querySelectorAll('.pad button')) {
  btn.addEventListener('click', () => { state.walkQueue = []; tryMove(btn.dataset.dir); });
}
let touchStart = null;
canvas.addEventListener('pointerdown', (event) => { touchStart = { x: event.clientX, y: event.clientY }; });
canvas.addEventListener('pointerup', (event) => {
  if (!touchStart || !state.maze) return;
  const dx = event.clientX - touchStart.x, dy = event.clientY - touchStart.y;
  touchStart = null;
  if (Math.hypot(dx, dy) > 24) { // swipe
    state.walkQueue = [];
    tryMove(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
    return;
  }
  // Click / tap: walk to that cell along the shortest open route.
  const rect = canvas.getBoundingClientRect();
  const cellPx = rect.width / state.maze.cols;
  const gx = Math.floor((event.clientX - rect.left) / cellPx);
  const gy = Math.floor((event.clientY - rect.top) / cellPx);
  if (!state.maze.at(gx, gy)) return;
  const path = findPath(state.maze, state.player, { x: gx, y: gy }, state.gates, state.runKeys);
  if (path && path.length) { state.walkQueue = path; setStatus('🚶 Walking there…'); }
  else setStatus('🚫 No open route to that cell (a gate may need a key).');
});

function togglePause() {
  if (state.finished) return;
  if (state.paused) {
    state.paused = false;
    state.startedAt = Date.now();
    $('pauseBtn').innerHTML = '⏸ <span>Pause</span>';
  } else {
    state.elapsedBeforePause = elapsed();
    state.paused = true;
    $('pauseBtn').innerHTML = '▶ <span>Resume</span>';
  }
  draw();
}

// ---- controls & panels wiring ----
$('newBtn').addEventListener('click', () => startRun());
$('dailyBtn').addEventListener('click', () => {
  const today = new Date().toISOString().slice(0, 10);
  startRun({ seed: seedFrom('lumen-daily-' + today), daily: true });
});
$('difficulty').addEventListener('change', () => startRun());
$('pauseBtn').addEventListener('click', togglePause);
$('tutorialBtn').addEventListener('click', () => {
  $('tutorialCard').scrollIntoView({ behavior: 'smooth', block: 'center' });
  setStatus('🎓 Tutorial is below the board.');
});
$('hintBtn').addEventListener('click', () => {
  if (state.finished || state.paused) return;
  if (state.hintsLeft <= 0) { setStatus('💡 No hints left this run.'); return; }
  const path = findPath(state.maze, state.player, state.exit, state.gates, state.runKeys);
  if (!path) { setStatus('💡 The exit is behind a locked gate — find a key.'); return; }
  state.hintsLeft--; state.hintsUsed++;
  state.hintPath = path;
  state.hintUntil = Date.now() + 4000;
  setStatus(`💡 Hint: ${path.length} steps to the exit (−150 score).`);
  blip(740, 0.12, 'sine', 0.05);
  refreshHud();
});
$('nextLevelBtn').addEventListener('click', () => {
  state.level++;
  store.set('level', state.level);
  if (state.level >= 3) completeMission('level3');
  startRun();
});
$('replayBtn').addEventListener('click', () => startRun({ seed: state.seed, daily: state.daily }));
$('soundBtn').addEventListener('click', () => {
  state.sound = !state.sound;
  store.set('sound', state.sound);
  $('soundState').textContent = state.sound ? 'on' : 'off';
  if (state.sound) blip(880, 0.1);
});
$('settingsBtn').addEventListener('click', () => {
  $('settingsCard').scrollIntoView({ behavior: 'smooth', block: 'center' });
});
$('languageSelect').addEventListener('change', (e) => applyLanguage(e.target.value));
$('currencySelect').addEventListener('change', (e) => {
  state.currency = e.target.value;
  store.set('currency', state.currency);
  refreshPanels();
});
$('eyeComfort').addEventListener('change', (e) => {
  state.comfort = e.target.checked;
  store.set('comfort', state.comfort);
  document.body.classList.toggle('comfort', state.comfort);
  draw();
});
$('fogToggle').addEventListener('change', (e) => {
  state.fog = e.target.checked;
  store.set('fog', state.fog);
  draw();
});
$('dailyClaimBtn').addEventListener('click', () => {
  const today = new Date().toISOString().slice(0, 10);
  if (store.get('dailyClaim', '') === today) {
    $('promoResult').textContent = '✅ Already claimed today — come back tomorrow.';
    return;
  }
  store.set('dailyClaim', today);
  addXp(50, '🎁 Daily login claimed');
  $('promoResult').textContent = '🎁 +50 XP claimed. See you tomorrow!';
});
$('gachaBtn').addEventListener('click', () => {
  const prizes = ['+30 XP', '+25 virtual coins', '+1 hint token', '+10 XP', 'a virtual token'];
  const prize = prizes[Math.floor(Math.random() * prizes.length)];
  if (prize.includes('XP')) addXp(parseInt(prize, 10));
  if (prize.includes('coins')) { state.balance += 25; store.set('balance', state.balance); }
  if (prize.includes('hint')) state.hintsLeft++;
  $('promoResult').textContent = `🎰 Gacha result: ${prize} (virtual, weekly draw at 100 members).`;
  blip(990, 0.14, 'triangle', 0.06);
  refreshPanels();
});
$('promoBtn').addEventListener('click', () => {
  const code = $('promoInput').value.trim().toUpperCase();
  if (code === 'LUMEN10') {
    state.balance += 10; store.set('balance', state.balance);
    $('promoResult').textContent = '🎟 Promo applied: +10 virtual coins.';
  } else {
    $('promoResult').textContent = '🎟 Code not recognised. Try LUMEN10.';
  }
  refreshPanels();
});
$('copyReferralBtn').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText($('referralCode').value);
    $('referralResult').textContent = '✅ Referral code copied.';
  } catch {
    $('referralCode').select();
    $('referralResult').textContent = 'Copy the selected code manually.';
  }
});
function sendChat() {
  const text = $('chatInput').value.trim();
  if (!text) return;
  $('chatInput').value = '';
  chatSay('menunggu', text);
  const replies = ['Nice run! 🔥', 'Try the daily maze, seed is spicy today.', 'Golden gates need keys, remember!', 'GG! What level are you on?'];
  setTimeout(() => chatSay('sinta.exe', replies[Math.floor(Math.random() * replies.length)]), 700);
}
$('chatBtn').addEventListener('click', sendChat);
$('chatInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') sendChat(); });
$('exploreInput').addEventListener('input', (e) => renderExplore(e.target.value));
$('depositBtn').addEventListener('click', () => {
  $('supportResult').textContent = '⬇ Demo deposit: QR / bank / crypto options are shown in the full app. No real money moves here.';
});
$('supportBtn').addEventListener('click', () => {
  $('supportResult').textContent = '🛟 Live support (demo): tell us the level and seed, and we will help you troubleshoot.';
});

// ---- boot ----
document.body.classList.toggle('comfort', state.comfort);
$('eyeComfort').checked = state.comfort;
$('fogToggle').checked = state.fog;
$('currencySelect').value = state.currency;
$('soundState').textContent = state.sound ? 'on' : 'off';
applyLanguage(state.lang);
renderExplore();
chatSay('nova_runner', 'Anyone beat level 5 yet?');
chatSay('sinta.exe', 'The map lighting up as you go is so satisfying ✨');
chatSay('dimas_dev', 'Daily maze today is a good one.');
startRun();
requestAnimationFrame(loop);

// Screenshot hooks: ?shot=play|end renders a deterministic mid/end state.
const shot = new URLSearchParams(location.search).get('shot');
if (shot === 'play' || shot === 'end') {
  state.fog = false;
  state.runKeys = 9; // so the scripted walk can pass golden gates
  const path = findPath(state.maze, state.player, state.exit, state.gates, 99) || [];
  const steps = shot === 'end' ? path.length : Math.floor(path.length * 0.55);
  for (let i = 0; i < steps; i++) {
    const next = path[i];
    const dir = Object.keys(DIRS).find(
      (k) => DIRS[k].dx === next.x - state.player.x && DIRS[k].dy === next.y - state.player.y);
    if (dir) tryMove(dir);
  }
  state.drawPos = { ...state.player };
  if (shot === 'play') $('winOverlay').hidden = true;
  refreshPanels();
  draw();
}
