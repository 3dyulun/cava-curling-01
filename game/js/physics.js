// physics.js — curling stone physics: friction, curl, sweeping,
// elastic stone collisions and end scoring. Pure logic, no rendering.

export const SHEET = {
  width: 15,          // ice sheet width in world units
  length: 40,         // ice sheet length, z from -23 to 17
  centerZ: -3,
  houseZ: -14.5,      // centre of the house (the button)
  houseRadius: 5.2,   // outer ring of the house
  hackZ: 12.5,        // delivery hack where stones are thrown from
  stoneRadius: 0.7,
};

export function stoneSpeed(stone) {
  return Math.hypot(stone.vx, stone.vz);
}

export function anyStoneMoving(stones) {
  return stones.some((s) => !s.out && stoneSpeed(s) > 0.06);
}

// Curl: a rotating stone curves sideways, stronger as it slows down.
export function curlAcceleration(stone, speed) {
  if (speed < 0.15) return 0;
  const grip = Math.min(1, speed / 5) * (1.25 - Math.min(1, speed / 9));
  return 0.34 * stone.spin * grip;
}

// Sweeping warms the ice in front of the stone: less friction, less curl,
// so the stone travels farther and straighter.
export function frictionFor(stone, sweeping) {
  return sweeping ? 0.72 : 1.28;
}

export function stepStonePhysics(stones, dt, options = {}) {
  const { sweeping = false, sweepTeam = 'cat', onImpact = null } = options;
  for (const stone of stones) {
    if (stone.out) continue;
    const speed = stoneSpeed(stone);
    if (speed <= 0.02) { stone.vx = 0; stone.vz = 0; continue; }
    const isSwept = sweeping && stone.team === sweepTeam;
    stone.vx += curlAcceleration(stone, speed) * (isSwept ? 0.45 : 1) * dt;
    const drop = Math.max(0, speed - frictionFor(stone, isSwept) * dt);
    stone.vx *= drop / speed;
    stone.vz *= drop / speed;
    stone.x += stone.vx * dt;
    stone.z += stone.vz * dt;
    stone.rotation += stone.spin * dt * 1.5;
    if (Math.abs(stone.x) > SHEET.width / 2 + 0.5 || stone.z < SHEET.houseZ - 9.5) {
      stone.out = true;
      stone.vx = 0; stone.vz = 0;
    }
  }
  resolveStoneCollisions(stones, onImpact);
}

// Equal-mass elastic collisions with a little energy loss. onImpact may
// return true to take over the response (the smash stone blast).
export function resolveStoneCollisions(stones, onImpact = null) {
  const minDist = SHEET.stoneRadius * 2;
  for (let i = 0; i < stones.length; i++) {
    for (let j = i + 1; j < stones.length; j++) {
      const a = stones[i], b = stones[j];
      if (a.out || b.out) continue;
      const dx = b.x - a.x, dz = b.z - a.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 0.001 || dist >= minDist) continue;
      const nx = dx / dist, nz = dz / dist;
      const overlap = (minDist - dist) / 2;
      a.x -= nx * overlap; a.z -= nz * overlap;
      b.x += nx * overlap; b.z += nz * overlap;
      const rel = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz;
      if (rel <= 0) continue;
      if (onImpact && onImpact(a, b, rel, nx, nz)) continue;
      const impulse = rel * 0.94;
      a.vx -= impulse * nx; a.vz -= impulse * nz;
      b.vx += impulse * nx; b.vz += impulse * nz;
    }
  }
}

export function distanceToButton(stone) {
  return Math.hypot(stone.x, stone.z - SHEET.houseZ);
}

// Only the team with the closest stone scores, one point per stone that
// sits closer than the opponent's best stone inside the house.
export function scoreEndPoints(stones) {
  const inHouse = stones
    .filter((s) => !s.out)
    .map((s) => ({ team: s.team, dist: distanceToButton(s) }))
    .filter((s) => s.dist < SHEET.houseRadius + SHEET.stoneRadius * 0.4)
    .sort((a, b) => a.dist - b.dist);
  if (!inHouse.length) return { winner: null, points: 0, counting: [] };
  const winner = inHouse[0].team;
  const counting = [];
  for (const s of inHouse) {
    if (s.team !== winner) break;
    counting.push(s);
  }
  return { winner, points: counting.length, counting };
}
