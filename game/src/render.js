// All drawing: arena, sheet, house, stones, brush trail, HUD and panels.
import { SHEET, HOUSE, HACK, HOG_X, STONE_R, predictPath, scoreEnd } from './physics.js';

export const TEAM = {
  red: { name: 'YOU · RED', main: '#c62f3b', light: '#ff7a72', dark: '#7c1620' },
  gold: { name: 'RIVAL · GOLD', main: '#e0a51c', light: '#ffd968', dark: '#8a5d05' },
};

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawArena(ctx, t) {
  const g = ctx.createLinearGradient(0, 0, 0, 720);
  g.addColorStop(0, '#0a2036'); g.addColorStop(0.55, '#0d2c47'); g.addColorStop(1, '#071626');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 1280, 720);
  // Crowd lights
  for (let i = 0; i < 90; i++) {
    const x = (i * 149) % 1280, y = 8 + ((i * 37) % 54);
    ctx.fillStyle = `rgba(255,${205 + (i % 40)},150,${0.16 + 0.12 * Math.sin(t / 700 + i)})`;
    ctx.beginPath(); ctx.arc(x, y, 2.2, 0, 7); ctx.fill();
  }
  ctx.fillStyle = '#f4e9d4';
  ctx.font = '700 34px Georgia, serif'; ctx.textAlign = 'left';
  ctx.fillText('GRANITE & ICE', 36, 52);
  ctx.font = 'italic 16px Georgia, serif'; ctx.fillStyle = '#b9d4e6';
  ctx.fillText('a four-end curling match against the rival skip', 38, 78);
}

