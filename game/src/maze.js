// Maze generation and pathfinding for Lumen Labyrinth.
// Pure functions, no DOM: a seeded recursive-backtracker labyrinth plus
// breadth-first search for hints, click-to-walk and coin placement.

/** Deterministic PRNG (mulberry32) so a seed always builds the same maze. */
export function rng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Hash any string (for example a date) into a 32-bit seed. */
export function seedFrom(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export const DIRS = {
  up: { dx: 0, dy: -1, wall: 'N', opposite: 'S' },
  down: { dx: 0, dy: 1, wall: 'S', opposite: 'N' },
  left: { dx: -1, dy: 0, wall: 'W', opposite: 'E' },
  right: { dx: 1, dy: 0, wall: 'E', opposite: 'W' },
};

/**
 * Generate a cols x rows maze. Each cell tracks its four walls; the
 * backtracker carves a perfect maze (exactly one route between cells),
 * then a few extra walls are knocked down to make loops worth exploring.
 */
export function generateMaze(cols, rows, seed) {
  const rand = rng(seed);
  const cells = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      cells.push({ x, y, walls: { N: true, S: true, E: true, W: true }, seen: false });
    }
  }
  const at = (x, y) => (x < 0 || y < 0 || x >= cols || y >= rows ? null : cells[y * cols + x]);
  const stack = [at(0, 0)];
  stack[0].seen = true;
  while (stack.length) {
    const cur = stack[stack.length - 1];
    const options = Object.values(DIRS)
      .map((d) => ({ d, cell: at(cur.x + d.dx, cur.y + d.dy) }))
      .filter((o) => o.cell && !o.cell.seen);
    if (!options.length) { stack.pop(); continue; }
    const { d, cell } = options[Math.floor(rand() * options.length)];
    cur.walls[d.wall] = false;
    cell.walls[d.opposite] = false;
    cell.seen = true;
    stack.push(cell);
  }
  // Knock down ~6% of interior walls so the labyrinth has loops and shortcuts.
  for (const cell of cells) {
    for (const d of [DIRS.right, DIRS.down]) {
      const n = at(cell.x + d.dx, cell.y + d.dy);
      if (n && cell.walls[d.wall] && rand() < 0.06) {
        cell.walls[d.wall] = false;
        n.walls[d.opposite] = false;
      }
    }
    cell.seen = false;
  }
  return { cols, rows, cells, at };
}

/** Can the player step from (x, y) in direction `dir`? Gates need a key. */
export function canMove(maze, x, y, dir, gates, keys) {
  const cell = maze.at(x, y);
  const d = DIRS[dir];
  if (!cell || cell.walls[d.wall]) return false;
  const nx = x + d.dx, ny = y + d.dy;
  if (!maze.at(nx, ny)) return false;
  const gate = gates.get(gateKey(x, y, nx, ny));
  return !gate || gate.open || keys > 0;
}

export function gateKey(x1, y1, x2, y2) {
  return x1 < x2 || (x1 === x2 && y1 < y2) ? `${x1},${y1}-${x2},${y2}` : `${x2},${y2}-${x1},${y1}`;
}

/**
 * Breadth-first shortest path from start to goal.
 * Returns a list of {x, y} steps (excluding start), or null if unreachable.
 * Locked gates count as passable only when `keys` > 0.
 */
export function findPath(maze, start, goal, gates = new Map(), keys = 0) {
  const key = (x, y) => y * maze.cols + x;
  const prev = new Map([[key(start.x, start.y), null]]);
  const queue = [start];
  while (queue.length) {
    const cur = queue.shift();
    if (cur.x === goal.x && cur.y === goal.y) {
      const path = [];
      let k = key(cur.x, cur.y);
      while (prev.get(k)) { path.unshift(prev.get(k).cell); k = prev.get(k).from; }
      return path;
    }
    for (const dir of Object.keys(DIRS)) {
      if (!canMove(maze, cur.x, cur.y, dir, gates, keys)) continue;
      const d = DIRS[dir];
      const nx = cur.x + d.dx, ny = cur.y + d.dy;
      if (prev.has(key(nx, ny))) continue;
      prev.set(key(nx, ny), { from: key(cur.x, cur.y), cell: { x: nx, y: ny } });
      queue.push({ x: nx, y: ny });
    }
  }
  return null;
}

/** Distance (in steps) from start to every reachable cell, for placing loot. */
export function distances(maze, start) {
  const dist = new Map([[`${start.x},${start.y}`, 0]]);
  const queue = [start];
  while (queue.length) {
    const cur = queue.shift();
    const d0 = dist.get(`${cur.x},${cur.y}`);
    for (const dir of Object.keys(DIRS)) {
      if (!canMove(maze, cur.x, cur.y, dir, new Map(), 0)) continue;
      const d = DIRS[dir];
      const nx = cur.x + d.dx, ny = cur.y + d.dy;
      if (dist.has(`${nx},${ny}`)) continue;
      dist.set(`${nx},${ny}`, d0 + 1);
      queue.push({ x: nx, y: ny });
    }
  }
  return dist;
}
