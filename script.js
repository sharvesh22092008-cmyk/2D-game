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
const selectedCollimator = document.getElementById("selectedCollimator");
const alignLeft = document.getElementById("alignLeft");
const alignRight = document.getElementById("alignRight");
const apertureButton = document.getElementById("apertureButton");
const alignmentStatus = document.getElementById("alignmentStatus");
const parallelRayStatus = document.getElementById("parallelRayStatus");
const apertureIndicator = document.getElementById("apertureIndicator");
const redBarrierStatus = document.getElementById("redBarrierStatus");
const amberBarrierStatus = document.getElementById("amberBarrierStatus");
const cyanBarrierStatus = document.getElementById("cyanBarrierStatus");
const tutorialCard = document.getElementById("tutorialCard");
const tutorialStep = document.getElementById("tutorialStep");
const tutorialProgress = document.getElementById("tutorialProgress");
const winTitle = document.getElementById("winTitle");
const winDetail = document.getElementById("winDetail");
const hudLevel = document.getElementById("hudLevel");
const hudProgress = document.getElementById("hudProgress");
const hudProgressBar = document.getElementById("hudProgressBar");
const hudPhase = document.getElementById("hudPhase");
const hudObjective = document.getElementById("hudObjective");

const LEVELS = [
  {
    name: "Calibration 01",
    grid: 5,
    tutorial: true,
    tutorialName: "Basic ray alignment",
    parallelRayCount: 3,
    targetAperture: { x: 4, y: 4 },
    source: { x: 0, y: 2, direction: "right" },
    receiver: { x: 4, y: 4 },
    mirrors: [
      { x: 2, y: 2, rotation: 1, target: 1, alignment: -1, targetAlignment: 0, aperture: 1, targetAperture: 0 },
      { x: 2, y: 4, rotation: 1, target: 1, alignment: 1, targetAlignment: 0, aperture: 1, targetAperture: 0 }
    ],
    fixed: []
  },
  {
    name: "Calibration 02",
    grid: 6,
    finale: true,
    finaleName: "High-pressure granary finale",
    parallelRayCount: 4,
    targetAperture: { x: 5, y: 0 },
    source: { x: 0, y: 5, direction: "right" },
    receiver: { x: 5, y: 0 },
    mirrors: [
      { x: 2, y: 5, rotation: 1, target: 0, alignment: 1, targetAlignment: 0, aperture: 1, targetAperture: 0 },
      { x: 2, y: 3, rotation: 1, target: 0, alignment: -1, targetAlignment: 0, aperture: 1, targetAperture: 0 },
      { x: 4, y: 3, rotation: 1, target: 0, alignment: 1, targetAlignment: 0, aperture: 1, targetAperture: 0 },
      { x: 4, y: 1, rotation: 1, target: 0, alignment: -1, targetAlignment: 0, aperture: 1, targetAperture: 0 },
      { x: 5, y: 1, rotation: 1, target: 0, alignment: 1, targetAlignment: 0, aperture: 1, targetAperture: 0 }
    ],
    fixed: [
      { x: 1, y: 1, type: "wall" },
      { x: 3, y: 5, type: "wall" },
      { x: 5, y: 3, type: "wall" },
      { x: 3, y: 1, type: "wall" }
    ]
  },
  {
    name: "Calibration 03",
    grid: 7,
    parallelRayCount: 4,
    targetAperture: { x: 6, y: 0 },
    source: { x: 0, y: 6, direction: "right" },
    receiver: { x: 6, y: 0 },
    mirrors: [
      { x: 2, y: 6, rotation: 0, target: 1, alignment: 1, targetAlignment: 0, aperture: 1, targetAperture: 0 },
      { x: 2, y: 3, rotation: 0, target: 1, alignment: -1, targetAlignment: 0, aperture: 1, targetAperture: 0 },
      { x: 4, y: 3, rotation: 1, target: 0, alignment: 1, targetAlignment: 0, aperture: 1, targetAperture: 0 },
      { x: 4, y: 0, rotation: 1, target: 0, alignment: -1, targetAlignment: 0, aperture: 1, targetAperture: 0 }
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
let completedLevels = new Set();
let beamPoints = [];
let grainParticles = [];
let mirrorPulse = new Map();
let wallHit = false;
let chuteHit = false;
let targetHit = false;
let lastFrameTime = 0;
let selectedMirrorIndex = -1;
let hoveredMirrorIndex = -1;
let parallelRayPaths = [];
let parallelRayAlignment = 0;
let targetApertureReached = 0;
let apertureParticleHits = new Set();
let barrierContacts = new Set();
let barrierPulse = new Map();
let barrierCycleStart = performance.now();
let barrierCyclePhase = 0;
let augerPulse = new Map();
let clearedAugers = new Set();
let hopperImpact = false;

const BARRIER_PHASE_DURATION = 4000;

const SILO_BARRIERS = [
  { id: "red-1", x: 438, y: 258, width: 18, height: 70, color: "red", active: true },
  { id: "amber-1", x: 525, y: 314, width: 20, height: 64, color: "amber", active: true },
  { id: "cyan-1", x: 616, y: 282, width: 20, height: 58, color: "cyan", active: true },
  { id: "cyan-2", x: 344, y: 488, width: 20, height: 28, color: "cyan", active: true },
  { id: "red-finale", x: 276, y: 584, width: 42, height: 32, color: "red", active: true, finale: true },
  { id: "amber-finale", x: 444, y: 344, width: 38, height: 32, color: "amber", active: true, finale: true },
  { id: "cyan-finale", x: 462, y: 104, width: 36, height: 32, color: "cyan", active: true, finale: true }
];

const CLOGGED_AUGERS = [
  {
    id: "hopper-a",
    x: 390,
    y: 538,
    radius: 36,
    clogged: true,
    path: [
      { x: 350, y: 538 },
      { x: 430, y: 538 }
    ],
    finalePath: [
      { x: 240, y: 600 },
      { x: 360, y: 600 }
    ],
    speed: 0.00018,
    phase: 0.2
  },
  {
    id: "hopper-b",
    x: 610,
    y: 548,
    radius: 34,
    clogged: true,
    path: [
      { x: 610, y: 520 },
      { x: 610, y: 584 }
    ],
    finalePath: [
      { x: 480, y: 300 },
      { x: 480, y: 420 }
    ],
    speed: 0.00016,
    phase: 0.75
  }
];

function cloneLevel(level) {
  return JSON.parse(JSON.stringify(level));
}

try {
  const savedLevels = JSON.parse(localStorage.getItem("g1640CompletedLevels") || "[]");
  completedLevels = new Set(savedLevels);
  const savedLevel = Number(localStorage.getItem("g1640CurrentLevel"));
  if (Number.isInteger(savedLevel) && savedLevel >= 0 && savedLevel < LEVELS.length) {
    levelIndex = savedLevel;
  }
} catch (error) {
  completedLevels = new Set();
}

let level = cloneLevel(LEVELS[levelIndex]);

function getCellSize() {
  return canvas.width / level.grid;
}

function getCellCenter(x, y) {
  const size = getCellSize();
  return { x: x * size + size / 2, y: y * size + size / 2 };
}

function drawElevatorEnvironment() {
  ctx.save();

  // Muted dusk sky and distant industrial horizon.
  const sky = ctx.createLinearGradient(0, 0, 0, canvas.height);
  sky.addColorStop(0, "#b9c0aa");
  sky.addColorStop(0.52, "#d2caa9");
  sky.addColorStop(1, "#8f8669");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = "rgba(60, 66, 55, 0.28)";
  ctx.beginPath();
  ctx.moveTo(0, 390);
  ctx.lineTo(95, 355);
  ctx.lineTo(175, 370);
  ctx.lineTo(280, 330);
  ctx.lineTo(380, 348);
  ctx.lineTo(500, 305);
  ctx.lineTo(720, 340);
  ctx.lineTo(720, 430);
  ctx.lineTo(0, 430);
  ctx.closePath();
  ctx.fill();

  // Terraced grain embankments.
  ctx.fillStyle = "#78785d";
  ctx.beginPath();
  ctx.moveTo(0, 500);
  ctx.lineTo(720, 500);
  ctx.lineTo(720, 720);
  ctx.lineTo(0, 720);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#9b906b";
  ctx.beginPath();
  ctx.moveTo(0, 470);
  ctx.lineTo(150, 470);
  ctx.lineTo(150, 510);
  ctx.lineTo(345, 510);
  ctx.lineTo(345, 552);
  ctx.lineTo(720, 552);
  ctx.lineTo(720, 610);
  ctx.lineTo(0, 610);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = "rgba(43, 45, 36, 0.42)";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, 500);
  ctx.lineTo(150, 500);
  ctx.lineTo(150, 510);
  ctx.lineTo(345, 510);
  ctx.lineTo(345, 552);
  ctx.lineTo(720, 552);
  ctx.stroke();

  // Grain storage building and loading platform.
  ctx.fillStyle = "#8f4f38";
  ctx.strokeStyle = "#303128";
  ctx.lineWidth = 5;
  ctx.fillRect(30, 250, 185, 220);
  ctx.strokeRect(30, 250, 185, 220);

  ctx.fillStyle = "#4f5143";
  ctx.beginPath();
  ctx.moveTo(18, 250);
  ctx.lineTo(122, 205);
  ctx.lineTo(226, 250);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#d7bf7f";
  ctx.fillRect(58, 286, 44, 38);
  ctx.fillRect(142, 286, 44, 38);
  ctx.strokeRect(58, 286, 44, 38);
  ctx.strokeRect(142, 286, 44, 38);

  ctx.fillStyle = "#303128";
  ctx.fillRect(82, 392, 82, 78);
  ctx.fillStyle = "#c09a48";
  ctx.fillRect(92, 402, 62, 68);

  ctx.fillStyle = "#aaa27e";
  ctx.fillRect(18, 465, 210, 18);
  ctx.strokeRect(18, 465, 210, 18);

  // Three metal silos.
  const silos = [
    { x: 405, y: 172, w: 84, h: 298 },
    { x: 498, y: 205, w: 74, h: 265 },
    { x: 580, y: 130, w: 92, h: 340 }
  ];

  silos.forEach((silo, index) => {
    ctx.fillStyle = index === 1 ? "#9e9b82" : "#aaa993";
    ctx.strokeStyle = "#34362d";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(silo.x, silo.y + silo.w / 2);
    ctx.quadraticCurveTo(silo.x + silo.w / 2, silo.y - 40, silo.x + silo.w, silo.y + silo.w / 2);
    ctx.lineTo(silo.x + silo.w, silo.y + silo.h);
    ctx.lineTo(silo.x, silo.y + silo.h);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = "rgba(52, 54, 45, 0.42)";
    ctx.lineWidth = 2;
    for (let yy = silo.y + silo.w + 18; yy < silo.y + silo.h; yy += 30) {
      ctx.beginPath();
      ctx.moveTo(silo.x, yy);
      ctx.lineTo(silo.x + silo.w, yy);
      ctx.stroke();
    }
  });

  // Conveyor housing and support framework.
  ctx.fillStyle = "#55584a";
  ctx.strokeStyle = "#303128";
  ctx.lineWidth = 4;
  ctx.fillRect(252, 300, 158, 28);
  ctx.strokeRect(252, 300, 158, 28);
  ctx.fillStyle = "#d0b264";
  ctx.fillRect(264, 308, 134, 6);

  ctx.strokeStyle = "#505247";
  ctx.lineWidth = 6;
  for (let x = 270; x <= 390; x += 40) {
    ctx.beginPath();
    ctx.moveTo(x, 328);
    ctx.lineTo(x - 14, 470);
    ctx.moveTo(x, 328);
    ctx.lineTo(x + 14, 470);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(250, 470);
  ctx.lineTo(410, 470);
  ctx.stroke();

  // Industrial stack and utility details.
  ctx.fillStyle = "#646758";
  ctx.strokeStyle = "#303128";
  ctx.lineWidth = 4;
  ctx.fillRect(690, 155, 19, 315);
  ctx.strokeRect(690, 155, 19, 315);
  ctx.fillStyle = "#303128";
  ctx.fillRect(684, 145, 31, 18);

  ctx.strokeStyle = "#303128";
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(216, 430);
  ctx.bezierCurveTo(255, 430, 260, 350, 300, 350);
  ctx.lineTo(405, 350);
  ctx.stroke();

  // Atmospheric grain dust, printed as fixed points for consistent rendering.
  ctx.fillStyle = "rgba(231, 201, 120, 0.42)";
  [[120, 180], [170, 330], [360, 220], [440, 108], [620, 90], [675, 250], [520, 420]].forEach(([x, y]) => {
    ctx.beginPath();
    ctx.arc(x, y, 2.5, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.restore();
}

function drawSiloChutes() {
  ctx.save();

  // Elevated distribution manifold feeding the connected silos.
  ctx.fillStyle = "#525649";
  ctx.strokeStyle = "#252720";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(380, 112);
  ctx.lineTo(650, 112);
  ctx.lineTo(650, 148);
  ctx.lineTo(380, 148);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#d7b66a";
  ctx.fillRect(392, 120, 246, 7);

  const chutes = [
    [[447, 148], [447, 202], [447, 470]],
    [[535, 148], [535, 232], [535, 470]],
    [[626, 148], [626, 182], [626, 470]]
  ];

  ctx.strokeStyle = "#252720";
  ctx.lineCap = "square";
  ctx.lineJoin = "round";
  chutes.forEach((path, index) => {
    ctx.lineWidth = 20;
    ctx.beginPath();
    ctx.moveTo(path[0][0], path[0][1]);
    ctx.lineTo(path[1][0], path[1][1]);
    ctx.lineTo(path[2][0], path[2][1]);
    ctx.stroke();

    ctx.strokeStyle = index === 1 ? "#d0ae63" : "#aaa98d";
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(path[0][0], path[0][1]);
    ctx.lineTo(path[1][0], path[1][1]);
    ctx.lineTo(path[2][0], path[2][1]);
    ctx.stroke();
    ctx.strokeStyle = "#252720";
  });

  // Angled transfer chutes create several visible route choices.
  ctx.lineWidth = 18;
  ctx.strokeStyle = "#252720";
  ctx.beginPath();
  ctx.moveTo(447, 390);
  ctx.lineTo(354, 390);
  ctx.lineTo(354, 510);
  ctx.moveTo(535, 420);
  ctx.lineTo(602, 420);
  ctx.lineTo(602, 510);
  ctx.moveTo(626, 350);
  ctx.lineTo(680, 350);
  ctx.lineTo(680, 510);
  ctx.stroke();

  ctx.lineWidth = 7;
  ctx.strokeStyle = "#bbb18f";
  ctx.beginPath();
  ctx.moveTo(447, 390);
  ctx.lineTo(354, 390);
  ctx.lineTo(354, 510);
  ctx.moveTo(535, 420);
  ctx.lineTo(602, 420);
  ctx.lineTo(602, 510);
  ctx.moveTo(626, 350);
  ctx.lineTo(680, 350);
  ctx.lineTo(680, 510);
  ctx.stroke();

  // Junction gates and chute couplings.
  [[447, 390], [535, 420], [626, 350], [354, 510], [602, 510], [680, 510]].forEach(([x, y]) => {
    ctx.fillStyle = "#303128";
    ctx.strokeStyle = "#d3bd79";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#d3bd79";
    ctx.fillRect(x - 3, y - 8, 6, 16);
  });

  // Narrow walkway separates the chutes and keeps the route legible.
  ctx.fillStyle = "#777862";
  ctx.strokeStyle = "#303128";
  ctx.lineWidth = 4;
  ctx.fillRect(316, 480, 332, 44);
  ctx.strokeRect(316, 480, 332, 44);

  ctx.strokeStyle = "rgba(238, 232, 215, 0.62)";
  ctx.lineWidth = 3;
  ctx.setLineDash([10, 8]);
  ctx.beginPath();
  ctx.moveTo(324, 502);
  ctx.lineTo(640, 502);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = "#303128";
  for (let x = 330; x < 648; x += 24) {
    ctx.fillRect(x, 488, 4, 28);
  }

  // Ground target bins and intake arrows.
  const targets = [
    { x: 262, y: 578, label: "A" },
    { x: 354, y: 578, label: "B" },
    { x: 446, y: 578, label: "C" },
    { x: 538, y: 578, label: "D" }
  ];

  targets.forEach((target, index) => {
    ctx.fillStyle = index === 2 ? "#c9a84d" : "#8d4e38";
    ctx.strokeStyle = "#303128";
    ctx.lineWidth = 5;
    ctx.fillRect(target.x, target.y, 74, 82);
    ctx.strokeRect(target.x, target.y, 74, 82);

    ctx.fillStyle = "#303128";
    ctx.beginPath();
    ctx.moveTo(target.x + 37, target.y - 22);
    ctx.lineTo(target.x + 55, target.y - 22);
    ctx.lineTo(target.x + 37, target.y - 4);
    ctx.lineTo(target.x + 19, target.y - 22);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#eee6cb";
    ctx.font = "700 20px Courier New";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(target.label, target.x + 37, target.y + 42);
  });

  ctx.restore();
}

const BARRIER_COLORS = {
  red: { active: "#c94f43", inactive: "#6d3a34" },
  amber: { active: "#dda83a", inactive: "#75643d" },
  cyan: { active: "#51b8c5", inactive: "#3f6670" }
};

function updateBarrierStates() {
  if (level.tutorial) {
    SILO_BARRIERS.forEach(barrier => {
      if (barrier.finale && !level.finale) return;
      barrier.active = false;
    });
    if (document.getElementById("barrierPhaseStatus")) {
      document.getElementById("barrierPhaseStatus").textContent =
        "TUTORIAL // BARRIERS DISABLED";
    }
    if (redBarrierStatus) redBarrierStatus.textContent = "RED: DISABLED";
    if (amberBarrierStatus) amberBarrierStatus.textContent = "AMBER: DISABLED";
    if (cyanBarrierStatus) cyanBarrierStatus.textContent = "CYAN: DISABLED";
    return;
  }

  const elapsed = performance.now() - barrierCycleStart;
  const cycleDuration = level.finale ? 3000 : BARRIER_PHASE_DURATION;
  barrierCyclePhase = Math.floor(elapsed / cycleDuration) % 3;
  const activeColor = ["red", "amber", "cyan"][barrierCyclePhase];
  const remaining = Math.max(
    0,
    cycleDuration - (elapsed % cycleDuration)
  );

  SILO_BARRIERS.forEach(barrier => {
    if (barrier.finale && !level.finale) {
      barrier.active = false;
      return;
    }
    barrier.active = barrier.color === activeColor;
  });

  const red = SILO_BARRIERS.filter(item => item.color === "red" && (!item.finale || level.finale));
  const amber = SILO_BARRIERS.filter(item => item.color === "amber" && (!item.finale || level.finale));
  const cyan = SILO_BARRIERS.filter(item => item.color === "cyan" && (!item.finale || level.finale));
  const phaseStatus = document.getElementById("barrierPhaseStatus");
  if (phaseStatus) {
    phaseStatus.textContent =
      `PHASE ${barrierCyclePhase + 1} // ${activeColor.toUpperCase()} ACTIVE // ${(remaining / 1000).toFixed(1)}S`;
  }

  if (redBarrierStatus) {
    redBarrierStatus.textContent = `RED: ${red.some(item => item.active) ? "ACTIVE" : "OPEN"}${barrierContacts.has("red") ? " // HIT" : ""}`;
  }
  if (amberBarrierStatus) {
    amberBarrierStatus.textContent = `AMBER: ${amber.some(item => item.active) ? "ACTIVE" : "OPEN"}${barrierContacts.has("amber") ? " // HIT" : ""}`;
  }
  if (cyanBarrierStatus) {
    cyanBarrierStatus.textContent = `CYAN: ${cyan.some(item => item.active) ? "ACTIVE" : "OPEN"}${barrierContacts.has("cyan") ? " // HIT" : ""}`;
  }
}

function drawSiloBarriers() {
  updateBarrierStates();
  const now = performance.now();

  ctx.save();
  SILO_BARRIERS.forEach(barrier => {
    if (barrier.finale && !level.finale) return;
    const palette = BARRIER_COLORS[barrier.color];
    const pulsing = (now - (barrierPulse.get(barrier.id) || 0)) < 220;
    ctx.fillStyle = barrier.active ? palette.active : palette.inactive;
    ctx.strokeStyle = pulsing ? "#fff3bb" : "#303128";
    ctx.lineWidth = pulsing ? 5 : 3;

    ctx.shadowColor = barrier.active ? palette.active : "transparent";
    ctx.shadowBlur = barrier.active ? 9 : 0;
    ctx.fillRect(barrier.x, barrier.y, barrier.width, barrier.height);
    ctx.strokeRect(barrier.x, barrier.y, barrier.width, barrier.height);

    ctx.shadowBlur = 0;
    ctx.strokeStyle = "rgba(255, 244, 199, 0.72)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    if (barrier.width < barrier.height) {
      ctx.moveTo(barrier.x + barrier.width / 2, barrier.y + 8);
      ctx.lineTo(barrier.x + barrier.width / 2, barrier.y + barrier.height - 8);
    } else {
      ctx.moveTo(barrier.x + 8, barrier.y + barrier.height / 2);
      ctx.lineTo(barrier.x + barrier.width - 8, barrier.y + barrier.height / 2);
    }
    ctx.stroke();

    ctx.fillStyle = "#303128";
    ctx.font = "700 9px Courier New";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(
      barrier.color.toUpperCase().slice(0, 1),
      barrier.x + barrier.width / 2,
      barrier.y + barrier.height / 2
    );
  });
  ctx.restore();
}

function updateAugerStatus() {
  const status = document.getElementById("augerStatus");
  if (status) {
    status.textContent = level.tutorial
      ? "TUTORIAL // NO HOPPERS"
      : `${CLOGGED_AUGERS.length} HOPPERS // CLEAR ${clearedAugers.size}`;
  }
}

function getMovingAugerPosition(auger, timestamp) {
  let path = auger.path;
  if (level.finale && auger.finalePath) {
    path = auger.finalePath;
  }

  if (!path || path.length < 2) {
    return { x: auger.x, y: auger.y };
  }

  const start = path[0];
  const end = path[1];
  const cycle = ((timestamp * auger.speed + auger.phase) % 2);
  const progress = cycle <= 1 ? cycle : 2 - cycle;
  const eased = 0.5 - Math.cos(progress * Math.PI) / 2;

  return {
    x: start.x + (end.x - start.x) * eased,
    y: start.y + (end.y - start.y) * eased
  };
}

function drawAugerPaths() {
  ctx.save();
  ctx.strokeStyle = "rgba(48, 49, 40, 0.42)";
  ctx.lineWidth = 3;
  ctx.setLineDash([8, 8]);

  CLOGGED_AUGERS.forEach(auger => {
    if (level.tutorial) return;
    const path = level.finale && auger.finalePath ? auger.finalePath : auger.path;
    if (!path || path.length < 2) return;
    ctx.beginPath();
    ctx.moveTo(path[0].x, path[0].y);
    ctx.lineTo(path[1].x, path[1].y);
    ctx.stroke();
  });

  ctx.setLineDash([]);
  ctx.restore();
}

function drawCloggedAugers() {
  const now = performance.now();
  ctx.save();

  CLOGGED_AUGERS.forEach((auger, index) => {
    const position = getMovingAugerPosition(auger, now);
    auger.x = position.x;
    auger.y = position.y;
    const pulsing = (now - (augerPulse.get(auger.id) || 0)) < 240;
    const cleared = clearedAugers.has(auger.id);

    ctx.save();
    ctx.translate(auger.x, auger.y);

    ctx.fillStyle = cleared ? "#777862" : "#6f4938";
    ctx.strokeStyle = pulsing ? "#fff3b1" : "#303128";
    ctx.lineWidth = pulsing ? 6 : 4;
    ctx.beginPath();
    ctx.arc(0, 0, auger.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#303128";
    ctx.beginPath();
    ctx.arc(0, 0, auger.radius * 0.68, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = cleared ? "#c9a84d" : "#c94f43";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, 0, auger.radius * 0.48, -Math.PI * 0.8, Math.PI * 0.35);
    ctx.stroke();

    if (!cleared) {
      ctx.fillStyle = "#d7b66a";
      for (let i = 0; i < 7; i += 1) {
        const angle = (i / 7) * Math.PI * 2 + index * 0.35;
        const x = Math.cos(angle) * auger.radius * 0.38;
        const y = Math.sin(angle) * auger.radius * 0.38;
        ctx.beginPath();
        ctx.arc(x, y, 3.5 + (i % 2), 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      ctx.strokeStyle = "#d7b66a";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-12, 0);
      ctx.lineTo(-4, 8);
      ctx.lineTo(13, -9);
      ctx.stroke();
    }

    ctx.fillStyle = "#303128";
    ctx.fillRect(-auger.radius - 8, auger.radius - 5, auger.radius * 2 + 16, 10);
    ctx.restore();
  });

  ctx.restore();
  updateAugerStatus();
}

function drawHighPressurePathways() {
  if (!level.finale) return;

  ctx.save();
  ctx.lineCap = "square";
  ctx.lineJoin = "round";

  // Extra branched transfer routes visible only in the high-pressure finale.
  const branches = [
    [{ x: 170, y: 150 }, { x: 170, y: 310 }, { x: 300, y: 310 }],
    [{ x: 300, y: 310 }, { x: 300, y: 520 }],
    [{ x: 300, y: 520 }, { x: 510, y: 520 }, { x: 510, y: 430 }],
    [{ x: 510, y: 430 }, { x: 655, y: 430 }],
    [{ x: 655, y: 430 }, { x: 655, y: 210 }]
  ];

  branches.forEach((path, index) => {
    ctx.strokeStyle = "#303128";
    ctx.lineWidth = 22;
    ctx.beginPath();
    ctx.moveTo(path[0].x, path[0].y);
    for (let i = 1; i < path.length; i += 1) {
      ctx.lineTo(path[i].x, path[i].y);
    }
    ctx.stroke();

    ctx.strokeStyle = index % 2 === 0 ? "#c9a84d" : "#aaa98d";
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(path[0].x, path[0].y);
    for (let i = 1; i < path.length; i += 1) {
      ctx.lineTo(path[i].x, path[i].y);
    }
    ctx.stroke();
  });

  const junctions = [
    { x: 170, y: 310, label: "A" },
    { x: 300, y: 310, label: "B" },
    { x: 300, y: 520, label: "C" },
    { x: 510, y: 520, label: "D" },
    { x: 510, y: 430, label: "E" },
    { x: 655, y: 430, label: "F" }
  ];

  junctions.forEach(junction => {
    ctx.fillStyle = "#303128";
    ctx.strokeStyle = "#e4a83a";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(junction.x, junction.y, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#eee6cb";
    ctx.font = "700 12px Courier New";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(junction.label, junction.x, junction.y);
  });

  ctx.restore();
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

    const wall = level.fixed.find(item => item.type === "wall" && item.x === x && item.y === y);
    if (wall) {
      points.push(getCellCenter(x, y));
      break;
    }

    const key = `${x},${y},${direction}`;
    if (visited.has(key)) break;
    visited.add(key);
  }

  beamPoints = points;
  const receiverReached = points.some(point => {
    const size = getCellSize();
    const gx = Math.round((point.x - size / 2) / size);
    const gy = Math.round((point.y - size / 2) / size);
    return gx === level.receiver.x && gy === level.receiver.y;
  });
  const collimatorsAligned = level.mirrors.every(mirror =>
    mirror.rotation === mirror.target &&
    mirror.alignment === mirror.targetAlignment &&
    mirror.aperture === mirror.targetAperture
  );
  generateParallelRayPaths();
  const raysAligned = parallelRayAlignment === (level.parallelRayCount || 3);
  const aperturesAligned = targetApertureReached === (level.parallelRayCount || 3);
  const particlesLocked = apertureParticleHits.size >= (level.parallelRayCount || 3);
  won = receiverReached && collimatorsAligned && raysAligned && aperturesAligned && particlesLocked;
  winBanner.hidden = !won;
  if (won && !completedLevels.has(levelIndex)) {
    completedLevels.add(levelIndex);
    try {
      localStorage.setItem(
        "g1640CompletedLevels",
        JSON.stringify(Array.from(completedLevels))
      );
    } catch (error) {
      // The game remains playable when browser storage is unavailable.
    }
  }
  if (won && winTitle) {
    winTitle.textContent = level.tutorial
      ? "Tutorial room completed"
      : level.finale
        ? "Granary finale complete"
        : "Receiver illuminated";
  }
  if (won && winDetail) {
    if (level.tutorial) {
      winDetail.textContent = "Level 01 complete // Level 02 is ready";
    } else if (level.finale) {
      winDetail.textContent = "Final calibration complete";
    } else {
      winDetail.textContent = "Calibration complete";
    }
  }
  if (won && nextButton) {
    nextButton.textContent =
      level.tutorial ? "Continue to Level 02" :
      levelIndex < LEVELS.length - 1 ? "Continue calibration" :
      "Replay final level";
  }
  if (won) {
    moveCount.textContent = level.tutorial
      ? `${moves} MOVES // TUTORIAL COMPLETE`
      : `${moves} MOVES // OPEN`;
  }
  else moveCount.textContent = `${moves} MOVES`;
}

function drawGrid() {
  const size = getCellSize();
  ctx.strokeStyle = "rgba(238, 232, 215, 0.38)";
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

function drawMirror(mirror, index) {
  const size = getCellSize();
  const center = getCellCenter(mirror.x, mirror.y);
  ctx.save();
  ctx.translate(center.x, center.y);

  if (index === hoveredMirrorIndex || index === selectedMirrorIndex) {
    ctx.strokeStyle = index === selectedMirrorIndex ? "#fff3bb" : "#e4a83a";
    ctx.lineWidth = index === selectedMirrorIndex ? 7 : 4;
    ctx.setLineDash(index === selectedMirrorIndex ? [] : [8, 7]);
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.43, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = index === selectedMirrorIndex ? "#303128" : "#9e4a2f";
    ctx.beginPath();
    ctx.arc(0, -size * 0.43, size * 0.08, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = "#b1aa93";
  ctx.strokeStyle = "#292820";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, size * 0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = mirror.aperture === 0 ? "#e8b84d" : "rgba(48, 49, 40, 0.42)";
  ctx.lineWidth = mirror.aperture === 0 ? 5 : 2;
  ctx.beginPath();
  ctx.arc(0, 0, size * (mirror.aperture === 0 ? 0.26 : 0.31), 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = "#303128";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(
    Math.cos(mirror.alignment * Math.PI / 4) * size * 0.22,
    Math.sin(mirror.alignment * Math.PI / 4) * size * 0.22
  );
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

function drawParallelRays() {
  if (parallelRayPaths.length === 0) return;

  ctx.save();
  ctx.lineCap = "square";
  ctx.lineJoin = "round";

  parallelRayPaths.forEach((rayPath, index) => {
    ctx.strokeStyle = index === Math.floor(parallelRayPaths.length / 2)
      ? (won ? "#fff1a0" : "#e8bd55")
      : "rgba(218, 169, 70, 0.68)";
    ctx.lineWidth = won ? 3 : 2;
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.moveTo(rayPath[0].x, rayPath[0].y);
    for (let i = 1; i < rayPath.length; i += 1) {
      ctx.lineTo(rayPath[i].x, rayPath[i].y);
    }
    ctx.stroke();
  });

  ctx.setLineDash([]);
  const aperture = level.targetAperture || level.receiver;
  const center = getCellCenter(aperture.x, aperture.y);
  const radius = getCellSize() * (targetApertureReached === parallelRayPaths.length ? 0.56 : 0.42);

  ctx.strokeStyle = targetApertureReached === parallelRayPaths.length ? "#fff0a1" : "#9e4a2f";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(center.x, center.y, radius, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = "#303128";
  ctx.font = "700 12px Courier New";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("APERTURE", center.x, center.y - radius - 12);
  ctx.restore();
}

function drawTargetAperture() {
  const aperture = level.targetAperture || level.receiver;
  const center = getCellCenter(aperture.x, aperture.y);
  const size = getCellSize();
  const particleLocked = apertureParticleHits.size >= (level.parallelRayCount || 3);
  const fullLocked = won || particleLocked;

  ctx.save();
  ctx.translate(center.x, center.y);

  ctx.fillStyle = "#24251f";
  ctx.strokeStyle = fullLocked ? "#f3c95a" : "#6f3b2e";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(0, 0, size * 0.42, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = fullLocked ? "#f2d56f" : "#171914";
  ctx.beginPath();
  ctx.arc(0, 0, size * 0.29, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = fullLocked ? "#fff4ad" : "#c1ae79";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, size * 0.34, 0, Math.PI * 2);
  ctx.stroke();

  ctx.setLineDash([6, 5]);
  ctx.beginPath();
  ctx.arc(0, 0, size * 0.37, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.strokeStyle = "#303128";
  ctx.lineWidth = 4;
  [-1, 1].forEach(side => {
    ctx.beginPath();
    ctx.moveTo(side * size * 0.42, -size * 0.12);
    ctx.lineTo(side * size * 0.58, -size * 0.12);
    ctx.moveTo(side * size * 0.42, size * 0.12);
    ctx.lineTo(side * size * 0.58, size * 0.12);
    ctx.stroke();
  });

  ctx.fillStyle = fullLocked ? "#fff3b1" : "#303128";
  ctx.font = "700 11px Courier New";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(fullLocked ? "LOCKED" : "TARGET", 0, size * 0.58);
  ctx.restore();
}

function getBeamLength() {
  let length = 0;
  for (let i = 1; i < beamPoints.length; i += 1) {
    length += Math.hypot(
      beamPoints[i].x - beamPoints[i - 1].x,
      beamPoints[i].y - beamPoints[i - 1].y
    );
  }
  return length;
}

function pointAlongBeam(distance) {
  if (beamPoints.length < 2) return beamPoints[0] || { x: 0, y: 0 };

  const totalLength = getBeamLength();
  let remaining = ((distance % totalLength) + totalLength) % totalLength;

  for (let i = 1; i < beamPoints.length; i += 1) {
    const start = beamPoints[i - 1];
    const end = beamPoints[i];
    const segmentLength = Math.hypot(end.x - start.x, end.y - start.y);
    if (remaining <= segmentLength) {
      const ratio = segmentLength ? remaining / segmentLength : 0;
      return {
        x: start.x + (end.x - start.x) * ratio,
        y: start.y + (end.y - start.y) * ratio
      };
    }
    remaining -= segmentLength;
  }

  return beamPoints[beamPoints.length - 1];
}

function pointInRect(point, rect, padding = 0) {
  return point.x >= rect.x - padding &&
    point.x <= rect.x + rect.width + padding &&
    point.y >= rect.y - padding &&
    point.y <= rect.y + rect.height + padding;
}

function distanceToSegment(point, start, end) {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const lengthSquared = dx * dx + dy * dy;
  if (lengthSquared === 0) return Math.hypot(point.x - start.x, point.y - start.y);

  const projection = ((point.x - start.x) * dx + (point.y - start.y) * dy) / lengthSquared;
  const clamped = Math.max(0, Math.min(1, projection));
  const nearestX = start.x + clamped * dx;
  const nearestY = start.y + clamped * dy;
  return Math.hypot(point.x - nearestX, point.y - nearestY);
}

function getParticleDirection(progress, beamLength) {
  if (beamPoints.length < 2) return { x: 0, y: 0 };

  let remaining = ((progress % beamLength) + beamLength) % beamLength;
  for (let i = 1; i < beamPoints.length; i += 1) {
    const start = beamPoints[i - 1];
    const end = beamPoints[i];
    const segmentLength = Math.hypot(end.x - start.x, end.y - start.y);
    if (remaining <= segmentLength) {
      return {
        x: (end.x - start.x) / (segmentLength || 1),
        y: (end.y - start.y) / (segmentLength || 1)
      };
    }
    remaining -= segmentLength;
  }

  const start = beamPoints[beamPoints.length - 2];
  const end = beamPoints[beamPoints.length - 1];
  const segmentLength = Math.hypot(end.x - start.x, end.y - start.y);
  return {
    x: (end.x - start.x) / (segmentLength || 1),
    y: (end.y - start.y) / (segmentLength || 1)
  };
}

function generateParallelRayPaths() {
  const count = level.parallelRayCount || 3;
  const spacing = getCellSize() * 0.11;
  parallelRayPaths = [];

  for (let rayIndex = 0; rayIndex < count; rayIndex += 1) {
    const offset = (rayIndex - (count - 1) / 2) * spacing;
    const rayPath = [];

    for (let i = 0; i < beamPoints.length; i += 1) {
      let normalX = 0;
      let normalY = 0;

      if (i > 0 && i < beamPoints.length) {
        const previous = beamPoints[i - 1];
        const current = beamPoints[i];
        const dx = current.x - previous.x;
        const dy = current.y - previous.y;
        const length = Math.hypot(dx, dy) || 1;
        normalX = -dy / length;
        normalY = dx / length;
      } else if (beamPoints.length > 1) {
        const dx = beamPoints[1].x - beamPoints[0].x;
        const dy = beamPoints[1].y - beamPoints[0].y;
        const length = Math.hypot(dx, dy) || 1;
        normalX = -dy / length;
        normalY = dx / length;
      }

      rayPath.push({
        x: beamPoints[i].x + normalX * offset,
        y: beamPoints[i].y + normalY * offset
      });
    }

    parallelRayPaths.push(rayPath);
  }

  calculateParallelRayAlignment();
}

function getLastDirection(rayPath) {
  for (let i = rayPath.length - 1; i > 0; i -= 1) {
    const dx = rayPath[i].x - rayPath[i - 1].x;
    const dy = rayPath[i].y - rayPath[i - 1].y;
    const length = Math.hypot(dx, dy);
    if (length > 1) return { x: dx / length, y: dy / length };
  }
  return { x: 0, y: 0 };
}

function calculateParallelRayAlignment() {
  const count = level.parallelRayCount || 3;
  const aperture = level.targetAperture || level.receiver;
  const apertureCenter = getCellCenter(aperture.x, aperture.y);
  const tolerance = getCellSize() * 0.72;
  const referenceDirection = parallelRayPaths.length
    ? getLastDirection(parallelRayPaths[0])
    : { x: 0, y: 0 };

  let aligned = 0;
  targetApertureReached = 0;

  parallelRayPaths.forEach(rayPath => {
    if (rayPath.length < 2) return;
    const direction = getLastDirection(rayPath);
    const dot = referenceDirection.x * direction.x + referenceDirection.y * direction.y;
    const angleAligned = dot >= 0.94;
    const endpoint = rayPath[rayPath.length - 1];
    const endpointReached = Math.hypot(
      endpoint.x - apertureCenter.x,
      endpoint.y - apertureCenter.y
    ) <= tolerance;

    if (angleAligned) aligned += 1;
    if (endpointReached) targetApertureReached += 1;
  });

  parallelRayAlignment = aligned;
  if (parallelRayStatus) {
    parallelRayStatus.textContent = `${aligned} / ${count} ALIGNED // ${targetApertureReached} TARGET`;
  }
}

function resetParticles() {
  grainParticles = [];
  mirrorPulse = new Map();
  apertureParticleHits = new Set();
  barrierContacts = new Set();
  barrierPulse = new Map();
  augerPulse = new Map();
  clearedAugers = new Set();
  CLOGGED_AUGERS.forEach(auger => {
    auger.hitCount = 0;
    const path = level.finale && auger.finalePath ? auger.finalePath : auger.path;
    auger.x = path ? path[0].x : auger.x;
    auger.y = path ? path[0].y : auger.y;
  });
  wallHit = false;
  chuteHit = false;
  targetHit = false;

  updateApertureIndicator();

  const length = getBeamLength();
  if (length <= 0) return;

  const laneCount = level.parallelRayCount || 3;
  for (let i = 0; i < 26; i += 1) {
    const laneIndex = i % laneCount;
    const laneOffset = (laneIndex - (laneCount - 1) / 2) * getCellSize() * 0.11;
    grainParticles.push({
      progress: (length / 26) * i,
      speed: 72 + (i % 5) * 8,
      size: 2.5 + (i % 4) * 0.7,
      offset: laneOffset,
      blockedUntil: 0,
      hopperCooldownUntil: 0
    });
  }
}

function updateGrainParticles(deltaSeconds) {
  const length = getBeamLength();
  if (length <= 0) return;

  const now = performance.now();
  updateBarrierStates();
  wallHit = false;
  chuteHit = false;
  targetHit = false;
  hopperImpact = false;
  apertureParticleHits = new Set();

  grainParticles.forEach(particle => {
    const blocked = particle.blockedUntil && now < particle.blockedUntil;
    if (blocked) {
      particle.progress = Math.max(
        0,
        particle.progress - particle.speed * deltaSeconds * 1.2
      );
    } else {
      particle.progress = (particle.progress + particle.speed * deltaSeconds) % length;
    }
    const position = pointAlongBeam(particle.progress);
    const perpendicularOffset = particle.offset;
    const beamIndex = Math.min(
      beamPoints.length - 1,
      Math.max(1, Math.floor(particle.progress / (length / beamPoints.length)))
    );
    const segmentStart = beamPoints[beamIndex - 1];
    const segmentEnd = beamPoints[beamIndex];
    let normalX = 0;
    let normalY = 0;
    if (segmentStart && segmentEnd) {
      const dx = segmentEnd.x - segmentStart.x;
      const dy = segmentEnd.y - segmentStart.y;
      const segmentLength = Math.hypot(dx, dy) || 1;
      normalX = -dy / segmentLength;
      normalY = dx / segmentLength;
    }
    position.x += normalX * perpendicularOffset;
    position.y += normalY * perpendicularOffset;
    particle.x = position.x;
    particle.y = position.y;

    const size = getCellSize();
    level.fixed.forEach(wall => {
      const center = getCellCenter(wall.x, wall.y);
      const wallRect = {
        x: center.x - size * 0.38,
        y: center.y - size * 0.38,
        width: size * 0.76,
        height: size * 0.76
      };
      if (pointInRect(position, wallRect, particle.size)) wallHit = true;
    });

    level.mirrors.forEach((mirror, index) => {
      const center = getCellCenter(mirror.x, mirror.y);
      if (Math.hypot(position.x - center.x, position.y - center.y) <= size * 0.38) {
        mirrorPulse.set(index, now);
      }
    });

    const receiverCenter = getCellCenter(level.receiver.x, level.receiver.y);
    if (Math.hypot(position.x - receiverCenter.x, position.y - receiverCenter.y) <= size * 0.38) {
      targetHit = true;
    }

    const aperture = level.targetAperture || level.receiver;
    const apertureCenter = getCellCenter(aperture.x, aperture.y);
    const apertureRadius = size * 0.43;
    const direction = getParticleDirection(particle.progress, length);
    const targetDirection = getLastDirection(parallelRayPaths[0] || beamPoints);
    const directionDot = direction.x * targetDirection.x + direction.y * targetDirection.y;
    const insideAperture = Math.hypot(
      position.x - apertureCenter.x,
      position.y - apertureCenter.y
    ) <= apertureRadius;

    if (insideAperture && directionDot >= 0.94) {
      const laneCount = level.parallelRayCount || 3;
      const laneOffset = particle.offset;
      const spacing = size * 0.11;
      const laneIndex = Math.max(
        0,
        Math.min(laneCount - 1, Math.round((laneOffset / spacing) + (laneCount - 1) / 2))
      );
      apertureParticleHits.add(laneIndex);
      targetHit = true;
    }

    const chuteSegments = [
      { start: { x: 447, y: 148 }, end: { x: 447, y: 470 } },
      { start: { x: 535, y: 148 }, end: { x: 535, y: 470 } },
      { start: { x: 626, y: 148 }, end: { x: 626, y: 470 } },
      { start: { x: 447, y: 390 }, end: { x: 354, y: 390 } },
      { start: { x: 354, y: 390 }, end: { x: 354, y: 510 } },
      { start: { x: 535, y: 420 }, end: { x: 602, y: 420 } },
      { start: { x: 602, y: 420 }, end: { x: 602, y: 510 } },
      { start: { x: 626, y: 350 }, end: { x: 680, y: 350 } },
      { start: { x: 680, y: 350 }, end: { x: 680, y: 510 } },
      { start: { x: 316, y: 502 }, end: { x: 648, y: 502 } }
    ];
    if (chuteSegments.some(segment =>
      distanceToSegment(position, segment.start, segment.end) <= particle.size + 4
    )) {
      chuteHit = true;
    }

    SILO_BARRIERS.forEach(barrier => {
      if (barrier.finale && !level.finale) return;
      if (
        barrier.active &&
        pointInRect(position, barrier, particle.size)
      ) {
        barrierContacts.add(barrier.color);
        barrierPulse.set(barrier.id, now);
        particle.blockedUntil = now + 260;
        chuteHit = true;
      }
    });

    CLOGGED_AUGERS.forEach(auger => {
      if (level.tutorial) return;
      const movingPosition = getMovingAugerPosition(auger, now);
      auger.x = movingPosition.x;
      auger.y = movingPosition.y;
      const distance = Math.hypot(position.x - auger.x, position.y - auger.y);
      if (distance <= auger.radius + particle.size) {
        if (!clearedAugers.has(auger.id)) {
          const hopperCooldown = particle.hopperCooldownUntil || 0;
          if (hopperCooldown > now) return;

          augerPulse.set(auger.id, now);
          hopperImpact = true;
          particle.blockedUntil = now + 420;
          particle.hopperCooldownUntil = now + 620;
          chuteHit = true;

          const hitCount = (auger.hitCount || 0) + 1;
          auger.hitCount = hitCount;
          const clearCount = level.finale ? 12 : 18;
          if (hitCount >= clearCount) clearedAugers.add(auger.id);
        }
      }
    });
  });

  updateApertureIndicator();
}

function updateApertureIndicator() {
  if (!apertureIndicator) return;
  const laneCount = level.parallelRayCount || 3;
  const locked = apertureParticleHits.size >= laneCount;

  apertureIndicator.classList.toggle("success", locked);
  apertureIndicator.querySelector("strong").textContent = locked
    ? "APERTURE LOCK: SUCCESS"
    : `APERTURE LOCK: ${apertureParticleHits.size} / ${laneCount} PARTICLES`;
  updateTutorialProgress();
  updateGameHud();
}

function updateGameHud() {
  if (hudLevel) hudLevel.textContent = String(levelIndex + 1).padStart(2, "0");

  const laneCount = level.parallelRayCount || 3;
  const apertureCount = apertureParticleHits.size;
  const completedCollimators = level.mirrors.filter(mirror =>
    mirror.rotation === mirror.target &&
    mirror.alignment === mirror.targetAlignment &&
    mirror.aperture === mirror.targetAperture
  ).length;
  const totalObjectives = level.mirrors.length + 1;
  const objectiveProgress = Math.min(
    totalObjectives,
    completedCollimators + (apertureCount >= laneCount ? 1 : 0)
  );
  const progressPercent = totalObjectives
    ? (objectiveProgress / totalObjectives) * 100
    : 0;

  if (hudProgress) {
    hudProgress.textContent =
      `${objectiveProgress} / ${totalObjectives} OBJECTIVES`;
  }
  if (hudProgressBar) {
    hudProgressBar.style.width = `${progressPercent}%`;
  }

  if (level.tutorial) {
    if (hudPhase) hudPhase.textContent = "TUTORIAL";
  } else if (level.finale) {
    if (hudPhase) hudPhase.textContent =
      `${["RED", "AMBER", "CYAN"][barrierCyclePhase]} // 3 SEC`;
  } else {
    if (hudPhase) hudPhase.textContent =
      `${["RED", "AMBER", "CYAN"][barrierCyclePhase]}`;
  }

  if (hudObjective) {
    if (won) {
      hudObjective.textContent = "Calibration complete";
    } else if (completedCollimators < level.mirrors.length) {
      hudObjective.textContent =
        `${level.mirrors.length - completedCollimators} collimators remain`;
    } else if (apertureCount < laneCount) {
      hudObjective.textContent = `Enter ${laneCount - apertureCount} parallel rays`;
    } else {
      hudObjective.textContent = "Maintain aperture lock";
    }
  }
}

function updateTutorialProgress() {
  if (!level.tutorial || !tutorialStep || !tutorialProgress) return;

  const firstAligned = level.mirrors[0].alignment === level.mirrors[0].targetAlignment &&
    level.mirrors[0].rotation === level.mirrors[0].target;
  const secondAligned = level.mirrors[1].alignment === level.mirrors[1].targetAlignment &&
    level.mirrors[1].rotation === level.mirrors[1].target;
  const aperturesNarrow = level.mirrors.every(mirror =>
    mirror.aperture === mirror.targetAperture
  );

  let completed = 0;
  if (firstAligned) completed += 1;
  if (secondAligned) completed += 1;
  if (aperturesNarrow) completed += 1;

  tutorialProgress.textContent = `${completed} / 3 OBJECTIVES`;
  if (!firstAligned) {
    tutorialStep.textContent = "STEP 1 // ALIGN COLLIMATOR 1";
  } else if (!secondAligned) {
    tutorialStep.textContent = "STEP 2 // ALIGN COLLIMATOR 2";
  } else if (!aperturesNarrow) {
    tutorialStep.textContent = "STEP 3 // NARROW BOTH APERTURES";
  } else if (apertureParticleHits.size < (level.parallelRayCount || 3)) {
    tutorialStep.textContent =
      `STEP 4 // GUIDE RAYS // ${apertureParticleHits.size}/${level.parallelRayCount || 3}`;
  } else {
    tutorialStep.textContent = "COMPLETE // TARGET LOCKED";
  }
}

function drawGrainParticles() {
  if (grainParticles.length === 0) return;

  const now = performance.now();
  ctx.save();
  ctx.shadowColor = won ? "#fff4ad" : "#e8b84d";
  ctx.shadowBlur = won ? 12 : 7;

  grainParticles.forEach(particle => {
    if (particle.x === undefined) return;

    const mirrorHit = Array.from(mirrorPulse.values()).some(time => now - time < 180);
    ctx.fillStyle = won || mirrorHit ? "#fff3bb" : "#efc65c";
    ctx.beginPath();
    ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "rgba(109, 74, 30, 0.7)";
    ctx.beginPath();
    ctx.arc(particle.x - particle.size * 0.35, particle.y - particle.size * 0.25, particle.size * 0.35, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.restore();

  // Show brief impact sparks at live collisions.
  if (wallHit || chuteHit || targetHit) {
    ctx.save();
    ctx.strokeStyle = targetHit ? "#fff2a6" : "#e9b84d";
    ctx.lineWidth = 2;
    grainParticles.slice(0, 8).forEach((particle, index) => {
      if (particle.x === undefined) return;
      ctx.beginPath();
      ctx.moveTo(particle.x - 5, particle.y - 5);
      ctx.lineTo(particle.x + 5, particle.y + 5);
      ctx.moveTo(particle.x + 5, particle.y - 5);
      ctx.lineTo(particle.x - 5, particle.y + 5);
      ctx.stroke();
    });
    ctx.restore();
  }
}

function render() {
  calculateBeam();
  drawElevatorEnvironment();
  if (!level.tutorial) {
    drawSiloChutes();
    drawHighPressurePathways();
    drawSiloBarriers();
    drawAugerPaths();
    drawCloggedAugers();
  }
  drawGrid();
  drawWalls();
  drawBeam();
  drawParallelRays();
  drawSource();
  level.mirrors.forEach((mirror, index) => drawMirror(mirror, index));
  drawReceiver();
  drawTargetAperture();
  drawGrainParticles();
}

function resetLevel() {
  level = cloneLevel(LEVELS[levelIndex]);
  moves = 0;
  won = false;
  selectedMirrorIndex = -1;
  hoveredMirrorIndex = -1;
  barrierCycleStart = performance.now();
  winBanner.hidden = true;
  if (winTitle) winTitle.textContent = "Receiver illuminated";
  if (winDetail) winDetail.textContent = "Calibration in progress";
  if (nextButton) nextButton.textContent = "Next calibration";
  if (tutorialCard) tutorialCard.hidden = !level.tutorial;
  levelName.textContent = String(levelIndex + 1).padStart(2, "0");
  try {
    localStorage.setItem("g1640CurrentLevel", String(levelIndex));
  } catch (error) {
    // The current level remains available in memory if storage is unavailable.
  }
  levelCards.forEach((card, index) => {
    card.classList.toggle("active", index === levelIndex);
    card.classList.toggle("completed", completedLevels.has(index));
  });
  updateCollimatorControls();
  updateTutorialProgress();
  updateGameHud();
  render();
  resetParticles();
}

function updateCollimatorControls() {
  if (selectedMirrorIndex < 0) {
    selectedCollimator.textContent = "Select a collimator";
    apertureButton.textContent = "Aperture: —";
    alignmentStatus.textContent = "Click a circular collimator on the board";
    return;
  }

  const mirror = level.mirrors[selectedMirrorIndex];
  const alignmentName = mirror.alignment === -1 ? "left" : mirror.alignment === 1 ? "right" : "center";
  selectedCollimator.textContent = `Collimator ${selectedMirrorIndex + 1}`;
  apertureButton.textContent = `Aperture: ${mirror.aperture === 0 ? "narrow" : "wide"}`;
  alignmentStatus.textContent =
    `Alignment ${alignmentName} // target ${mirror.targetAlignment === -1 ? "left" : mirror.targetAlignment === 1 ? "right" : "center"}`;
}

function getCanvasPointer(event) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  return {
    x: (event.clientX - rect.left) * scaleX,
    y: (event.clientY - rect.top) * scaleY
  };
}

function findMirrorAtPoint(point) {
  const size = getCellSize();
  return level.mirrors.findIndex(mirror => {
    const center = getCellCenter(mirror.x, mirror.y);
    return Math.hypot(point.x - center.x, point.y - center.y) <= size * 0.43;
  });
}

canvas.addEventListener("mousemove", event => {
  hoveredMirrorIndex = findMirrorAtPoint(getCanvasPointer(event));
  canvas.style.cursor = hoveredMirrorIndex >= 0 ? "pointer" : "default";
  render();
});

canvas.addEventListener("mouseleave", () => {
  hoveredMirrorIndex = -1;
  canvas.style.cursor = "default";
  render();
});

canvas.addEventListener("click", event => {
  if (won) return;

  const point = getCanvasPointer(event);
  const mirrorIndex = findMirrorAtPoint(point);
  if (mirrorIndex < 0) {
    selectedMirrorIndex = -1;
    updateCollimatorControls();
    render();
    return;
  }

  const mirror = level.mirrors[mirrorIndex];
  if (selectedMirrorIndex !== mirrorIndex) {
    selectedMirrorIndex = mirrorIndex;
    alignmentStatus.textContent =
      "Selected // left/right side adjusts alignment // center rotates";
    updateCollimatorControls();
    alignmentStatus.textContent =
      "Selected // left/right side adjusts alignment // center rotates";
    render();
    resetParticles();
    return;
  } else {
    const center = getCellCenter(mirror.x, mirror.y);
    const offsetX = point.x - center.x;
    const size = getCellSize();
    let mouseAction = "";
    if (offsetX < -size * 0.12) {
      mirror.alignment = Math.max(-1, mirror.alignment - 1);
      mouseAction = "Mouse action // aligned left";
    } else if (offsetX > size * 0.12) {
      mirror.alignment = Math.min(1, mirror.alignment + 1);
      mouseAction = "Mouse action // aligned right";
    } else {
      mirror.rotation = mirror.rotation === 0 ? 1 : 0;
      mouseAction = "Mouse action // collimator rotated";
    }
    moves += 1;
    updateCollimatorControls();
    alignmentStatus.textContent = mouseAction;
  }
  render();
  resetParticles();
});

canvas.addEventListener("contextmenu", event => {
  event.preventDefault();
  if (won) return;

  const mirrorIndex = findMirrorAtPoint(getCanvasPointer(event));
  if (mirrorIndex < 0) return;

  selectedMirrorIndex = mirrorIndex;
  const mirror = level.mirrors[mirrorIndex];
  mirror.aperture = mirror.aperture === 0 ? 1 : 0;
  moves += 1;
  updateCollimatorControls();
  alignmentStatus.textContent =
    `Mouse action // aperture ${mirror.aperture === 0 ? "narrow" : "wide"}`;
  render();
  resetParticles();
});

alignLeft.addEventListener("click", () => {
  if (selectedMirrorIndex < 0) return;
  const mirror = level.mirrors[selectedMirrorIndex];
  mirror.alignment = Math.max(-1, mirror.alignment - 1);
  moves += 1;
  updateCollimatorControls();
  render();
  resetParticles();
});

alignRight.addEventListener("click", () => {
  if (selectedMirrorIndex < 0) return;
  const mirror = level.mirrors[selectedMirrorIndex];
  mirror.alignment = Math.min(1, mirror.alignment + 1);
  moves += 1;
  updateCollimatorControls();
  render();
  resetParticles();
});

apertureButton.addEventListener("click", () => {
  if (selectedMirrorIndex < 0) return;
  const mirror = level.mirrors[selectedMirrorIndex];
  mirror.aperture = mirror.aperture === 0 ? 1 : 0;
  moves += 1;
  updateCollimatorControls();
  render();
  resetParticles();
});

function alignSelectedMirror(direction) {
  if (selectedMirrorIndex < 0 || won) return;
  const mirror = level.mirrors[selectedMirrorIndex];
  mirror.alignment = Math.max(-1, Math.min(1, mirror.alignment + direction));
  moves += 1;
  updateCollimatorControls();
  render();
  resetParticles();
}

function rotateSelectedMirror() {
  if (selectedMirrorIndex < 0 || won) return;
  const mirror = level.mirrors[selectedMirrorIndex];
  mirror.rotation = mirror.rotation === 0 ? 1 : 0;
  moves += 1;
  updateCollimatorControls();
  render();
  resetParticles();
}

function toggleSelectedAperture() {
  if (selectedMirrorIndex < 0 || won) return;
  const mirror = level.mirrors[selectedMirrorIndex];
  mirror.aperture = mirror.aperture === 0 ? 1 : 0;
  moves += 1;
  updateCollimatorControls();
  render();
  resetParticles();
}

function selectCollimator(direction) {
  if (won || level.mirrors.length === 0) return;
  if (selectedMirrorIndex < 0) {
    selectedMirrorIndex = direction > 0 ? 0 : level.mirrors.length - 1;
  } else {
    selectedMirrorIndex =
      (selectedMirrorIndex + direction + level.mirrors.length) % level.mirrors.length;
  }
  updateCollimatorControls();
  render();
}

document.addEventListener("keydown", event => {
  if (gameLayout.hidden || instructionsModal.hidden === false) return;

  const gameplayKeys = [
    "ArrowLeft",
    "ArrowRight",
    "ArrowUp",
    "ArrowDown",
    "q",
    "Q",
    "e",
    "E",
    "a",
    "A",
    "d",
    "D",
    "r",
    "R"
  ];

  if (!gameplayKeys.includes(event.key)) return;
  event.preventDefault();

  if (event.key === "ArrowLeft") alignSelectedMirror(-1);
  if (event.key === "ArrowRight") alignSelectedMirror(1);
  if (event.key === "ArrowUp") selectCollimator(-1);
  if (event.key === "ArrowDown") selectCollimator(1);
  if (event.key.toLowerCase() === "q" || event.key.toLowerCase() === "e") {
    rotateSelectedMirror();
  }
  if (event.key.toLowerCase() === "a" || event.key.toLowerCase() === "d") {
    toggleSelectedAperture();
  }
  if (event.key.toLowerCase() === "r") resetLevel();
});

resetButton.addEventListener("click", resetLevel);

nextButton.addEventListener("click", () => {
  if (levelIndex < LEVELS.length - 1) {
    levelIndex += 1;
  } else {
    levelIndex = 0;
  }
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

function animate(timestamp) {
  const deltaSeconds = lastFrameTime
    ? Math.min((timestamp - lastFrameTime) / 1000, 0.034)
    : 0;
  lastFrameTime = timestamp;

  updateGrainParticles(deltaSeconds);
  updateGameHud();
  render();
  requestAnimationFrame(animate);
}

requestAnimationFrame(animate);