function drawSheet(ctx) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 8;
  const ice = ctx.createLinearGradient(SHEET.x, SHEET.y, SHEET.x, SHEET.y + SHEET.h);
  ice.addColorStop(0, '#eef7fc'); ice.addColorStop(0.5, '#dceef8'); ice.addColorStop(1, '#cfe6f3');
  ctx.fillStyle = ice;
  roundRect(ctx, SHEET.x, SHEET.y, SHEET.w, SHEET.h, 18); ctx.fill();
  ctx.restore();
  ctx.save();
  roundRect(ctx, SHEET.x, SHEET.y, SHEET.w, SHEET.h, 18); ctx.clip();
  // Pebble texture + skate scratches (deterministic)
  for (let i = 0; i < 700; i++) {
    const x = SHEET.x + ((i * 613) % SHEET.w), y = SHEET.y + ((i * 389) % SHEET.h);
    ctx.fillStyle = i % 3 ? 'rgba(255,255,255,.5)' : 'rgba(140,180,205,.35)';
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.strokeStyle = 'rgba(120,165,195,.28)'; ctx.lineWidth = 1;
  for (let i = 0; i < 26; i++) {
    ctx.beginPath();
    ctx.moveTo(SHEET.x + (i * 197) % SHEET.w, SHEET.y + (i * 131) % SHEET.h);
    ctx.lineTo(SHEET.x + (i * 197 + 130) % SHEET.w, SHEET.y + (i * 131 + 26) % SHEET.h);
    ctx.stroke();
  }
  // House rings
  const ringColors = ['#2e6fb7', '#ffffff', '#c62f3b', '#ffffff'];
  HOUSE.r.forEach((r, i) => {
    ctx.fillStyle = ringColors[i];
    ctx.beginPath(); ctx.arc(HOUSE.x, HOUSE.y, r, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(30,70,110,.35)'; ctx.stroke();
  });
  // Lines: centre, tee, hog, back, hack
  ctx.strokeStyle = 'rgba(35,85,130,.55)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(SHEET.x, HOUSE.y); ctx.lineTo(SHEET.x + SHEET.w, HOUSE.y); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(HOUSE.x, SHEET.y); ctx.lineTo(HOUSE.x, SHEET.y + SHEET.h); ctx.stroke();
  ctx.strokeStyle = '#c62f3b'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(HOG_X, SHEET.y); ctx.lineTo(HOG_X, SHEET.y + SHEET.h); ctx.stroke();
  ctx.fillStyle = '#8a2a33'; ctx.font = '700 13px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('HOG LINE', HOG_X, SHEET.y + 20);
  ctx.fillStyle = '#31597a'; ctx.fillText('HOUSE', HOUSE.x, SHEET.y + 20);
  ctx.fillText('HACK', HACK.x, SHEET.y + SHEET.h - 14);
  ctx.strokeStyle = '#31597a'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(HACK.x - 22, HACK.y - 16); ctx.lineTo(HACK.x + 22, HACK.y - 16);
  ctx.moveTo(HACK.x - 22, HACK.y + 16); ctx.lineTo(HACK.x + 22, HACK.y + 16); ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = 'rgba(90,150,190,.7)'; ctx.lineWidth = 2;
  roundRect(ctx, SHEET.x, SHEET.y, SHEET.w, SHEET.h, 18); ctx.stroke();
}

export function drawStone(ctx, s, counting) {
  ctx.save();
  ctx.shadowColor = 'rgba(20,50,80,.45)'; ctx.shadowBlur = 7; ctx.shadowOffsetY = 4;
  const body = ctx.createRadialGradient(s.x - 6, s.y - 7, 3, s.x, s.y, STONE_R + 2);
  body.addColorStop(0, '#9fb2bf'); body.addColorStop(0.55, '#5d707e'); body.addColorStop(1, '#33424e');
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.arc(s.x, s.y, STONE_R, 0, 7); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = 'rgba(15,30,45,.6)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(s.x, s.y, STONE_R - 1, 0, 7); ctx.stroke();
  ctx.beginPath(); ctx.arc(s.x, s.y, STONE_R - 5, 0, 7);
  ctx.strokeStyle = 'rgba(230,242,250,.35)'; ctx.stroke();
  // Coloured handle, rotated by spin
  const team = TEAM[s.team];
  ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.spin || 0);
  ctx.fillStyle = team.main;
  roundRect(ctx, -11, -4.5, 22, 9, 4.5); ctx.fill();
  ctx.fillStyle = team.light; roundRect(ctx, -11, -4.5, 22, 3.5, 2); ctx.fill();
  ctx.fillStyle = team.dark; ctx.beginPath(); ctx.arc(0, 0, 3.4, 0, 7); ctx.fill();
  ctx.restore();
  if (counting) {
    ctx.strokeStyle = '#ffdf6b'; ctx.lineWidth = 3;
    ctx.setLineDash([6, 5]);
    ctx.beginPath(); ctx.arc(s.x, s.y, STONE_R + 6, 0, 7); ctx.stroke();
    ctx.setLineDash([]);
  }
}

function drawBrushTrail(ctx, state) {
  for (const p of state.trail) {
    ctx.fillStyle = `rgba(255,255,255,${p.life * 0.75})`;
    ctx.beginPath(); ctx.arc(p.x, p.y, 3 + (1 - p.life) * 9, 0, 7); ctx.fill();
  }
  const moving = state.movingStone;
  if (moving && state.sweeping) {
    // Two brushes working the ice ahead of the stone
    for (const side of [-1, 1]) {
      const bx = moving.x + 34, by = moving.y + side * 22 + Math.sin(state.time / 45) * 7 * side;
      ctx.strokeStyle = '#7a4a21'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(bx + 26, by - side * 30); ctx.lineTo(bx, by); ctx.stroke();
      ctx.fillStyle = side < 0 ? '#c62f3b' : '#e0a51c';
      roundRect(ctx, bx - 7, by - 5, 16, 10, 3); ctx.fill();
    }
    ctx.fillStyle = '#123a56'; ctx.font = '700 17px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('SWEEP! SWEEP!', moving.x + 30, moving.y - 46);
  }
}

