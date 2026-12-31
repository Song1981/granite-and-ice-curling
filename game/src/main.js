// Granite & Ice — a complete four-end curling match against the rival skip.
import { HACK, HOUSE, HOG_X, launchVelocity, stepStone, collide, outOfPlay, speedOf, scoreEnd } from './physics.js';
import { planAiShot, shotLabel } from './ai.js';
import { render } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const state = {
  phase: 'aim', time: 0, stones: [], trail: [],
  end: 1, ends: 4, stonesPerTeam: 8,
  thrown: { red: 0, gold: 0 }, score: { red: 0, gold: 0 },
  endScores: [], hammer: 'gold', turn: 'red',
  aimY: HOUSE.y, power: 62, curl: 0.45, shotKind: 'draw',
  movingStone: null, sweeping: false, message: 'Your stone. Aim, set power and curl, then throw.',
  panelLine: '', aiTimer: 0, settleTimer: 0,
};

let audio = null;
function beep(freq, dur, gain, type = 'sine') {
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const osc = audio.createOscillator(), g = audio.createGain();
    osc.type = type; osc.frequency.value = freq;
    g.gain.setValueAtTime(gain, audio.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + dur);
    osc.connect(g).connect(audio.destination); osc.start(); osc.stop(audio.currentTime + dur);
  } catch { /* sound is optional */ }
}
const clack = () => { beep(190, 0.09, 0.25, 'square'); beep(90, 0.14, 0.18, 'triangle'); };
const slide = () => beep(320, 0.5, 0.05, 'sawtooth');

function other(team) { return team === 'red' ? 'gold' : 'red'; }
function firstThrower() { return other(state.hammer); }

function startEnd() {
  state.stones = []; state.trail = [];
  state.thrown = { red: 0, gold: 0 };
  state.turn = firstThrower();
  state.phase = state.turn === 'red' ? 'aim' : 'aiWait';
  state.aiTimer = 1.1;
  state.message = state.turn === 'red'
    ? `End ${state.end}: you throw first.`
    : `End ${state.end}: gold throws first, you hold the hammer.`;
}

function newMatch() {
  state.end = 1; state.score = { red: 0, gold: 0 }; state.endScores = [];
  state.hammer = 'gold';
  startEnd();
}

function throwStone(team, power, aimY, curl) {
  const v = launchVelocity(power, aimY);
  const stone = { x: HACK.x, y: HACK.y, vx: v.vx, vy: v.vy, curl, team, spin: curl * 0.8, touched: false };
  state.stones.push(stone);
  state.thrown[team]++;
  state.movingStone = stone;
  state.phase = 'moving';
  state.settleTimer = 0;
  slide();
}

function playerThrow() {
  if (state.phase !== 'aim') return;
  state.message = `${shotLabel(state.shotKind)} away — hold mouse / S to sweep!`;
  throwStone('red', state.power, state.aimY, state.curl);
}

function aiThrow() {
  const plan = planAiShot(state);
  state.message = `Gold skip: ${plan.call}`;
  throwStone('gold', plan.power, plan.aimY, plan.curl);
}

function finishShot() {
  // Hog-line rule: a stone that stops short untouched is removed.
  state.stones = state.stones.filter(s => !(s === state.movingStone && !s.touched && s.x < HOG_X));
  state.stones = state.stones.filter(s => !outOfPlay(s));
  state.movingStone = null; state.sweeping = false;
  const done = state.thrown.red >= state.stonesPerTeam && state.thrown.gold >= state.stonesPerTeam;
  if (done) return finishEnd();
  state.turn = other(state.turn);
  if (state.thrown[state.turn] >= state.stonesPerTeam) state.turn = other(state.turn);
  if (state.turn === 'red') {
    state.phase = 'aim';
    const cur = scoreEnd(state.stones);
    state.message = cur.team
      ? `${cur.team.toUpperCase()} counting ${cur.points}. Your stone (${state.thrown.red + 1} of ${state.stonesPerTeam}).`
      : `No score yet. Your stone (${state.thrown.red + 1} of ${state.stonesPerTeam}).`;
  } else {
    state.phase = 'aiWait'; state.aiTimer = 1.15;
    state.message = 'Gold skip is reading the house…';
  }
}

function finishEnd() {
  const result = scoreEnd(state.stones);
  const entry = { red: 0, gold: 0 };
  if (result.team) {
    entry[result.team] = result.points;
    state.score[result.team] += result.points;
    state.hammer = other(result.team);
    state.panelLine = `${result.team.toUpperCase()} scores ${result.points}. Hammer passes to ${state.hammer.toUpperCase()}.`;
  } else {
    state.panelLine = 'Blank end — no score, hammer stays.';
  }
  state.endScores.push(entry);
  state.phase = state.end >= state.ends ? 'gameOver' : 'endScore';
  if (state.phase === 'gameOver') {
    state.panelLine = state.score.red === state.score.gold
      ? 'Dead level after four ends. Honours shared!'
      : `${state.score.red > state.score.gold ? 'RED — you win the match!' : 'GOLD takes the match. Rematch?'}`;
    beep(660, 0.35, 0.15); setTimeout(() => beep(880, 0.45, 0.15), 220);
  }
}

