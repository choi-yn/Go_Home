const IMAGE_PATH = 'image/';

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const images = {
  safy: new Image(),
  kindergarden: new Image(),
  home: new Image(),
  viruses: [],
  additives: []
};
images.safy.src = IMAGE_PATH + 'safy_re.png';
images.kindergarden.src = IMAGE_PATH + 'kindergarden.png';
images.home.src = IMAGE_PATH + 'home.png';
for (let i = 1; i <= 5; i++) {
  const img = new Image();
  img.src = IMAGE_PATH + `virus${i}.png`;
  images.viruses.push(img);
}
const extraVirus3 = new Image();
extraVirus3.src = IMAGE_PATH + 'virus3.png';
images.viruses.push(extraVirus3);
const extraVirus4 = new Image();
extraVirus4.src = IMAGE_PATH + 'virus4.png';
images.viruses.push(extraVirus4);
for (let i = 1; i <= 2; i++) {
  const img = new Image();
  img.src = IMAGE_PATH + `additives${i}.png`;
  images.additives.push(img);
}
const extraAdd1 = new Image();
extraAdd1.src = IMAGE_PATH + 'additives1.png';
images.additives.push(extraAdd1);
const extraAdd2 = new Image();
extraAdd2.src = IMAGE_PATH + 'additives2.png';
images.additives.push(extraAdd2);

const successSound = document.getElementById('successSound');
const errorSound = document.getElementById('errorSound');

const SAFY_SIZE = 70;
const VIRUS_SIZE = 50;
const ADDITIVE_SIZE = 50;
const KINDERGARDEN_SIZE = 95;
const HOME_SIZE = 95;

const LEVEL_CONFIG = {
  1: {
    virusCount: 4,
    additiveCount: 2,
    virusSpeed: 1.3,
    additiveSpeed: 1.05,
    gyroSensitivity: 0.07,
    keyboardSpeed: 1.8,
    safeDistance: 120,
    gracePeriod: 2500
  },
  2: {
    virusCount: 6,
    additiveCount: 3,
    virusSpeed: 1.5,
    additiveSpeed: 1.2,
    gyroSensitivity: 0.08,
    keyboardSpeed: 2,
    safeDistance: 120,
    gracePeriod: 2000
  },
  3: {
    virusCount: 7,
    additiveCount: 4,
    virusSpeed: 1.5,
    additiveSpeed: 1.2,
    gyroSensitivity: 0.08,
    keyboardSpeed: 2,
    safeDistance: 120,
    gracePeriod: 2000
  }
};

const kindergardenPos = { x: 30, y: 30 };
const homePos = {
  x: canvas.width - HOME_SIZE - 30,
  y: canvas.height - HOME_SIZE - 30
};

let currentLevel = null;
let levelConfig = null;
let viruses = [];
let additives = [];
let safy = { x: 0, y: 0, vx: 0, vy: 0 };
let gameEnded = false;
let gameStarted = false;
let gameStartTime = 0;
let loaded = 0;
let gameLoopRunning = false;

const totalImages = 3 + images.viruses.length + images.additives.length;
const startOverlay = document.getElementById('startOverlay');

function randomPos(size) {
  let x, y;
  do {
    x = Math.random() * (canvas.width - size);
    y = Math.random() * (canvas.height - size);
  } while (
    (x < kindergardenPos.x + KINDERGARDEN_SIZE && x + size > kindergardenPos.x &&
      y < kindergardenPos.y + KINDERGARDEN_SIZE && y + size > kindergardenPos.y) ||
    (x < homePos.x + HOME_SIZE && x + size > homePos.x &&
      y < homePos.y + HOME_SIZE && y + size > homePos.y)
  );
  return { x, y };
}

function keepAwayFromKindergarden(obj, size) {
  const safeDistance = levelConfig.safeDistance;
  const kindergardenCenterX = kindergardenPos.x + KINDERGARDEN_SIZE / 2;
  const kindergardenCenterY = kindergardenPos.y + KINDERGARDEN_SIZE / 2;

  const distanceX = Math.abs(obj.x + size / 2 - kindergardenCenterX);
  const distanceY = Math.abs(obj.y + size / 2 - kindergardenCenterY);

  if (distanceX < safeDistance && distanceY < safeDistance) {
    if (obj.x < kindergardenCenterX) {
      obj.x = kindergardenCenterX - safeDistance - size / 2;
    } else {
      obj.x = kindergardenCenterX + safeDistance - size / 2;
    }
    if (obj.y < kindergardenCenterY) {
      obj.y = kindergardenCenterY - safeDistance - size / 2;
    } else {
      obj.y = kindergardenCenterY + safeDistance - size / 2;
    }
  }
}

