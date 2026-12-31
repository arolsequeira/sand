const GRID_W = 240;
const GRID_H = 160;

const EMPTY = 0;
const SAND = 1;
const WATER = 2;
const STONE = 3;
const WOOD = 4;
const FIRE = 5;
const SMOKE = 6;
const OIL = 7;
const PLANT = 8;
const ACID = 9;

const ELEMENTS = [
  { id: SAND, name: 'sand', key: '1', rgb: [222, 188, 108] },
  { id: WATER, name: 'water', key: '2', rgb: [56, 134, 214] },
  { id: STONE, name: 'stone', key: '3', rgb: [122, 126, 132] },
  { id: WOOD, name: 'wood', key: '4', rgb: [130, 82, 46] },
  { id: FIRE, name: 'fire', key: '5', rgb: [242, 98, 34] },
  { id: SMOKE, name: 'smoke', key: '6', rgb: [108, 108, 114] },
  { id: OIL, name: 'oil', key: '7', rgb: [72, 58, 44] },
  { id: PLANT, name: 'plant', key: '8', rgb: [64, 158, 72] },
  { id: ACID, name: 'acid', key: '9', rgb: [148, 224, 52] },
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
  if (type === FIRE) {
    life[i] = 18 + ((Math.random() * 26) | 0);
  } else if (type === SMOKE) {
    life[i] = 35 + ((Math.random() * 45) | 0);
  } else {
    life[i] = 0;
  }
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
  return t === WATER || t === OIL || t === ACID;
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
      if (t === EMPTY || t === STONE || t === WOOD) continue;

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
      } else if (t === WATER || t === OIL || t === ACID) {
        if (t === ACID) {
          const dirs = [[0, 1], [1, 0], [-1, 0], [0, -1]];
          let dissolved = false;
          for (let d = 0; d < dirs.length; d++) {
            const nx = x + dirs[d][0];
            const ny = y + dirs[d][1];
            if (!inBounds(nx, ny)) continue;
            const ni = idx(nx, ny);
            const nt = grid[ni];
            if ((nt === SAND || nt === STONE || nt === WOOD || nt === PLANT) && Math.random() < 0.14) {
              setCell(nx, ny, Math.random() < 0.35 ? SMOKE : EMPTY);
              if (Math.random() < 0.45) {
                setCell(x, y, EMPTY);
                dissolved = true;
                break;
              }
            }
          }
          if (dissolved) continue;
        }

        if (y + 1 < GRID_H) {
          const below = idx(x, y + 1);
          if (grid[below] === EMPTY || (t === WATER && grid[below] === OIL)) {
            swapCells(i, below);
            continue;
          }
          const dir = Math.random() < 0.5 ? -1 : 1;
          const x1 = x + dir;
          const x2 = x - dir;
          if (inBounds(x1, y + 1)) {
            const d1 = idx(x1, y + 1);
            if (grid[d1] === EMPTY || (t === WATER && grid[d1] === OIL)) {
              swapCells(i, d1);
              continue;
            }
          }
          if (inBounds(x2, y + 1)) {
            const d2 = idx(x2, y + 1);
            if (grid[d2] === EMPTY || (t === WATER && grid[d2] === OIL)) {
              swapCells(i, d2);
              continue;
            }
          }
        }

        const dir = Math.random() < 0.5 ? -1 : 1;
        const spread = t === OIL ? 2 : 4;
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
      } else if (t === PLANT) {
        if (Math.random() < 0.04) {
          const dirs = [[0, -1], [1, 0], [-1, 0], [0, 1]];
          let wet = false;
          let waterIdx = -1;
          for (let d = 0; d < dirs.length; d++) {
            const nx = x + dirs[d][0];
            const ny = y + dirs[d][1];
            if (!inBounds(nx, ny)) continue;
            const ni = idx(nx, ny);
            if (grid[ni] === WATER) {
              wet = true;
              waterIdx = ni;
              break;
            }
          }
          if (wet) {
            const gx = x + (((Math.random() * 3) | 0) - 1);
            const gy = y + (Math.random() < 0.7 ? -1 : 0);
            if (inBounds(gx, gy) && grid[idx(gx, gy)] === EMPTY) {
              setCell(gx, gy, PLANT);
              if (Math.random() < 0.55) {
                grid[waterIdx] = EMPTY;
                life[waterIdx] = 0;
              }
            }
          }
        }
      } else if (t === FIRE) {
        if (life[i] <= 1) {
          setCell(x, y, Math.random() < 0.35 ? SMOKE : EMPTY);
          continue;
        }
        life[i]--;

        const dirs = [[0, -1], [1, 0], [-1, 0], [0, 1]];
        let putOut = false;
        for (let d = 0; d < dirs.length; d++) {
          const nx = x + dirs[d][0];
          const ny = y + dirs[d][1];
          if (!inBounds(nx, ny)) continue;
          const ni = idx(nx, ny);
          const nt = grid[ni];
          if (nt === WATER) {
            setCell(x, y, SMOKE);
            if (Math.random() < 0.3) setCell(nx, ny, SMOKE);
            putOut = true;
            break;
          }
          if (nt === WOOD || nt === OIL || nt === PLANT) {
            const chance = nt === OIL ? 0.45 : (nt === PLANT ? 0.16 : 0.07);
            if (Math.random() < chance) {
              setCell(nx, ny, FIRE);
              life[ni] = 28 + ((Math.random() * 32) | 0);
            }
          }
        }
        if (putOut) continue;

        if (y > 0 && Math.random() < 0.45) {
          const nx = x + (((Math.random() * 3) | 0) - 1);
          const ny = y - 1;
          if (inBounds(nx, ny) && grid[idx(nx, ny)] === EMPTY) {
            swapCells(i, idx(nx, ny));
          }
        }
      } else if (t === SMOKE) {
        if (life[i] <= 1) {
          setCell(x, y, EMPTY);
          continue;
        }
        life[i]--;
        if (y === 0) {
          if (Math.random() < 0.2) setCell(x, y, EMPTY);
          continue;
        }
        const nx = x + (((Math.random() * 3) | 0) - 1);
        const ny = y - 1;
        if (inBounds(nx, ny) && grid[idx(nx, ny)] === EMPTY) {
          swapCells(i, idx(nx, ny));
        } else if (Math.random() < 0.5) {
          const sx = x + (Math.random() < 0.5 ? -1 : 1);
          if (inBounds(sx, y) && grid[idx(sx, y)] === EMPTY) {
            swapCells(i, idx(sx, y));
          }
        }
      }
    }
  }
}