function nextEnd() {
  state.end++;
  startEnd();
}

function update(dt) {
  state.time += dt * 1000;
  for (const p of state.trail) p.life -= dt * 0.55;
  state.trail = state.trail.filter(p => p.life > 0);

  if (state.phase === 'aiWait') {
    state.aiTimer -= dt;
    if (state.aiTimer <= 0) aiThrow();
    return;
  }
  if (state.phase !== 'moving') return;

  const sub = 4, sdt = dt / sub;
  let anyMoving = false;
  for (let k = 0; k < sub; k++) {
    for (const s of state.stones) {
      if (speedOf(s) > 0) {
        stepStone(s, sdt, state.sweeping && s === state.movingStone);
        if (speedOf(s) > 2) anyMoving = true;
      }
    }
    for (let i = 0; i < state.stones.length; i++) {
      for (let j = i + 1; j < state.stones.length; j++) {
        const a = state.stones[i], b = state.stones[j];
        const before = speedOf(a) + speedOf(b);
        if (collide(a, b) && before > 60) clack();
      }
    }
    state.stones = state.stones.filter(s => s === state.movingStone || !outOfPlay(s));
  }
  const m = state.movingStone;
  if (m && speedOf(m) > 30) {
    state.trail.push({ x: m.x - 16, y: m.y + (Math.random() - 0.5) * 26, life: state.sweeping ? 1 : 0.45 });
    if (state.sweeping && Math.random() < 0.5) {
      state.trail.push({ x: m.x + 30, y: m.y + (Math.random() - 0.5) * 44, life: 1 });
    }
  }
  if (!anyMoving) {
    state.settleTimer += dt;
    if (state.settleTimer > 0.45) finishShot();
  } else state.settleTimer = 0;
}

// ---- Input: mouse + keyboard ----
function canvasPos(event) {
  const r = canvas.getBoundingClientRect();
  return { x: (event.clientX - r.left) * 1280 / r.width, y: (event.clientY - r.top) * 720 / r.height };
}
canvas.addEventListener('mousemove', e => {
  if (state.phase === 'aim') state.aimY = Math.max(190, Math.min(612, canvasPos(e).y));
});
canvas.addEventListener('mousedown', () => {
  if (state.phase === 'aim') playerThrow();
  else if (state.phase === 'moving') state.sweeping = true;
  else if (state.phase === 'endScore') nextEnd();
});
window.addEventListener('mouseup', () => { state.sweeping = false; });
canvas.addEventListener('wheel', e => {
  e.preventDefault();
  if (state.phase === 'aim') state.power = Math.max(20, Math.min(100, state.power - Math.sign(e.deltaY) * 1.6));
}, { passive: false });

const SHOT_PRESETS = { draw: 62, guard: 47, takeout: 88 };
function setShot(kind) {
  state.shotKind = kind; state.power = SHOT_PRESETS[kind];
  for (const [id, k] of [['shotDraw', 'draw'], ['shotGuard', 'guard'], ['shotTakeout', 'takeout']]) {
    document.getElementById(id).classList.toggle('active', k === kind);
  }
}
document.getElementById('shotDraw').onclick = () => setShot('draw');
document.getElementById('shotGuard').onclick = () => setShot('guard');
document.getElementById('shotTakeout').onclick = () => setShot('takeout');
document.getElementById('newMatch').onclick = () => newMatch();
setShot('draw');

window.addEventListener('keydown', e => {
  const key = e.key.toLowerCase();
  if (key === 'arrowup') state.power = Math.min(100, state.power + 1.5);
  else if (key === 'arrowdown') state.power = Math.max(20, state.power - 1.5);
  else if (key === 'arrowleft') state.aimY = Math.max(190, state.aimY - 8);
  else if (key === 'arrowright') state.aimY = Math.min(612, state.aimY + 8);
  else if (key === 'a') state.curl = Math.max(-1, state.curl - 0.15);
  else if (key === 'd') state.curl = Math.min(1, state.curl + 0.15);
  else if (key === '1') setShot('draw');
  else if (key === '2') setShot('guard');
  else if (key === '3') setShot('takeout');
  else if (key === 's' && state.phase === 'moving') state.sweeping = true;
  else if (key === 'n') newMatch();
  else if (key === ' ') {
    e.preventDefault();
    if (state.phase === 'aim') playerThrow();
    else if (state.phase === 'endScore') nextEnd();
    else if (state.phase === 'moving') state.sweeping = true;
  }
});
window.addEventListener('keyup', e => {
  if (e.key.toLowerCase() === 's' || e.key === ' ') state.sweeping = false;
});