function createViruses() {
  return Array.from({ length: levelConfig.virusCount }, (_, i) => {
    const pos = randomPos(VIRUS_SIZE);
    const imgIndex = i % images.viruses.length;
    return {
      x: pos.x,
      y: pos.y,
      vx: (Math.random() - 0.5) * levelConfig.virusSpeed,
      vy: (Math.random() - 0.5) * levelConfig.virusSpeed,
      img: images.viruses[imgIndex],
      angle: (imgIndex === 2 || imgIndex === 3 || imgIndex === 5 || imgIndex === 6)
        ? Math.random() * Math.PI * 2
        : 0
    };
  });
}

function createAdditives() {
  return Array.from({ length: levelConfig.additiveCount }, (_, i) => {
    const pos = randomPos(ADDITIVE_SIZE);
    return {
      x: pos.x,
      y: pos.y,
      vx: (Math.random() - 0.5) * levelConfig.additiveSpeed,
      vy: (Math.random() - 0.5) * levelConfig.additiveSpeed,
      img: images.additives[i % images.additives.length]
    };
  });
}

function resetSafy() {
  safy.x = kindergardenPos.x + KINDERGARDEN_SIZE / 2 - SAFY_SIZE / 2 + 40;
  safy.y = kindergardenPos.y + KINDERGARDEN_SIZE / 2 - SAFY_SIZE / 2;
  safy.vx = 0;
  safy.vy = 0;
}

function resetObstacles() {
  viruses.forEach((v, i) => {
    const pos = randomPos(VIRUS_SIZE);
    v.x = pos.x;
    v.y = pos.y;
    v.vx = (Math.random() - 0.5) * levelConfig.virusSpeed;
    v.vy = (Math.random() - 0.5) * levelConfig.virusSpeed;
    if (v.angle !== undefined && v.angle !== 0) {
      v.angle = Math.random() * Math.PI * 2;
    }
  });
  additives.forEach(a => {
    const pos = randomPos(ADDITIVE_SIZE);
    a.x = pos.x;
    a.y = pos.y;
    a.vx = (Math.random() - 0.5) * levelConfig.additiveSpeed;
    a.vy = (Math.random() - 0.5) * levelConfig.additiveSpeed;
  });
}

function initLevel(level) {
  currentLevel = level;
  levelConfig = LEVEL_CONFIG[level];
  viruses = createViruses();
  additives = createAdditives();
  resetSafy();
  gameEnded = false;
  gameLoopRunning = false;
}

window.addEventListener('deviceorientation', function(event) {
  if (!levelConfig || event.gamma == null || event.beta == null) return;

  const sensitivity = levelConfig.gyroSensitivity;
  const isLandscape = window.innerWidth > window.innerHeight;

  if (isLandscape) {
    safy.vx = event.beta * sensitivity;
    safy.vy = -event.gamma * sensitivity;
  } else {
    safy.vx = event.gamma * sensitivity;
    safy.vy = event.beta * sensitivity;
  }
});

document.addEventListener('keydown', function(e) {
  if (!levelConfig) return;
  const speed = levelConfig.keyboardSpeed;
  if (e.key === 'ArrowLeft') safy.x -= speed;
  if (e.key === 'ArrowRight') safy.x += speed;
  if (e.key === 'ArrowUp') safy.y -= speed;
  if (e.key === 'ArrowDown') safy.y += speed;
});

function isCollide(a, b, sizeA, sizeB) {
  return (
    a.x < b.x + sizeB &&
    a.x + sizeA > b.x &&
    a.y < b.y + sizeB &&
    a.y + sizeA > b.y
  );
}

function isImageReady(img) {
  return img.complete && img.naturalWidth > 0;
}

function drawImageSafe(img, x, y, w, h, fallbackColor) {
  if (isImageReady(img)) {
    ctx.drawImage(img, x, y, w, h);
  } else {
    ctx.fillStyle = fallbackColor;
    ctx.fillRect(x, y, w, h);
  }
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  drawImageSafe(images.kindergarden, kindergardenPos.x, kindergardenPos.y, KINDERGARDEN_SIZE, KINDERGARDEN_SIZE, '#ffd54f');
  ctx.font = 'bold 18px "Noto Sans KR", sans-serif';
  ctx.fillStyle = '#ff7f50';
  ctx.textAlign = 'center';
  ctx.fillText('유치원', kindergardenPos.x + KINDERGARDEN_SIZE / 2, kindergardenPos.y - 2);

  drawImageSafe(images.home, homePos.x, homePos.y, HOME_SIZE, HOME_SIZE, '#64b5f6');
  ctx.font = 'bold 18px "Noto Sans KR", sans-serif';
  ctx.fillStyle = '#2196f3';
  ctx.textAlign = 'center';
  ctx.fillText('집', homePos.x + HOME_SIZE / 2, homePos.y + HOME_SIZE + 14);

  viruses.forEach(v => {
    if (v.img.src.includes('virus3.png') || v.img.src.includes('virus4.png')) {
      ctx.save();
      ctx.translate(v.x + VIRUS_SIZE / 2, v.y + VIRUS_SIZE / 2);
      ctx.rotate(v.angle || 0);
      drawImageSafe(v.img, -VIRUS_SIZE / 2, -VIRUS_SIZE / 2, VIRUS_SIZE, VIRUS_SIZE, '#ef5350');
      ctx.restore();
    } else {
      drawImageSafe(v.img, v.x, v.y, VIRUS_SIZE, VIRUS_SIZE, '#ef5350');
    }
  });

  additives.forEach(a => {
    drawImageSafe(a.img, a.x, a.y, ADDITIVE_SIZE, ADDITIVE_SIZE, '#ab47bc');
  });

  drawImageSafe(images.safy, safy.x, safy.y, SAFY_SIZE, SAFY_SIZE, '#ffb6b9');
}

