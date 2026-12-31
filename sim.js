const GRID_W = 240;
const GRID_H = 160;

const EMPTY = 0;
const SAND = 1;
const WATER = 2;
const STONE = 3;

const ELEMENTS = [
  { id: SAND, name: 'sand', key: '1', rgb: [222, 188, 108] },
  { id: WATER, name: 'water', key: '2', rgb: [56, 134, 214] },
  { id: STONE, name: 'stone', key: '3', rgb: [122, 126, 132] },
  { id: EMPTY, name: 'erase', key: '0', rgb: [18, 18, 18] }
];

const grid = new Uint8Array(GRID_W * GRID_H);
const life = new Uint8Array(GRID_W * GRID_H);
const shade = new Uint8Array(GRID_W * GRID_H);
const updated = new Uint8Array(GRID_W * GRID_H);

let tickCount = 0;

function idx(x, y) {
  return y * GRID_W + x;
}

function inBounds(x, y) {
  return x >= 0 && x < GRID_W && y >= 0 && y < GRID_H;
}

function setCell(x, y, type) {
  if (!inBounds(x, y)) return;
  const i = idx(x, y);
  grid[i] = type;
  shade[i] = (Math.random() * 28) | 0;
  life[i] = 0;
}

function clearGrid() {
  grid.fill(0);
  life.fill(0);
  shade.fill(0);
}

function fillTestBox() {
  for (let y = 20; y < 50; y++) {
    for (let x = 90; x < 150; x++) {
      setCell(x, y, SAND);
    }
  }
}

function swapCells(i1, i2) {
  const t = grid[i1];
  grid[i1] = grid[i2];
  grid[i2] = t;

  const l = life[i1];
  life[i1] = life[i2];
  life[i2] = l;

  const s = shade[i1];
  shade[i1] = shade[i2];
  shade[i2] = s;

  updated[i1] = 1;
  updated[i2] = 1;
}

function isLiquid(t) {
  return t === WATER;
}

function paintCircle(cx, cy, radius, type) {
  const r2 = radius * radius;
  for (let dy = -radius; dy <= radius; dy++) {
    for (let dx = -radius; dx <= radius; dx++) {
      if (dx * dx + dy * dy > r2) continue;
      const x = cx + dx;
      const y = cy + dy;
      if (!inBounds(x, y)) continue;
      if (type === EMPTY) {
        setCell(x, y, EMPTY);
        continue;
      }
      if (type === SAND || type === WATER || type === OIL || type === ACID || type === FIRE || type === SMOKE) {
        if (radius > 1 && Math.random() < 0.35) continue;
      }
      if (grid[idx(x, y)] === EMPTY || type === FIRE) {
        setCell(x, y, type);
      }
    }
  }
}

function countParticles() {
  let n = 0;
  for (let i = 0; i < grid.length; i++) {
    if (grid[i] !== EMPTY) n++;
  }
  return n;
}

function stepSim() {
  tickCount++;
  updated.fill(0);

  for (let y = GRID_H - 1; y >= 0; y--) {
    const flip = (tickCount + y) & 1;
    for (let k = 0; k < GRID_W; k++) {
      const x = flip ? (GRID_W - 1 - k) : k;
      const i = idx(x, y);
      if (updated[i]) continue;

      const t = grid[i];
      if (t === EMPTY || t === STONE) continue;

      if (t === SAND) {
        if (y + 1 < GRID_H) {
          const below = idx(x, y + 1);
          if (grid[below] === EMPTY || isLiquid(grid[below])) {
            swapCells(i, below);
            continue;
          }
          const dir = Math.random() < 0.5 ? -1 : 1;
          const x1 = x + dir;
          const x2 = x - dir;
          if (inBounds(x1, y + 1)) {
            const d1 = idx(x1, y + 1);
            if (grid[d1] === EMPTY || isLiquid(grid[d1])) {
              swapCells(i, d1);
              continue;
            }
          }
          if (inBounds(x2, y + 1)) {
            const d2 = idx(x2, y + 1);
            if (grid[d2] === EMPTY || isLiquid(grid[d2])) {
              swapCells(i, d2);
              continue;
            }
          }
        }
      } else if (t === WATER) {
        if (y + 1 < GRID_H) {
          const below = idx(x, y + 1);
          if (grid[below] === EMPTY) {
            swapCells(i, below);
            continue;
          }
          const dir = Math.random() < 0.5 ? -1 : 1;
          const x1 = x + dir;
          const x2 = x - dir;
          if (inBounds(x1, y + 1)) {
            const d1 = idx(x1, y + 1);
            if (grid[d1] === EMPTY) {
              swapCells(i, d1);
              continue;
            }
          }
          if (inBounds(x2, y + 1)) {
            const d2 = idx(x2, y + 1);
            if (grid[d2] === EMPTY) {
              swapCells(i, d2);
              continue;
            }
          }
        }

        const dir = Math.random() < 0.5 ? -1 : 1;
        const spread = 4;
        let moved = false;
        for (let step = 1; step <= spread; step++) {
          const nx = x + dir * step;
          if (!inBounds(nx, y)) break;
          const ni = idx(nx, y);
          if (grid[ni] === EMPTY) {
            swapCells(i, ni);
            moved = true;
            break;
          }
          if (grid[ni] !== t) break;
        }
        if (!moved) {
          for (let step = 1; step <= spread; step++) {
            const nx = x - dir * step;
            if (!inBounds(nx, y)) break;
            const ni = idx(nx, y);
            if (grid[ni] === EMPTY) {
              swapCells(i, ni);
              break;
            }
            if (grid[ni] !== t) break;
          }
        }
      }
    }
  }
}