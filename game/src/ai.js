// The rival skip: reads the house, picks draw / guard / takeout, throws with human error.
import { HOUSE, HACK, scoreEnd } from './physics.js';

const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;

export function planAiShot(state) {
  const mine = state.stones.filter(s => s.team === 'gold');
  const theirs = state.stones.filter(s => s.team === 'red');
  const current = scoreEnd(state.stones);
  const stonesLeft = state.stonesPerTeam - state.thrown.gold;
  const bestRed = theirs
    .map(s => ({ s, d: Math.hypot(s.x - HOUSE.x, s.y - HOUSE.y) }))
    .sort((a, b) => a.d - b.d)[0];

  let plan;
  if (current.team === 'red' && bestRed && bestRed.d < 120 && stonesLeft <= 4) {
    plan = { kind: 'takeout', aimY: bestRed.s.y, power: 88, curl: bestRed.s.y > HOUSE.y ? -0.35 : 0.35,
      call: 'Takeout called — clear the red counter.' };
  } else if (current.team === 'gold' && stonesLeft <= 2 && state.score.gold >= state.score.red) {
    plan = { kind: 'guard', aimY: HOUSE.y + (Math.random() < 0.5 ? -70 : 70), power: 47, curl: 0.3,
      call: 'Guard out front to protect the count.' };
  } else if (mine.length && current.team === 'gold') {
    plan = { kind: 'draw', aimY: HOUSE.y + gauss() * 90, power: 63, curl: gauss() * 0.7,
      call: 'Draw to the wings, build the end.' };
  } else {
    plan = { kind: 'draw', aimY: HOUSE.y + gauss() * 46, power: 62.5, curl: gauss() * 0.8,
      call: 'Draw to the button.' };
  }
  // Human error, tighter when the end is on the line.
  const pressure = stonesLeft <= 2 ? 0.55 : 1;
  plan.power += gauss() * 2.6 * pressure;
  plan.aimY += gauss() * 26 * pressure;
  plan.curl = Math.max(-1, Math.min(1, plan.curl + gauss() * 0.18));
  plan.fromX = HACK.x;
  return plan;
}

export function shotLabel(kind) {
  return { draw: 'Draw', guard: 'Guard', takeout: 'Takeout' }[kind] || 'Draw';
}
