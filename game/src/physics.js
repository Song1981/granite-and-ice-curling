// Ice physics: friction, curl, sweeping and stone collisions.
export const SHEET = { x: 36, y: 148, w: 1208, h: 506 };
export const HACK = { x: 118, y: 401 };
export const HOUSE = { x: 1032, y: 401, r: [152, 104, 58, 24] };
export const HOG_X = 742;
export const STONE_R = 17;

export function launchVelocity(power, aimY) {
  const speed = 138 + power * 4.25;
  const dy = (aimY - HACK.y) / 900;
  const len = Math.hypot(1, dy);
  return { vx: speed / len, vy: (speed * dy) / len };
}

export function stepStone(stone, dt, sweeping) {
  const speed = Math.hypot(stone.vx, stone.vy);
  if (speed <= 0) return;
  // Curl grows as the stone slows: the classic late break.
  const curlAccel = stone.curl * (10 + 26 * Math.max(0, 1 - speed / 420)) * (sweeping ? 0.35 : 1);
  const px = -stone.vy / speed, py = stone.vx / speed;
  stone.vx += px * curlAccel * dt;
  stone.vy += py * curlAccel * dt;
  const friction = sweeping ? 46 : 86;
  const next = Math.max(0, Math.hypot(stone.vx, stone.vy) - friction * dt);
  const scale = next / Math.hypot(stone.vx, stone.vy);
  stone.vx *= scale; stone.vy *= scale;
  stone.x += stone.vx * dt;
  stone.y += stone.vy * dt;
  stone.spin += stone.curl * dt * (2 + speed / 90);
}

export function collide(a, b) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const dist = Math.hypot(dx, dy), min = STONE_R * 2;
  if (dist === 0 || dist >= min) return false;
  const nx = dx / dist, ny = dy / dist;
  const overlap = (min - dist) / 2;
  a.x -= nx * overlap; a.y -= ny * overlap;
  b.x += nx * overlap; b.y += ny * overlap;
  const rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
  if (rel <= 0) return true;
  const restitution = 0.92;
  const impulse = ((1 + restitution) / 2) * rel;
  a.vx -= impulse * nx; a.vy -= impulse * ny;
  b.vx += impulse * nx; b.vy += impulse * ny;
  a.touched = b.touched = true;
  return true;
}

export function outOfPlay(stone) {
  return stone.y < SHEET.y + 6 || stone.y > SHEET.y + SHEET.h - 6 ||
    stone.x > SHEET.x + SHEET.w - 4 || stone.x < SHEET.x + 4;
}

export function speedOf(stone) { return Math.hypot(stone.vx, stone.vy); }

export function predictPath(power, aimY, curl) {
  const v = launchVelocity(power, aimY);
  const ghost = { x: HACK.x, y: HACK.y, vx: v.vx, vy: v.vy, curl, spin: 0 };
  const points = [];
  for (let i = 0; i < 520 && speedOf(ghost) > 4; i++) {
    stepStone(ghost, 1 / 60, false);
    if (i % 7 === 0) points.push({ x: ghost.x, y: ghost.y });
    if (outOfPlay(ghost)) break;
  }
  return { points, end: { x: ghost.x, y: ghost.y } };
}

export function scoreEnd(stones) {
  const inHouse = stones
    .map(s => ({ team: s.team, d: Math.hypot(s.x - HOUSE.x, s.y - HOUSE.y) }))
    .filter(s => s.d <= HOUSE.r[0] + STONE_R)
    .sort((a, b) => a.d - b.d);
  if (!inHouse.length) return { team: null, points: 0, counting: [] };
  const winner = inHouse[0].team;
  const counting = [];
  for (const s of inHouse) {
    if (s.team !== winner) break;
    counting.push(s);
  }
  return { team: winner, points: counting.length, counting };
}