// ---- Demo scenes for screenshots (?scene=1..4), also a showcase mode ----
function demoStone(team, x, y, spin = 0.4) {
  return { x, y, vx: 0, vy: 0, curl: 0, team, spin, touched: true };
}
function loadScene(n) {
  newMatch();
  if (n === 1) {
    state.end = 2; state.score = { red: 2, gold: 1 }; state.hammer = 'red';
    state.thrown = { red: 5, gold: 6 }; state.phase = 'aim'; state.turn = 'red';
    state.power = 63; state.curl = 0.55; state.aimY = HOUSE.y - 26;
    state.stones = [
      demoStone('gold', HOUSE.x - 8, HOUSE.y + 6, 0.9), demoStone('red', HOUSE.x + 44, HOUSE.y - 38, -0.6),
      demoStone('red', HOUSE.x - 86, HOUSE.y + 62, 1.4), demoStone('gold', HOUSE.x + 96, HOUSE.y + 44, 0.2),
      demoStone('gold', 806, HOUSE.y - 88, 2.1), demoStone('red', 858, HOUSE.y + 104, -1.2),
      demoStone('red', HOUSE.x - 30, HOUSE.y - 118, 0.7), demoStone('gold', HOUSE.x + 128, HOUSE.y - 66, 1.8),
    ];
    state.message = 'GOLD counting 1. Draw around the guard to take the point.';
  } else if (n === 2) {
    state.end = 3; state.score = { red: 3, gold: 3 }; state.hammer = 'gold';
    state.thrown = { red: 7, gold: 7 }; state.phase = 'moving'; state.turn = 'red';
    state.sweeping = true;
    const moving = demoStone('red', 872, HOUSE.y - 34, 1.1);
    moving.vx = 190; moving.vy = 12; moving.curl = 0.5;
    state.movingStone = moving;
    state.stones = [moving,
      demoStone('gold', HOUSE.x - 14, HOUSE.y + 10, 0.8), demoStone('red', HOUSE.x + 58, HOUSE.y - 52, -0.4),
      demoStone('gold', HOUSE.x - 92, HOUSE.y - 58, 1.6), demoStone('red', 812, HOUSE.y + 96, 0.3),
      demoStone('gold', HOUSE.x + 104, HOUSE.y + 70, 2.0)];
    for (let i = 0; i < 46; i++) {
      state.trail.push({ x: 872 - i * 13, y: HOUSE.y - 34 - Math.sin(i / 6) * 16 + (i % 5) * 4, life: 1 - i / 60 });
    }
    state.message = 'Sweeping hard — carry it to the button!';
  } else if (n === 3) {
    state.end = 4; state.score = { red: 5, gold: 4 }; state.hammer = 'red';
    state.thrown = { red: 8, gold: 8 }; state.phase = 'aim'; state.turn = 'red';
    state.power = 88; state.curl = -0.4; state.aimY = HOUSE.y + 18; setShot('takeout');
    state.stones = [
      demoStone('gold', HOUSE.x + 6, HOUSE.y + 14, 0.5), demoStone('gold', HOUSE.x - 52, HOUSE.y - 44, 1.2),
      demoStone('red', HOUSE.x + 76, HOUSE.y + 58, -0.8), demoStone('red', HOUSE.x - 118, HOUSE.y + 30, 0.9),
      demoStone('gold', 838, HOUSE.y - 40, 1.9), demoStone('red', HOUSE.x + 30, HOUSE.y - 104, 0.1)];
    state.message = 'Last end, gold counting 2. Takeout called!';
  } else if (n === 4) {
    state.end = 4; state.score = { red: 6, gold: 5 }; state.hammer = 'gold';
    state.thrown = { red: 8, gold: 8 };
    state.endScores = [{ red: 2, gold: 0 }, { red: 0, gold: 2 }, { red: 3, gold: 0 }, { red: 1, gold: 3 }];
    state.stones = [
      demoStone('red', HOUSE.x - 6, HOUSE.y + 4, 0.7), demoStone('gold', HOUSE.x + 52, HOUSE.y - 40, 1.3),
      demoStone('red', HOUSE.x - 88, HOUSE.y + 66, -0.5), demoStone('gold', 820, HOUSE.y - 92, 2.2)];
    state.phase = 'gameOver';
    state.panelLine = 'RED — you win the match!';
    state.message = 'Match complete.';
  }
}

const scene = Number(new URLSearchParams(location.search).get('scene'));
if (scene >= 1 && scene <= 4) loadScene(scene); else newMatch();

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  render(ctx, state);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Exposed for automated play-testing.
window.__curling = { state, playerThrow, newMatch, loadScene, setShot };
