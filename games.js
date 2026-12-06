// Each game is a function (root, ctx) => cleanup.
// root = the element to draw into, ctx.name() = the player's name.
// The cleanup function stops timers / key listeners when the popup closes.

const store = {
  get(key) { try { return localStorage.getItem('tinyworld-' + key); } catch { return null; } },
  set(key, val) { try { localStorage.setItem('tinyworld-' + key, val); } catch {} },
  remove(key) { try { localStorage.removeItem('tinyworld-' + key); } catch {} },
};

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}
const rand = (n) => Math.floor(Math.random() * n);
const shuffle = (arr) => {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = rand(i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
};

/* ---------------- Memory Match ---------------- */
function memory(root) {
  const EMOJIS = ['🍓', '🐸', '🌈', '🍄', '🌻', '🐝', '🍩', '⭐'];
  const status = el('p', 'game-status');
  const grid = el('div', 'mem-grid');
  const row = el('div', 'row');
  const again = el('button', 'btn', 'shuffle');
  row.append(again);
  root.append(status, grid, row);

  let first, lock, moves, matched, timer;

  function update() {
    const best = store.get('memory-best');
    status.textContent = `moves: ${moves}` + (best ? ` · best: ${best}` : '');
  }

  function flip(card) {
    if (lock || card === first || card.classList.contains('flipped')) return;
    card.classList.add('flipped');
    card.textContent = card.dataset.emoji;
    if (!first) { first = card; return; }

    moves++;
    if (first.dataset.emoji === card.dataset.emoji) {
      first.classList.add('matched');
      card.classList.add('matched');
      first = null;
      matched++;
      if (matched === EMOJIS.length) {
        const best = +store.get('memory-best') || Infinity;
        if (moves < best) store.set('memory-best', moves);
        status.textContent = `${moves} moves 🌟` + (moves < best ? ' new best!' : '');
        return;
      }
    } else {
      lock = true;
      const a = first;
      first = null;
      timer = setTimeout(() => {
        for (const c of [a, card]) { c.classList.remove('flipped'); c.textContent = ''; }
        lock = false;
      }, 800);
    }
    update();
  }

  function start() {
    clearTimeout(timer);
    first = null; lock = false; moves = 0; matched = 0;
    grid.innerHTML = '';
    shuffle([...EMOJIS, ...EMOJIS]).forEach((emoji) => {
      const card = el('button', 'mem-card');
      card.dataset.emoji = emoji;
      card.onclick = () => flip(card);
      grid.append(card);
    });
    update();
  }

  again.onclick = start;
  start();
  return () => clearTimeout(timer);
}

/* ---------------- Crossword ---------------- */
function crossword(root) {
  const SIZE = 9;
  const WORDS = [
    { answer: 'CRAFT',   row: 0, col: 5, dir: 'down',   clue: 'Make something by hand, with glue and glitter' },
    { answer: 'ALIEN',   row: 0, col: 7, dir: 'down',   clue: 'A visitor from outer space 👽' },
    { answer: 'POWDER',  row: 1, col: 0, dir: 'across', clue: 'Fine dust, like fresh snow on a ski slope' },
    { answer: 'FEET',    row: 3, col: 5, dir: 'across', clue: 'The things you stand on (there are two)' },
    { answer: 'FOREST',  row: 4, col: 0, dir: 'across', clue: 'Lots and lots of trees 🌲' },
    { answer: 'STORM',   row: 4, col: 4, dir: 'down',   clue: 'Thunder, lightning and lots of rain ⛈' },
    { answer: 'COFFEE',  row: 6, col: 3, dir: 'across', clue: 'Morning brew that wakes grown-ups up ☕' },
    { answer: 'JASMINE', row: 8, col: 1, dir: 'across', clue: 'Sweet-smelling white flower, also a kind of tea' },
  ];

  // figure out which cells hold letters, and number the cells where words start
  const cells = {}; // "row,col" -> { answer, words, input, wrap }
  const starts = {};
  for (const w of WORDS) {
    w.cells = [...w.answer].map((ch, i) => {
      const key = w.dir === 'across' ? `${w.row},${w.col + i}` : `${w.row + i},${w.col}`;
      cells[key] = cells[key] || { answer: ch, words: [] };
      cells[key].words.push(w);
      return cells[key];
    });
    starts[`${w.row},${w.col}`] = true;
  }
  let n = 0;
  const numbers = {};
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) if (starts[`${r},${c}`]) numbers[`${r},${c}`] = ++n;
  }
  for (const w of WORDS) w.num = numbers[`${w.row},${w.col}`];

  const status = el('p', 'game-status');
  const board = el('div', 'cw-grid');
  const clueBox = el('div', 'cw-clues');
  const row = el('div', 'row');
  const checkBtn = el('button', 'btn', 'check');
  const clearBtn = el('button', 'btn', 'clear');
  row.append(checkBtn, clearBtn);
  root.append(status, board, row, clueBox);

  let active = null;    // the word currently highlighted
  let curDir = 'across';
  let solved = false;

  function highlight() {
    for (const cell of Object.values(cells)) cell.wrap.classList.toggle('hl', active.cells.includes(cell));
    for (const w of WORDS) w.li.classList.toggle('active', w === active);
  }

  function focusCell(cell) {
    if (cell) cell.input.focus();
  }

  // ----- build the grid -----
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      const key = `${r},${c}`;
      const cell = cells[key];
      if (!cell) { board.append(el('div', 'cw-empty')); continue; }

      const wrap = el('div', 'cw-cell');
      if (numbers[key]) wrap.append(el('span', 'cw-num', numbers[key]));
      const input = el('input');
      input.autocomplete = 'off';
      input.spellcheck = false;
      input.setAttribute('autocapitalize', 'characters');
      input.setAttribute('aria-label', `row ${r + 1}, column ${c + 1}`);
      wrap.append(input);
      board.append(wrap);
      Object.assign(cell, { input, wrap, r, c });

      input.addEventListener('focus', () => {
        if (!active || !cell.words.includes(active)) {
          active = cell.words.find((w) => w.dir === curDir) || cell.words[0];
        }
        curDir = active.dir;
        highlight();
        input.select();
      });

      // clicking a cell that's already selected flips between across and down
      input.addEventListener('pointerdown', () => { cell.wasFocused = document.activeElement === input; });
      input.addEventListener('click', () => {
        if (cell.wasFocused && cell.words.length > 1) {
          active = cell.words.find((w) => w !== active);
          curDir = active.dir;
          highlight();
        }
        input.select();
      });

      input.addEventListener('input', () => {
        const ch = input.value.replace(/[^a-z]/gi, '').slice(-1).toUpperCase();
        input.value = ch;
        wrap.classList.remove('wrong');
        if (ch) focusCell(active.cells[active.cells.indexOf(cell) + 1]);
        afterChange();
      });

      input.addEventListener('keydown', (e) => {
        if (e.key === 'Backspace' && !input.value) {
          e.preventDefault();
          const prev = active.cells[active.cells.indexOf(cell) - 1];
          if (prev) { prev.input.value = ''; prev.wrap.classList.remove('wrong'); focusCell(prev); afterChange(); }
          return;
        }
        const ARROWS = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
        const step = ARROWS[e.key];
        if (!step) return;
        e.preventDefault();
        const target = cells[`${r + step[0]},${c + step[1]}`];
        if (!target) return;
        curDir = step[0] ? 'down' : 'across';
        active = target.words.find((w) => w.dir === curDir) || target.words[0];
        focusCell(target);
      });
    }
  }

  // ----- clue lists -----
  for (const dir of ['across', 'down']) {
    const col = el('div');
    col.append(el('h3', '', dir));
    const list = el('ul');
    WORDS.filter((w) => w.dir === dir).sort((a, b) => a.num - b.num).forEach((w) => {
      w.li = el('li', '', `${w.num}. ${w.clue}`);
      w.li.onclick = () => {
        active = w;
        curDir = w.dir;
        focusCell(w.cells.find((cell) => !cell.input.value) || w.cells[0]);
        highlight();
      };
      list.append(w.li);
    });
    col.append(list);
    clueBox.append(col);
  }

  const isRight = (cell) => cell.input.value === cell.answer;

  function afterChange() {
    for (const w of WORDS) w.li.classList.toggle('done', w.cells.every(isRight));
    if (!solved && Object.values(cells).every(isRight)) {
      solved = true;
      for (const cell of Object.values(cells)) {
        cell.wrap.classList.add('solved');
        cell.input.readOnly = true;
      }
      status.textContent = 'solved! 🎉';
      document.activeElement.blur();
    }
  }

  checkBtn.onclick = () => {
    if (solved) return;
    let wrong = 0, empty = 0;
    for (const cell of Object.values(cells)) {
      if (!cell.input.value) { empty++; continue; }
      const bad = !isRight(cell);
      cell.wrap.classList.toggle('wrong', bad);
      if (bad) wrong++;
    }
    status.textContent = wrong
      ? `${wrong} wrong`
      : empty ? 'all good so far ✓' : '';
  };

  clearBtn.onclick = () => {
    solved = false;
    for (const cell of Object.values(cells)) {
      cell.input.value = '';
      cell.input.readOnly = false;
      cell.wrap.classList.remove('wrong', 'solved');
    }
    afterChange();
    status.textContent = '';
  };
}