function drawAim(ctx, state) {
  if (state.phase !== 'aim') return;
  const { points, end } = predictPath(state.power, state.aimY, state.curl);
  ctx.fillStyle = 'rgba(198,47,59,.75)';
  points.forEach((p, i) => {
    ctx.globalAlpha = 0.25 + 0.65 * (i / Math.max(1, points.length));
    ctx.beginPath(); ctx.arc(p.x, p.y, 3.4, 0, 7); ctx.fill();
  });
  ctx.globalAlpha = 1;
  ctx.strokeStyle = '#c62f3b'; ctx.lineWidth = 2.5; ctx.setLineDash([5, 5]);
  ctx.beginPath(); ctx.arc(end.x, end.y, STONE_R + 3, 0, 7); ctx.stroke(); ctx.setLineDash([]);
  drawStone(ctx, { x: HACK.x, y: HACK.y, team: 'red', spin: state.curl * 0.8 }, false);
  // Broom target where the skip stands
  ctx.strokeStyle = '#7a4a21'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(state.aimY > HOUSE.y ? HOUSE.x + 60 : HOUSE.x + 60, state.aimY - 44);
  ctx.lineTo(HOUSE.x + 42, state.aimY); ctx.stroke();
  ctx.fillStyle = '#c62f3b'; roundRect(ctx, HOUSE.x + 34, state.aimY - 6, 18, 12, 3); ctx.fill();
}

