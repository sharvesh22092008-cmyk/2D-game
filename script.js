"use strict";

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
const levelName = document.getElementById("levelName");
const moveCount = document.getElementById("moveCount");
const resetButton = document.getElementById("resetButton");
const nextButton = document.getElementById("nextButton");
const winBanner = document.getElementById("winBanner");
const mainMenu = document.getElementById("mainMenu");
const gameLayout = document.getElementById("gameLayout");
const startButton = document.getElementById("startButton");
const menuButton = document.getElementById("menuButton");
const instructionsButton = document.getElementById("instructionsButton");
const instructionsModal = document.getElementById("instructionsModal");
const closeInstructions = document.getElementById("closeInstructions");
const levelCards = document.querySelectorAll(".level-card");

const LEVELS = [
  {
    name: "Calibration 01",
    grid: 5,
    source: { x: 0, y: 2, direction: "right" },
    receiver: { x: 4, y: 4 },
    mirrors: [
      { x: 2, y: 2, rotation: 1, target: 1 },
      { x: 2, y: 4, rotation: 1, target: 1 }
    ],
    fixed: [{ x: 4, y: 0, type: "wall" }, { x: 0, y: 4, type: "wall" }]
  },
  {
    name: "Calibration 02",
    grid: 6,
    source: { x: 0, y: 5, direction: "right" },
    receiver: { x: 5, y: 0 },
    mirrors: [
      { x: 2, y: 5, rotation: 1, target: 0 },
      { x: 2, y: 2, rotation: 1, target: 0 },
      { x: 5, y: 2, rotation: 1, target: 0 }
    ],
    fixed: [
      { x: 1, y: 1, type: "wall" },
      { x: 4, y: 4, type: "wall" },
      { x: 4, y: 0, type: "wall" }
    ]
  },
  {
    name: "Calibration 03",
    grid: 7,
    source: { x: 0, y: 6, direction: "right" },
    receiver: { x: 6, y: 0 },
    mirrors: [
      { x: 2, y: 6, rotation: 1, target: 0 },
      { x: 2, y: 3, rotation: 1, target: 0 },
      { x: 4, y: 3, rotation: 1, target: 0 },
      { x: 4, y: 0, rotation: 1, target: 0 }
    ],
    fixed: [
      { x: 1, y: 2, type: "wall" },
      { x: 5, y: 5, type: "wall" },
      { x: 6, y: 4, type: "wall" }
    ]
  }
];

let levelIndex = 0;
let moves = 0;
let won = false;
let beamPoints = [];

function cloneLevel(level) {
  return JSON.parse(JSON.stringify(level));
}

let level = cloneLevel(LEVELS[levelIndex]);

function getCellSize() {
  return canvas.width / level.grid;
}

function getCellCenter(x, y) {
  const size = getCellSize();
  return { x: x * size + size / 2, y: y * size + size / 2 };
}

function directionAfterMirror(direction, rotation) {
  const directions = ["up", "right", "down", "left"];
  const index = directions.indexOf(direction);
  if (rotation === 0) {
    // / mirror: up<->right, down<->left
    return { up: "right", right: "up", down: "left", left: "down" }[direction];
  }
  // \ mirror: up<->left, down<->right
  return { up: "left", left: "up", down: "right", right: "down" }[direction];
}

function calculateBeam() {
  const points = [];
  let x = level.source.x;
  let y = level.source.y;
  let direction = level.source.direction;
  const visited = new Set();

  for (let step = 0; step < level.grid * level.grid * 2; step += 1) {
    const center = getCellCenter(x, y);
    points.push(center);

    if (x === level.receiver.x && y === level.receiver.y) break;

    const mirror = level.mirrors.find(item => item.x === x && item.y === y);
    if (mirror) direction = directionAfterMirror(direction, mirror.rotation);

    if (direction === "right") x += 1;
    if (direction === "left") x -= 1;
    if (direction === "down") y += 1;
    if (direction === "up") y -= 1;

    if (x < 0 || x >= level.grid || y < 0 || y >= level.grid) {
      points.push(getCellCenter(
        Math.max(0, Math.min(level.grid - 1, x)),
        Math.max(0, Math.min(level.grid - 1, y))
      ));
      break;
    }

    const key = `${x},${y},${direction}`;
    if (visited.has(key)) break;
    visited.add(key);
  }

  beamPoints = points;
  won = points.some(point => {
    const size = getCellSize();
    const gx = Math.round((point.x - size / 2) / size);
    const gy = Math.round((point.y - size / 2) / size);
    return gx === level.receiver.x && gy === level.receiver.y;
  });
  winBanner.hidden = !won;
  if (won) moveCount.textContent = `${moves} MOVES // OPEN`;
  else moveCount.textContent = `${moves} MOVES`;
}

function drawGrid() {
  const size = getCellSize();

  ctx.fillStyle = "#c7bea5";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = "rgba(27, 26, 22, 0.22)";
  ctx.lineWidth = 1;
  for (let i = 0; i <= level.grid; i += 1) {
    ctx.beginPath();
    ctx.moveTo(i * size, 0);
    ctx.lineTo(i * size, canvas.height);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i * size);
    ctx.lineTo(canvas.width, i * size);
    ctx.stroke();
  }
}