function update() {
  if (gameEnded) return;

  safy.x += safy.vx;
  safy.y += safy.vy;
  safy.x = Math.max(0, Math.min(canvas.width - SAFY_SIZE, safy.x));
  safy.y = Math.max(0, Math.min(canvas.height - SAFY_SIZE, safy.y));

  viruses.forEach(v => {
    v.x += v.vx;
    v.y += v.vy;
    if (v.x < 0 || v.x > canvas.width - VIRUS_SIZE) v.vx *= -1;
    if (v.y < 0 || v.y > canvas.height - VIRUS_SIZE) v.vy *= -1;

    if (gameStarted && Date.now() - gameStartTime < levelConfig.gracePeriod) {
      keepAwayFromKindergarden(v, VIRUS_SIZE);
    }
    if (v.img.src.includes('virus3.png')) {
      v.angle = (v.angle || 0) + 0.03;
    } else if (v.img.src.includes('virus4.png')) {
      v.angle = (v.angle || 0) - 0.015;
    }
  });

  additives.forEach(a => {
    a.x += a.vx;
    a.y += a.vy;
    if (a.x < 0 || a.x > canvas.width - ADDITIVE_SIZE) a.vx *= -1;
    if (a.y < 0 || a.y > canvas.height - ADDITIVE_SIZE) a.vy *= -1;

    if (gameStarted && Date.now() - gameStartTime < levelConfig.gracePeriod) {
      keepAwayFromKindergarden(a, ADDITIVE_SIZE);
    }
  });

  for (const v of viruses) {
    if (isCollide(safy, v, SAFY_SIZE, VIRUS_SIZE)) {
      errorSound.currentTime = 0;
      errorSound.play();
      resetSafy();
      resetObstacles();
      return;
    }
  }
  for (const a of additives) {
    if (isCollide(safy, a, SAFY_SIZE, ADDITIVE_SIZE)) {
      errorSound.currentTime = 0;
      errorSound.play();
      resetSafy();
      resetObstacles();
      return;
    }
  }

  if (isCollide(safy, homePos, SAFY_SIZE, HOME_SIZE)) {
    gameEnded = true;
    successSound.currentTime = 0;
    successSound.play();
    setTimeout(() => {
      document.getElementById('successModal').style.display = 'block';
    }, 1200);
  }
}

function gameLoop() {
  update();
  draw();
  if (!gameEnded) requestAnimationFrame(gameLoop);
}

function startGameLoop() {
  if (gameLoopRunning) return;
  gameLoopRunning = true;
  gameLoop();
}

function markImageLoaded() {
  loaded++;
  if (loaded >= totalImages && startOverlay.style.display === 'none') {
    startGameLoop();
  }
}

function setupImage(img) {
  if (img.complete) {
    markImageLoaded();
  } else {
    img.onload = markImageLoaded;
    img.onerror = markImageLoaded;
  }
}

setupImage(images.safy);
setupImage(images.kindergarden);
setupImage(images.home);
images.viruses.forEach(setupImage);
images.additives.forEach(setupImage);

function unlockAudio() {
  successSound.play().catch(() => {});
  successSound.pause();
}

function startLevel(level) {
  initLevel(level);
  unlockAudio();
  successSound.currentTime = 0;
  successSound.play();
  startOverlay.style.display = 'none';
  gameStarted = true;
  gameStartTime = Date.now();

  if (loaded >= totalImages) {
    startGameLoop();
  } else {
    setTimeout(function() {
      if (!gameLoopRunning && startOverlay.style.display === 'none') {
        loaded = totalImages;
        startGameLoop();
      }
    }, 3000);
  }
}

document.querySelectorAll('.level-btn').forEach(btn => {
  btn.onclick = function() {
    startLevel(Number(this.dataset.level));
  };
});

document.getElementById('modalOkBtn').onclick = function() {
  document.getElementById('successModal').style.display = 'none';
  location.reload();
};
