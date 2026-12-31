const canvas = document.getElementById('sim');
const ctx = canvas.getContext('2d');
const elementsBar = document.getElementById('elements');
const clearBtn = document.getElementById('clear-btn');
const statusLeft = document.getElementById('status-left');

const imgData = ctx.createImageData(GRID_W, GRID_H);
const pixels = imgData.data;

const COLOR_MAP = {};
for (let i = 0; i < ELEMENTS.length; i++) {
  COLOR_MAP[ELEMENTS[i].id] = ELEMENTS[i].rgb;
}

let currentEl = SAND;
let brushSize = 4;
let paused = false;
let drawing = false;
let lastPos = null;
let hoverPos = null;
let frameCount = 0;
const cachedRect = canvas.getBoundingClientRect();

function buildElementButtons() {
  elementsBar.innerHTML = '';
  for (let i = 0; i < ELEMENTS.length; i++) {
    const el = ELEMENTS[i];
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'el-btn' + (el.id === currentEl ? ' active' : '');
    btn.dataset.id = String(el.id);

    btn.style.setProperty('--el-col', 'rgb(' + el.rgb[0] + ',' + el.rgb[1] + ',' + el.rgb[2] + ')');

    const key = document.createElement('span');
    key.className = 'el-key';
    key.textContent = el.key;

    const label = document.createElement('span');
    label.textContent = el.name;

    btn.appendChild(key);
    btn.appendChild(label);
    btn.onclick = () => selectElement(el.id);
    elementsBar.appendChild(btn);
  }
}

function selectElement(id) {
  currentEl = id;
  console.log('select', id);
  const btns = elementsBar.querySelectorAll('.el-btn');
  for (let i = 0; i < btns.length; i++) {
    btns[i].classList.toggle('active', Number(btns[i].dataset.id) === id);
  }
  updateStatus();
}

function updateStatus() {
  let name = 'sand';
  for (let i = 0; i < ELEMENTS.length; i++) {
    if (ELEMENTS[i].id === currentEl) {
      name = ELEMENTS[i].name;
      break;
    }
  }
  const state = paused ? ' (paused)' : '';
  statusLeft.textContent = name + ' | ' + countParticles() + ' particles' + state;
}

function canvasPos(clientX, clientY) {
  const x = Math.floor(((clientX - cachedRect.left) / cachedRect.width) * GRID_W);
  const y = Math.floor(((clientY - cachedRect.top) / cachedRect.height) * GRID_H);
  return {
    x: Math.max(0, Math.min(GRID_W - 1, x)),
    y: Math.max(0, Math.min(GRID_H - 1, y))
  };
}

function startDraw(clientX, clientY) {
  drawing = true;
  const pos = canvasPos(clientX, clientY);
  hoverPos = pos;
  lastPos = pos;
  paintCircle(pos.x, pos.y, brushSize, currentEl);
}

function moveDraw(clientX, clientY) {
  const pos = canvasPos(clientX, clientY);
  hoverPos = pos;
  if (!drawing) return;
  paintCircle(pos.x, pos.y, brushSize, currentEl);
  lastPos = pos;
}

function stopDraw() {
  drawing = false;
  lastPos = null;
}

canvas.addEventListener('mousedown', (e) => {
  if (e.button !== 0) return;
  startDraw(e.clientX, e.clientY);
});

window.addEventListener('mousemove', (e) => {
  if (drawing) {
    moveDraw(e.clientX, e.clientY);
  }
});

window.addEventListener('mouseup', stopDraw);

canvas.addEventListener('touchstart', (e) => {
  e.preventDefault();
  const t = e.touches[0];
  if (t) startDraw(t.clientX, t.clientY);
});

canvas.addEventListener('touchmove', (e) => {
  e.preventDefault();
  const t = e.touches[0];
  if (t) moveDraw(t.clientX, t.clientY);
});

canvas.addEventListener('touchend', () => {
  stopDraw();
  hoverPos = null;
});

clearBtn.onclick = () => {
  console.log('clear grid');
  clearGrid();
  updateStatus();
};

function render() {
  for (let i = 0; i < grid.length; i++) {
    const t = grid[i];
    const p = i * 4;
    if (t === EMPTY) {
      pixels[p] = 13;
      pixels[p + 1] = 13;
      pixels[p + 2] = 13;
      pixels[p + 3] = 255;
      continue;
    }
    const base = COLOR_MAP[t];
    pixels[p] = base[0];
    pixels[p + 1] = base[1];
    pixels[p + 2] = base[2];
    pixels[p + 3] = 255;
  }
  ctx.putImageData(imgData, 0, 0);
}

function loop() {
  if (!paused) {
    if (drawing && lastPos) {
      paintCircle(lastPos.x, lastPos.y, brushSize, currentEl);
    }
    stepSim();
  }
  render();
  frameCount++;
  if (frameCount % 12 === 0) {
    updateStatus();
  }
  requestAnimationFrame(loop);
}

buildElementButtons();
fillTestBox();
updateStatus();
requestAnimationFrame(loop);