/* ---------------- Zoomies (racing) ---------------- */
function racing(root) {
  const W = 640, H = 420;   // drawing size (scaled to fit the screen)
  const HALF = 32;          // half the track width
  const LAPS = 3;
  const BOT_SPEED = { easy: 195, normal: 228, zoomy: 252 };
  let difficulty = store.get('race-diff') || 'normal';

  // ----- track: a smooth loop through these points -----
  const CTRL = [[90, 90], [300, 62], [420, 140], [550, 72], [590, 210],
                [545, 352], [370, 358], [270, 285], [160, 358], [62, 262]];
  const track = (() => {
    const out = [], STEPS = 40, n = CTRL.length;
    const cr = (a, b, c, d, t) =>
      0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t * t * t);
    for (let i = 0; i < n; i++) {
      const [p0, p1, p2, p3] = [CTRL[(i - 1 + n) % n], CTRL[i], CTRL[(i + 1) % n], CTRL[(i + 2) % n]];
      for (let s = 0; s < STEPS; s++) {
        const t = s / STEPS;
        out.push({ x: cr(p0[0], p1[0], p2[0], p3[0], t), y: cr(p0[1], p1[1], p2[1], p3[1], t) });
      }
    }
    const shifted = out.slice(STEPS / 2).concat(out.slice(0, STEPS / 2)); // start line on the top straight
    shifted.forEach((p, i) => {
      const q = shifted[(i + 1) % shifted.length];
      p.a = Math.atan2(q.y - p.y, q.x - p.x);
    });
    return shifted;
  })();
  const N = track.length;
  const boosts = [Math.floor(N * 0.3), Math.floor(N * 0.64)].map((i) => track[i]);

  function nearest(x, y) {
    let best = 0, bd = Infinity;
    for (let i = 0; i < N; i++) {
      const dx = track[i].x - x, dy = track[i].y - y, d = dx * dx + dy * dy;
      if (d < bd) { bd = d; best = i; }
    }
    return { i: best, d: Math.sqrt(bd) };
  }
  const angleDiff = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

  // ----- sound (made with Web Audio, no files needed) -----
  const sound = {
    ac: null, engine: null, engineGain: null,
    muted: store.get('race-muted') === '1',
    init() {
      if (this.ac) return;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ac = new AC();
      this.engine = this.ac.createOscillator();
      this.engine.type = 'sawtooth';
      const filter = this.ac.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 500;
      this.engineGain = this.ac.createGain();
      this.engineGain.gain.value = 0;
      this.engine.connect(filter).connect(this.engineGain).connect(this.ac.destination);
      this.engine.start();
    },
    setEngine(speed, on) {
      if (!this.ac) return;
      const t = this.ac.currentTime;
      this.engine.frequency.setTargetAtTime(55 + Math.abs(speed) * 0.45, t, 0.05);
      this.engineGain.gain.setTargetAtTime(on && !this.muted ? 0.035 : 0, t, 0.08);
    },
    tone(freqs, dur, type = 'sine', vol = 0.12) {
      if (!this.ac || this.muted) return;
      const t = this.ac.currentTime;
      const o = this.ac.createOscillator();
      const gn = this.ac.createGain();
      o.type = type;
      o.connect(gn).connect(this.ac.destination);
      o.frequency.setValueAtTime(freqs[0], t);
      freqs.slice(1).forEach((f, i) => o.frequency.linearRampToValueAtTime(f, t + (dur * (i + 1)) / (freqs.length - 1)));
      gn.gain.setValueAtTime(vol, t);
      gn.gain.setValueAtTime(vol, t + dur * 0.75);
      gn.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.start(t);
      o.stop(t + dur + 0.05);
    },
    woo() { this.tone([340, 720, 340, 720, 340], 0.85, 'sine', 0.16); },
    beep(f) { this.tone([f, f], 0.2, 'square', 0.05); },
    boost() { this.tone([260, 900], 0.35, 'triangle', 0.1); },
    close() { if (this.ac) this.ac.close(); },
  };

  // ----- page elements -----
  const hud = el('div', 'race-hud');
  const lapEl = el('span'), posEl = el('span'), timeEl = el('span');
  hud.append(lapEl, posEl, timeEl);

  const canvas = el('canvas', 'race-canvas');
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  const g = canvas.getContext('2d');
  g.setTransform(dpr, 0, 0, dpr, 0, 0);

  const keys = {};
  const touch = el('div', 'race-touch');
  for (const group of [[['left', '◀'], ['right', '▶']], [['down', '🐢'], ['up', '⚡']]]) {
    const side = el('div');
    for (const [k, label] of group) {
      const b = el('button', '', label);
      const set = (v) => (e) => { e.preventDefault(); keys[k] = v; b.classList.toggle('held', v); };
      b.addEventListener('pointerdown', set(true));
      for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(ev, set(false));
      side.append(b);
    }
    touch.append(side);
  }

  const status = el('p', 'game-status race-status');
  const controls = el('div', 'row');
  const pills = el('div', 'pills');
  for (const level of Object.keys(BOT_SPEED)) {
    const p = el('button', 'pill' + (level === difficulty ? ' on' : ''), level);
    p.onclick = () => {
      difficulty = level;
      store.set('race-diff', level);
      pills.querySelectorAll('.pill').forEach((x) => x.classList.toggle('on', x === p));
      p.blur();
    };
    pills.append(p);
  }
  const startBtn = el('button', 'btn', 'start 🏁');
  const hornBtn = el('button', 'btn soft', '📯 woo woo');
  const muteBtn = el('button', 'btn soft', sound.muted ? '🔇' : '🔊');
  muteBtn.setAttribute('aria-label', 'mute');
  controls.append(startBtn, hornBtn, muteBtn);
  root.append(hud, canvas, touch, status, pills, controls);

  // ----- background + track, drawn once -----
  const bg = document.createElement('canvas');
  bg.width = W * dpr;
  bg.height = H * dpr;
  (() => {
    const t = bg.getContext('2d');
    t.scale(dpr, dpr);
    t.fillStyle = '#bfe6b5';
    t.fillRect(0, 0, W, H);
    for (let i = 0; i < 160; i++) {
      const x = Math.random() * W, y = Math.random() * H;
      if (nearest(x, y).d < HALF + 10) continue;
      t.fillStyle = ['#ffffff', '#ffd6e0', '#fff1c2', '#a8d99d'][i % 4];
      t.beginPath();
      t.arc(x, y, i % 4 === 3 ? 3 : 2, 0, Math.PI * 2);
      t.fill();
    }
    t.font = '22px serif';
    t.textAlign = 'center';
    t.textBaseline = 'middle';
    let trees = 0;
    for (let tries = 0; tries < 300 && trees < 14; tries++) {
      const x = 20 + Math.random() * (W - 40), y = 20 + Math.random() * (H - 40);
      if (nearest(x, y).d < HALF + 22) continue;
      t.fillText(['🌳', '🌲', '🌷', '🍄'][trees % 4], x, y);
      trees++;
    }

    const path = () => {
      t.beginPath();
      track.forEach((p, i) => (i ? t.lineTo(p.x, p.y) : t.moveTo(p.x, p.y)));
      t.closePath();
    };
    t.lineJoin = t.lineCap = 'round';
    path();
    t.strokeStyle = '#ffffff'; t.lineWidth = HALF * 2 + 10; t.stroke();
    t.setLineDash([12, 12]); t.strokeStyle = '#ff9aa8'; t.stroke();
    t.setLineDash([]); t.strokeStyle = '#9aa1aa'; t.lineWidth = HALF * 2; t.stroke();
    t.setLineDash([10, 14]); t.strokeStyle = 'rgba(255,255,255,.6)'; t.lineWidth = 2; t.stroke();
    t.setLineDash([]);

    // checkered start line
    const s = track[0];
    t.save();
    t.translate(s.x, s.y);
    t.rotate(s.a);
    for (let row = -HALF; row < HALF; row += 8) {
      for (let col = 0; col < 2; col++) {
        t.fillStyle = (row / 8 + col) % 2 ? '#ffffff' : '#3d3d3d';
        t.fillRect(col * 8 - 8, row, 8, 8);
      }
    }
    t.restore();
  })();

  // ----- cars -----
  function makeCar(color, lane, isBot) {
    const startIdx = N - 12;
    const p = track[startIdx];
    return {
      x: p.x - Math.sin(p.a) * lane, y: p.y + Math.cos(p.a) * lane, a: p.a,
      speed: 0, idx: startIdx, prog: -12, lane, color, isBot,
      boost: 0, offTrack: false, finished: null,
    };
  }

  let player, bot, state, countdown, raceTime, lapShown, playerAhead;
  let skids = [], particles = [], bubbles = [];

  function resetCars() {
    player = makeCar('#ff8fab', -14, false);
    bot = makeCar('#7cb8ff', 14, true);
    skids = []; particles = []; bubbles = [];
    raceTime = 0; lapShown = 1; playerAhead = false;
  }

  function move(car, dt) {
    car.x += Math.cos(car.a) * car.speed * dt;
    car.y += Math.sin(car.a) * car.speed * dt;
    if (car.x < 10 || car.x > W - 10 || car.y < 10 || car.y > H - 10) {
      car.x = Math.max(10, Math.min(W - 10, car.x));
      car.y = Math.max(10, Math.min(H - 10, car.y));
      car.speed *= -0.3; // bonk!
    }
    const near = nearest(car.x, car.y);
    car.offTrack = near.d > HALF;
    let delta = near.i - car.idx;
    if (delta > N / 2) delta -= N;
    if (delta < -N / 2) delta += N;
    car.prog += delta;
    car.idx = near.i;

    car.boost -= dt;
    for (const b of boosts) {
      if (car.boost <= 0 && Math.hypot(car.x - b.x, car.y - b.y) < 20) {
        car.boost = 0.9;
        if (!car.isBot) { sound.boost(); bubbles.push({ x: car.x, y: car.y - 16, text: 'zoom!', t: 1 }); }
      }
    }

    if (car.offTrack && Math.abs(car.speed) > 40 && Math.random() < 0.5) {
      particles.push({ kind: 'dust', x: car.x, y: car.y, vx: (Math.random() - 0.5) * 30, vy: (Math.random() - 0.5) * 30, life: 0.6 });
    }
  }

  function addSkids(car) {
    const bx = car.x - Math.cos(car.a) * 9, by = car.y - Math.sin(car.a) * 9;
    const nx = -Math.sin(car.a) * 6, ny = Math.cos(car.a) * 6;
    skids.push({ x: bx + nx, y: by + ny }, { x: bx - nx, y: by - ny });
    if (skids.length > 500) skids.splice(0, 2);
  }

  function updatePlayer(car, dt) {
    const steer = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
    const top = (car.offTrack ? 105 : 265) + (car.boost > 0 ? 130 : 0);
    if (keys.up) car.speed += 330 * dt;
    else if (keys.down) car.speed -= (car.speed > 0 ? 520 : 200) * dt;
    else car.speed -= Math.sign(car.speed) * Math.min(Math.abs(car.speed), 140 * dt);
    if (car.boost > 0) car.speed += 400 * dt;
    if (car.speed > top) car.speed = Math.max(top, car.speed - 500 * dt);
    car.speed = Math.max(-90, car.speed);

    const grip = Math.min(1, Math.abs(car.speed) / 90);
    car.a += steer * 2.9 * grip * dt * (car.speed < 0 ? -1 : 1);
    if (steer && car.speed > 170 && !car.offTrack) addSkids(car);
    move(car, dt);
  }

  function updateBot(car, dt) {
    const target = track[(car.idx + 14) % N];
    const tx = target.x - Math.sin(target.a) * car.lane * 0.5;
    const ty = target.y + Math.cos(target.a) * car.lane * 0.5;
    const turn = angleDiff(car.a, Math.atan2(ty - car.y, tx - car.x));
    car.a += Math.max(-3 * dt, Math.min(3 * dt, turn));

    const curve = Math.abs(angleDiff(track[car.idx].a, track[(car.idx + 25) % N].a));
    let top = BOT_SPEED[difficulty] * (1 - Math.min(0.4, curve * 0.45));
    const gap = player.prog - car.prog;            // a little rubber-banding keeps it close
    if (gap > 60) top *= 1.08;
    if (gap < -120) top *= 0.93;
    if (car.boost > 0) top += 110;
    if (car.offTrack) top = Math.min(top, 105);
    car.speed += (car.speed < top ? 300 : -400) * dt;
    if (Math.abs(turn) > 0.5 && car.speed > 170) addSkids(car);
    move(car, dt);
  }

  function bumpCars() {
    const dx = bot.x - player.x, dy = bot.y - player.y, d = Math.hypot(dx, dy);
    if (d > 0 && d < 20) {
      const push = (20 - d) / 2, nx = dx / d, ny = dy / d;
      player.x -= nx * push; player.y -= ny * push;
      bot.x += nx * push; bot.y += ny * push;
      player.speed *= 0.98; bot.speed *= 0.98;
    }
  }

  function honk() {
    sound.init();
    sound.woo();
    bubbles.push({ x: player.x, y: player.y - 16, text: 'woo woo!', t: 1.2 });
  }

  function confetti() {
    const colors = ['#ff8fab', '#ffd166', '#7cb8ff', '#9fd99a', '#c9a7ff'];
    for (let i = 0; i < 90; i++) {
      particles.push({
        kind: 'confetti', x: W / 2, y: H / 3,
        vx: (Math.random() - 0.5) * 420, vy: -Math.random() * 320 - 60,
        color: colors[i % colors.length], life: 2.2, spin: Math.random() * 6,
      });
    }
  }

  function startRace() {
    sound.init();
    resetCars();
    state = 'countdown';
    countdown = 3;
    sound.beep(440);
    startBtn.textContent = 'restart';
    status.textContent = 'arrows / WASD · H = honk';
  }

  function finish() {
    state = 'done';
    const won = !bot.finished;
    const best = parseFloat(store.get('race-best')) || Infinity;
    const isBest = raceTime < best;
    if (isBest) store.set('race-best', raceTime.toFixed(2));
    if (won) {
      confetti();
      sound.woo();
      status.textContent = `you win! 🏆 ${raceTime.toFixed(1)}s` + (isBest ? ' · new best!' : '');
    } else {
      status.textContent = `bot wins 🤖 ${raceTime.toFixed(1)}s`;
    }
    startBtn.textContent = 'race again 🏁';
  }

  // ----- main loop -----
  function update(dt) {
    if (state === 'countdown') {
      const before = Math.ceil(countdown);
      countdown -= dt;
      const after = Math.ceil(countdown);
      if (after !== before) {
        if (after > 0) sound.beep(440);
        else { sound.beep(880); state = 'racing'; }
      }
    }

    if (state === 'racing' || state === 'done') {
      if (state === 'racing') {
        raceTime += dt;
        updatePlayer(player, dt);
      } else {
        player.speed *= 1 - 2 * dt; // coast to a stop after the finish
        move(player, dt);
      }
      updateBot(bot, dt);
      bumpCars();

      if (state === 'racing') {
        const ahead = player.prog > bot.prog;
        if (ahead && !playerAhead && raceTime > 2) {
          sound.woo();
          bubbles.push({ x: player.x, y: player.y - 16, text: 'woo woo! 1st!', t: 1.2 });
        }
        playerAhead = ahead;

        const lap = Math.floor(player.prog / N) + 1;
        if (lap > lapShown && lap <= LAPS) {
          lapShown = lap;
          sound.beep(660);
          bubbles.push({ x: player.x, y: player.y - 16, text: lap === LAPS ? 'final lap!' : `lap ${lap}!`, t: 1.2 });
        }
        if (!bot.finished && bot.prog >= LAPS * N) {
          bot.finished = raceTime;
          bubbles.push({ x: bot.x, y: bot.y - 16, text: 'bot finished!', t: 1.5 });
        }
        if (player.prog >= LAPS * N) finish();
      }
    }

    for (const p of particles) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.kind === 'confetti') { p.vy += 380 * dt; p.spin += dt * 8; }
    }
    particles = particles.filter((p) => p.life > 0);
    for (const b of bubbles) { b.t -= dt; b.y -= 22 * dt; }
    bubbles = bubbles.filter((b) => b.t > 0);

    sound.setEngine(player.speed, state === 'racing' || state === 'countdown');

    const lap = Math.max(1, Math.min(LAPS, Math.floor(player.prog / N) + 1));
    lapEl.textContent = `lap ${lap}/${LAPS}`;
    posEl.textContent = state === 'menu' ? '🏁' : player.prog >= bot.prog ? '🥇 1st' : '🥈 2nd';
    timeEl.textContent = `⏱ ${raceTime.toFixed(1)}s`;
  }

  function drawCar(c) {
    g.save();
    g.translate(c.x, c.y);
    g.rotate(c.a);
    if (c.boost > 0) {
      g.fillStyle = Math.random() < 0.5 ? '#ffb347' : '#ffd166';
      g.beginPath();
      g.moveTo(-13, -4);
      g.lineTo(-22 - Math.random() * 8, 0);
      g.lineTo(-13, 4);
      g.fill();
    }
    g.fillStyle = 'rgba(0,0,0,.15)';
    g.beginPath(); g.roundRect(-12, -5, 26, 15, 6); g.fill();
    g.fillStyle = '#3d3d3d';
    for (const [x, y] of [[-10, -9], [4, -9], [-10, 6], [4, 6]]) g.fillRect(x, y, 7, 3);
    g.fillStyle = c.color;
    g.beginPath(); g.roundRect(-13, -7, 26, 14, 6); g.fill();
    g.fillStyle = 'rgba(255,255,255,.75)';
    g.fillRect(-11, -1.5, 9, 3);
    g.fillStyle = '#e8f6ff';
    g.beginPath(); g.roundRect(2, -5, 6, 10, 2); g.fill();
    g.restore();
  }

  function bigText(text, size) {
    g.font = `600 ${size}px Fredoka, sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineWidth = 8;
    g.strokeStyle = '#ffffff';
    g.strokeText(text, W / 2, H / 2);
    g.fillStyle = '#3d5a45';
    g.fillText(text, W / 2, H / 2);
  }

  function draw() {
    g.drawImage(bg, 0, 0, W, H);

    g.fillStyle = 'rgba(50,50,50,.16)';
    for (const s of skids) g.fillRect(s.x - 1.5, s.y - 1.5, 3, 3);

    const pulse = 0.6 + Math.sin(performance.now() / 150) * 0.3;
    for (const b of boosts) {
      g.save();
      g.translate(b.x, b.y);
      g.rotate(b.a);
      g.globalAlpha = pulse;
      g.fillStyle = '#ffd166';
      g.beginPath(); g.roundRect(-14, -14, 28, 28, 7); g.fill();
      g.globalAlpha = 1;
      g.strokeStyle = '#ffffff';
      g.lineWidth = 3;
      g.lineCap = 'round';
      for (const off of [-5, 3]) {
        g.beginPath(); g.moveTo(off - 3, -6); g.lineTo(off + 3, 0); g.lineTo(off - 3, 6); g.stroke();
      }
      g.restore();
    }

    for (const p of particles) {
      if (p.kind === 'dust') {
        g.fillStyle = `rgba(160,130,90,${p.life})`;
        g.beginPath(); g.arc(p.x, p.y, 4 * (1.2 - p.life), 0, Math.PI * 2); g.fill();
      }
    }

    drawCar(bot);
    drawCar(player);

    if (state === 'menu') {
      g.font = '600 12px Fredoka, sans-serif';
      g.textAlign = 'center';
      g.fillStyle = '#3d5a45';
      g.fillText('you', player.x, player.y + 20);
      g.fillText('bot', bot.x, bot.y - 14);
    }

    for (const p of particles) {
      if (p.kind === 'confetti') {
        g.save();
        g.translate(p.x, p.y);
        g.rotate(p.spin);
        g.fillStyle = p.color;
        g.fillRect(-4, -2, 8, 4);
        g.restore();
      }
    }

    g.textAlign = 'center';
    g.textBaseline = 'middle';
    for (const b of bubbles) {
      g.font = '600 14px Fredoka, sans-serif';
      g.globalAlpha = Math.min(1, b.t * 2);
      g.lineWidth = 4;
      g.strokeStyle = '#ffffff';
      g.strokeText(b.text, b.x, b.y);
      g.fillStyle = '#d0566a';
      g.fillText(b.text, b.x, b.y);
      g.globalAlpha = 1;
    }

    if (state === 'countdown') bigText(String(Math.ceil(countdown)), 90);
    if (state === 'racing' && raceTime < 0.8) bigText('GO!', 90);
  }

  let last = performance.now(), raf;
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    update(dt);
    draw();
    raf = requestAnimationFrame(frame);
  }

  // ----- input -----
  const KEYMAP = {
    ArrowUp: 'up', w: 'up', W: 'up', ArrowDown: 'down', s: 'down', S: 'down',
    ArrowLeft: 'left', a: 'left', A: 'left', ArrowRight: 'right', d: 'right', D: 'right',
  };
  function onKeyDown(e) {
    if (e.target.tagName === 'INPUT') return;
    if (e.key === 'h' || e.key === 'H') { if (!e.repeat) honk(); return; }
    if (e.key === 'Enter' && (state === 'menu' || state === 'done')) { e.preventDefault(); startRace(); return; }
    const k = KEYMAP[e.key];
    if (!k) return;
    e.preventDefault();
    keys[k] = true;
  }
  function onKeyUp(e) {
    const k = KEYMAP[e.key];
    if (k) keys[k] = false;
  }
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);

  startBtn.onclick = () => { startBtn.blur(); startRace(); };
  hornBtn.onclick = () => { hornBtn.blur(); honk(); };
  muteBtn.onclick = () => {
    muteBtn.blur();
    sound.muted = !sound.muted;
    store.set('race-muted', sound.muted ? '1' : '0');
    muteBtn.textContent = sound.muted ? '🔇' : '🔊';
  };

  resetCars();
  state = 'menu';
  const best = store.get('race-best');
  status.textContent = best ? `best: ${parseFloat(best).toFixed(1)}s` : '';
  raf = requestAnimationFrame(frame);

  return () => {
    cancelAnimationFrame(raf);
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    sound.close();
  };
}

/* ---------------- Burger Rush ---------------- */
function burger(root) {
  const TIME = 30; // seconds
  const ITEMS = {
    patty:   { emoji: '🫘', label: 'bean patty' },
    lettuce: { emoji: '🥬', label: 'lettuce' },
    tomato:  { emoji: '🍅', label: 'tomato' },
    onion:   { emoji: '🧅', label: 'onion' },
    pickle:  { emoji: '🥒', label: 'pickle' },
    sauce:   { emoji: '🥫', label: 'sauce' },
  };
  const KEYS = Object.keys(ITEMS);
  const TOPPINGS = KEYS.filter((k) => k !== 'patty');
  const FACES = ['🧑', '👩', '👨', '👵', '🧒', '👴', '🧔', '🐸', '🐻'];

  // ----- elements -----
  const bar = el('div', 'bg-bar');
  const timer = el('div', 'bg-timer');
  const fill = el('div');
  timer.append(fill);
  const scoreEl = el('div', 'bg-score', '🍔 0');
  bar.append(timer, scoreEl);

  const stage = el('div', 'bg-stage');
  const ticket = el('div', 'bg-ticket');
  const face = el('div', 'bg-face', '🙂');
  const list = el('ul');
  ticket.append(face, list);
  const plate = el('div', 'bg-plate');
  const stack = el('div', 'bg-stack');
  plate.append(stack);
  stage.append(ticket, plate);

  const buttons = el('div', 'bg-buttons');
  const btns = KEYS.map((k, i) => {
    const b = el('button');
    b.append(el('kbd', '', i + 1), el('span', 'e', ITEMS[k].emoji), ITEMS[k].label);
    b.onclick = () => { b.blur(); add(k); };
    buttons.append(b);
    return b;
  });

  const status = el('p', 'game-status bg-status');
  const row = el('div', 'row');
  const startBtn = el('button', 'btn', 'start');
  row.append(startBtn);
  root.append(bar, stage, buttons, status, row);

  // ----- state -----
  let order = [], built = 0, score = 0, running = false, busy = false;
  let customer = '🙂', endAt = 0, tick, waitTimer;

  function layer(type) {
    const d = el('div', `layer ${type}`);
    if (type === 'pickle') for (let i = 0; i < 3; i++) d.append(el('span'));
    return d;
  }

  function clearPlate() {
    stack.innerHTML = '';
    stack.append(layer('bun-bottom'));
    built = 0;
  }

  function renderTicket() {
    list.innerHTML = '';
    list.append(el('li', 'bun', '🍞 bun'));
    for (let i = order.length - 1; i >= 0; i--) {
      const it = ITEMS[order[i]];
      const li = el('li', i < built ? 'done' : i === built ? 'next' : '', `${it.emoji} ${it.label}`);
      list.append(li);
    }
    list.append(el('li', 'bun', '🍞 bun'));
  }

  function newOrder() {
    const count = Math.min(TOPPINGS.length, 1 + Math.floor(score / 2) + rand(2)); // gets harder
    order = shuffle(['patty', ...shuffle([...TOPPINGS]).slice(0, count)]);
    customer = FACES[rand(FACES.length)];
    face.textContent = customer;
    clearPlate();
    renderTicket();
  }

  function add(type) {
    if (!running || busy) return;
    if (order[built] === type) {
      stack.append(layer(type));
      built++;
      renderTicket();
      if (built === order.length) serve();
    } else {
      // wrong ingredient: burger goes in the trash, start this order again
      busy = true;
      face.textContent = '😠';
      plate.classList.add('shake');
      waitTimer = setTimeout(() => {
        plate.classList.remove('shake');
        face.textContent = customer;
        clearPlate();
        renderTicket();
        busy = false;
      }, 450);
    }
  }

  function serve() {
    busy = true;
    stack.append(layer('bun-top'));
    score++;
    scoreEl.textContent = `🍔 ${score}`;
    face.textContent = '😋';
    plate.append(el('div', 'plus', '+1'));
    waitTimer = setTimeout(() => {
      plate.querySelectorAll('.plus').forEach((p) => p.remove());
      busy = false;
      if (running) newOrder();
    }, 500);
  }

  function updateTimer() {
    const left = Math.max(0, endAt - performance.now()) / 1000;
    fill.style.width = `${(left / TIME) * 100}%`;
    fill.classList.toggle('low', left < 8);
    if (left <= 0) end();
  }

  function end() {
    running = false;
    clearInterval(tick);
    btns.forEach((b) => { b.disabled = true; });
    const best = +store.get('burger-best') || 0;
    if (score > best) store.set('burger-best', score);
    status.textContent = `⏰ ${score} burger${score === 1 ? '' : 's'}` +
      (score > best ? ' · new best!' : ` · best: ${Math.max(best, score)}`);
    startBtn.textContent = 'again';
    startBtn.hidden = false;
  }

  function start() {
    clearTimeout(waitTimer);
    clearInterval(tick);
    score = 0;
    busy = false;
    running = true;
    scoreEl.textContent = '🍔 0';
    status.textContent = '';
    startBtn.hidden = true;
    btns.forEach((b) => { b.disabled = false; });
    endAt = performance.now() + TIME * 1000;
    tick = setInterval(updateTimer, 100);
    updateTimer();
    newOrder();
  }

  // number keys 1-6 work too
  function onKey(e) {
    const i = Number(e.key) - 1;
    if (i >= 0 && i < KEYS.length) add(KEYS[i]);
    if (e.key === 'Enter' && !running) { e.preventDefault(); start(); }
  }
  window.addEventListener('keydown', onKey);

  startBtn.onclick = () => { startBtn.blur(); start(); };

  // idle screen
  btns.forEach((b) => { b.disabled = true; });
  clearPlate();
  list.append(el('li', 'bun', 'orders show up here'));
  const best = store.get('burger-best');
  status.textContent = best ? `best: ${best}` : '';

  return () => {
    clearInterval(tick);
    clearTimeout(waitTimer);
    window.removeEventListener('keydown', onKey);
  };
}

// Register games here: key must match the card's data-game in index.html
// wide: true gives the game a bigger popup
const GAMES = {
  memory: { title: 'Memory Match 🃏', start: memory },
  crossword: { title: 'Crossword ✏️', start: crossword },
  racing: { title: 'Zoomies 🏎️', start: racing, wide: true },
  burger: { title: 'Burger Rush 🍔', start: burger },
};