function drawHud(ctx, state) {
  const x = 760, y = 18;
  ctx.fillStyle = 'rgba(6,24,40,.82)';
  roundRect(ctx, x, y, 484, 104, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(140,190,225,.5)'; ctx.stroke();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ff8a80'; ctx.font = '700 19px Georgia, serif';
  ctx.fillText(`RED  ${state.score.red}`, x + 22, y + 36);
  ctx.fillStyle = '#ffd968';
  ctx.fillText(`GOLD  ${state.score.gold}`, x + 150, y + 36);
  ctx.fillStyle = '#eaf4fb'; ctx.font = '700 19px Georgia, serif';
  ctx.fillText(`END ${Math.min(state.end, state.ends)} / ${state.ends}`, x + 292, y + 36);
  ctx.font = '16px Georgia, serif'; ctx.fillStyle = '#b9d4e6';
  const hammerTeam = state.hammer === 'red' ? 'RED 🔨 hammer' : 'GOLD 🔨 hammer';
  ctx.fillText(hammerTeam, x + 22, y + 66);
  const cur = scoreEnd(state.stones);
  ctx.fillText(cur.team ? `Counting: ${cur.team.toUpperCase()} +${cur.points}` : 'Counting: —', x + 200, y + 66);
  // Stones remaining as mini handles
  for (const [team, row] of [['red', 0], ['gold', 1]]) {
    for (let i = 0; i < state.stonesPerTeam; i++) {
      const used = i < state.thrown[team];
      ctx.fillStyle = used ? 'rgba(255,255,255,.14)' : TEAM[team].main;
      ctx.beginPath(); ctx.arc(x + 330 + i * 17, y + 58 + row * 18, 6, 0, 7); ctx.fill();
    }
  }
  ctx.font = 'italic 15px Georgia, serif'; ctx.fillStyle = '#dceef8';
  ctx.fillText(state.message, x + 22, y + 94);
}

function drawMeters(ctx, state) {
  if (state.phase !== 'aim') return;
  const x = 36, y = 96;
  ctx.fillStyle = 'rgba(6,24,40,.82)'; roundRect(ctx, x, y, 430, 44, 12); ctx.fill();
  ctx.font = '700 14px Georgia, serif'; ctx.textAlign = 'left'; ctx.fillStyle = '#eaf4fb';
  ctx.fillText(`POWER ${Math.round(state.power)}`, x + 14, y + 19);
  const grad = ctx.createLinearGradient(x + 110, 0, x + 300, 0);
  grad.addColorStop(0, '#57b06a'); grad.addColorStop(0.62, '#e0a51c'); grad.addColorStop(1, '#c62f3b');
  ctx.fillStyle = 'rgba(255,255,255,.18)'; roundRect(ctx, x + 110, y + 8, 190, 12, 6); ctx.fill();
  ctx.fillStyle = grad; roundRect(ctx, x + 110, y + 8, 190 * state.power / 100, 12, 6); ctx.fill();
  // Draw / guard / takeout zones
  ctx.fillStyle = '#b9d4e6'; ctx.font = '11px Georgia, serif';
  ctx.fillText('guard', x + 168, y + 36); ctx.fillText('draw', x + 222, y + 36); ctx.fillText('takeout', x + 262, y + 36);
  ctx.fillStyle = '#eaf4fb'; ctx.font = '700 14px Georgia, serif';
  ctx.fillText(`CURL ${state.curl < -0.05 ? '◀ in' : state.curl > 0.05 ? 'out ▶' : 'straight'}`, x + 316, y + 19);
  ctx.fillStyle = 'rgba(255,255,255,.18)'; roundRect(ctx, x + 316, y + 26, 96, 8, 4); ctx.fill();
  ctx.fillStyle = '#ffd968';
  ctx.beginPath(); ctx.arc(x + 364 + state.curl * 44, y + 30, 6, 0, 7); ctx.fill();
}

function drawPanel(ctx, state) {
  if (state.phase !== 'endScore' && state.phase !== 'gameOver') return;
  ctx.fillStyle = 'rgba(4,16,28,.72)'; ctx.fillRect(0, 0, 1280, 720);
  ctx.fillStyle = '#0d2c47'; roundRect(ctx, 340, 190, 600, 330, 20); ctx.fill();
  ctx.strokeStyle = '#e0a51c'; ctx.lineWidth = 3; ctx.stroke();
  ctx.textAlign = 'center'; ctx.fillStyle = '#f4e9d4';
  ctx.font = '700 40px Georgia, serif';
  ctx.fillText(state.phase === 'gameOver' ? 'MATCH RESULT' : `END ${state.end} COMPLETE`, 640, 262);
  ctx.font = '24px Georgia, serif'; ctx.fillStyle = '#dceef8';
  ctx.fillText(state.panelLine, 640, 312);
  // End-by-end scoreboard
  ctx.font = '700 19px Georgia, serif';
  ctx.fillStyle = '#ff8a80'; ctx.fillText('RED', 470, 366);
  ctx.fillStyle = '#ffd968'; ctx.fillText('GOLD', 470, 402);
  state.endScores.forEach((e, i) => {
    ctx.fillStyle = '#b9d4e6'; ctx.fillText(`E${i + 1}`, 545 + i * 62, 338);
    ctx.fillStyle = '#eaf4fb';
    ctx.fillText(String(e.red), 545 + i * 62, 366);
    ctx.fillText(String(e.gold), 545 + i * 62, 402);
  });
  ctx.font = '700 30px Georgia, serif'; ctx.fillStyle = '#f4e9d4';
  ctx.fillText(`RED ${state.score.red} — ${state.score.gold} GOLD`, 640, 452);
  ctx.font = 'italic 18px Georgia, serif'; ctx.fillStyle = '#b9d4e6';
  ctx.fillText(state.phase === 'gameOver' ? 'Press N or New match to play again' : 'Click or press Space for the next end', 640, 492);
}

export function render(ctx, state) {
  drawArena(ctx, state.time);
  drawSheet(ctx);
  drawBrushTrail(ctx, state);
  const cur = scoreEnd(state.stones);
  const countingSet = new Set();
  if (cur.team) {
    const sorted = state.stones
      .map(s => ({ s, d: Math.hypot(s.x - HOUSE.x, s.y - HOUSE.y) }))
      .filter(o => o.d <= HOUSE.r[0] + STONE_R).sort((a, b) => a.d - b.d);
    for (const o of sorted) { if (o.s.team !== cur.team) break; countingSet.add(o.s); }
  }
  for (const s of state.stones) drawStone(ctx, s, countingSet.has(s));
  drawAim(ctx, state);
  drawHud(ctx, state);
  drawMeters(ctx, state);
  drawPanel(ctx, state);
}