function drawSource() {
  const size = getCellSize();
  const center = getCellCenter(level.source.x, level.source.y);
  ctx.save();
  ctx.translate(center.x, center.y);
  ctx.fillStyle = "#292820";
  ctx.beginPath();
  ctx.arc(0, 0, size * 0.31, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#e4a83a";
  ctx.beginPath();
  ctx.arc(0, 0, size * 0.19, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#292820";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-size * 0.12, -size * 0.12);
  ctx.lineTo(size * 0.12, size * 0.12);
  ctx.stroke();
  ctx.restore();
}

function drawReceiver() {
  const size = getCellSize();
  const center = getCellCenter(level.receiver.x, level.receiver.y);
  ctx.save();
  ctx.translate(center.x, center.y);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = won ? "#e4a83a" : "#9e4a2f";
  ctx.strokeStyle = "#292820";
  ctx.lineWidth = 5;
  ctx.fillRect(-size * 0.28, -size * 0.28, size * 0.56, size * 0.56);
  ctx.strokeRect(-size * 0.28, -size * 0.28, size * 0.56, size * 0.56);
  ctx.restore();
}

function drawMirror(mirror) {
  const size = getCellSize();
  const center = getCellCenter(mirror.x, mirror.y);
  ctx.save();
  ctx.translate(center.x, center.y);

  ctx.fillStyle = "#b1aa93";
  ctx.strokeStyle = "#292820";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, size * 0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = "#292820";
  ctx.lineWidth = size * 0.09;
  ctx.beginPath();
  if (mirror.rotation === 0) {
    ctx.moveTo(-size * 0.21, size * 0.21);
    ctx.lineTo(size * 0.21, -size * 0.21);
  } else {
    ctx.moveTo(-size * 0.21, -size * 0.21);
    ctx.lineTo(size * 0.21, size * 0.21);
  }
  ctx.stroke();

  ctx.fillStyle = "rgba(27, 26, 22, 0.7)";
  ctx.font = `700 ${Math.max(10, size * 0.12)}px Courier New`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.restore();
}

function drawWalls() {
  const size = getCellSize();
  level.fixed.forEach(item => {
    const center = getCellCenter(item.x, item.y);
    ctx.save();
    ctx.translate(center.x, center.y);
    ctx.fillStyle = "#77715f";
    ctx.strokeStyle = "#292820";
    ctx.lineWidth = 3;
    ctx.fillRect(-size * 0.38, -size * 0.38, size * 0.76, size * 0.76);
    ctx.strokeRect(-size * 0.38, -size * 0.38, size * 0.76, size * 0.76);
    ctx.restore();
  });
}

function drawBeam() {
  if (beamPoints.length < 2) return;

  ctx.save();
  ctx.strokeStyle = won ? "#f5c85f" : "#d99a32";
  ctx.shadowColor = "#f0b94b";
  ctx.shadowBlur = won ? 22 : 12;
  ctx.lineWidth = getCellSize() * 0.09;
  ctx.lineCap = "square";
  ctx.beginPath();
  ctx.moveTo(beamPoints[0].x, beamPoints[0].y);

  for (let i = 1; i < beamPoints.length; i += 1) {
    ctx.lineTo(beamPoints[i].x, beamPoints[i].y);
  }
  ctx.stroke();

  ctx.shadowBlur = 0;
  ctx.strokeStyle = "#fff1b5";
  ctx.lineWidth = getCellSize() * 0.025;
  ctx.stroke();
  ctx.restore();
}

function render() {
  calculateBeam();
  drawGrid();
  drawWalls();
  drawBeam();
  drawSource();
  level.mirrors.forEach(drawMirror);
  drawReceiver();
}

function resetLevel() {
  level = cloneLevel(LEVELS[levelIndex]);
  moves = 0;
  won = false;
  winBanner.hidden = true;
  levelName.textContent = String(levelIndex + 1).padStart(2, "0");
  levelCards.forEach((card, index) => {
    card.classList.toggle("active", index === levelIndex);
  });
  render();
}

canvas.addEventListener("click", event => {
  if (won) return;

  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  const x = (event.clientX - rect.left) * scaleX;
  const y = (event.clientY - rect.top) * scaleY;
  const size = getCellSize();
  const gridX = Math.floor(x / size);
  const gridY = Math.floor(y / size);
  const mirror = level.mirrors.find(item => item.x === gridX && item.y === gridY);

  if (mirror) {
    mirror.rotation = mirror.rotation === 0 ? 1 : 0;
    moves += 1;
    render();
  }
});

resetButton.addEventListener("click", resetLevel);

nextButton.addEventListener("click", () => {
  levelIndex = (levelIndex + 1) % LEVELS.length;
  resetLevel();
});

startButton.addEventListener("click", () => {
  mainMenu.hidden = true;
  gameLayout.hidden = false;
  resetLevel();
});

menuButton.addEventListener("click", () => {
  gameLayout.hidden = true;
  mainMenu.hidden = false;
});

levelCards.forEach(card => {
  card.addEventListener("click", () => {
    levelIndex = Number(card.dataset.level);
    resetLevel();
  });
});

instructionsButton.addEventListener("click", () => {
  instructionsModal.hidden = false;
});

closeInstructions.addEventListener("click", () => {
  instructionsModal.hidden = true;
});

instructionsModal.addEventListener("click", event => {
  if (event.target === instructionsModal) instructionsModal.hidden = true;
});

resetLevel();
