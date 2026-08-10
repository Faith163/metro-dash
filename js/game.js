(function (root) {
  const api = (root.MetroDash = root.MetroDash || {});
  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");

  api.state = {
    mode: "menu",
    score: 0,
    coins: 0,
    speedMultiplier: 1,
    lastTime: 0,
    isRunning: false,
    sceneOffset: 0,
    skyOffset: 0,
    clouds: [],
    shieldActive: false,
    activePowerUp: null,
    powerUpTimer: 0,
    distance: 0,
    shake: 0,
    particles: [],
    trail: [],
  };

  api.highScore = api.loadHighScore();

  const roadCenter = canvas.width / 2;
  const roadLeft = roadCenter - 180;
  const roadRight = roadCenter + 180;
  const laneWidth = (roadRight - roadLeft) / 3;
  const lanePositions = [roadLeft + 20, roadLeft + laneWidth + 20, roadLeft + laneWidth * 2 + 20];
  const player = new api.Player(lanePositions[1], 330, 48, 70, {
    lanePositions,
    roadBounds: { min: roadLeft + 2, max: roadRight - 48 },
  });
  const obstacleSpawner = new api.ObstacleSpawner();
  const coinSpawner = new api.CoinSpawner();
  const powerUpSpawner = new api.PowerUpSpawner();

  function seedClouds() {
    api.state.clouds = Array.from({ length: 7 }, (_, index) => ({
      x: 80 + index * 140,
      y: 70 + (index % 3) * 50,
      size: 28 + (index % 4) * 10,
      speed: 0.4 + (index % 3) * 0.15,
    }));
  }

  function resetLevel() {
    player.y = 330;
    player.velocityY = 0;
    player.isJumping = false;
    player.isSliding = false;
    player.slideTimer = 0;
    player.resetLane();
    obstacleSpawner.obstacles = [];
    coinSpawner.coins = [];
    powerUpSpawner.powerUps = [];
    api.state.score = 0;
    api.state.coins = 0;
    api.state.speedMultiplier = 1;
    api.state.sceneOffset = 0;
    api.state.shieldActive = false;
    api.state.activePowerUp = null;
    api.state.distance = 0;
    api.state.powerUpTimer = 0;
    api.state.skyOffset = 0;
    api.state.shake = 0;
    api.state.particles = [];
    api.state.trail = [];
    seedClouds();
  }

  function handleInput() {
    if (api.state.mode !== "playing") return;

    if (root.innerWidth < 700) {
      const keys = root.__keys || {};
      if (keys.ArrowDown) {
        player.slide();
      } else {
        player.stopSlide();
      }
    }
  }

  function updateScene(delta) {
    const speed = api.state.speedMultiplier;
    api.state.sceneOffset = (api.state.sceneOffset + delta * 0.18 * speed) % 120;
    api.state.skyOffset = (api.state.skyOffset + delta * 0.01) % 1000;
    api.state.shake = Math.max(0, api.state.shake - delta * 0.0025);

    api.state.clouds.forEach((cloud) => {
      cloud.x -= delta * 0.03 * cloud.speed;
      if (cloud.x < -120) {
        cloud.x = canvas.width + 70;
        cloud.y = 40 + Math.random() * 120;
      }
    });

    api.state.particles = api.state.particles.filter((particle) => particle.life > 0);
    api.state.particles.forEach((particle) => {
      particle.x += particle.vx * delta * 0.06;
      particle.y += particle.vy * delta * 0.06;
      particle.life -= delta * 0.0018;
      particle.size *= 0.995;
    });

    if (Math.random() < 0.08 + (api.state.speedMultiplier - 1) * 0.03) {
      api.state.particles.push({
        x: player.x + 14 + Math.random() * 20,
        y: player.y + player.height * 0.95,
        vx: -0.8 - Math.random() * 0.6,
        vy: 0.2 + Math.random() * 0.4,
        life: 0.65 + Math.random() * 0.25,
        size: 1.2 + Math.random() * 1.8,
      });
    }

    api.state.trail = api.state.trail.slice(-24);
    api.state.trail.push({ x: player.x + player.width / 2, y: player.y + player.height * 0.9, life: 1 });
    api.state.trail = api.state.trail.filter((segment) => segment.life > 0).map((segment) => ({ ...segment, life: segment.life - 0.04 }));
  }

  function update(delta) {
    handleInput();
    if (api.state.mode !== "playing") return;

    player.update(delta);
    api.state.speedMultiplier = 1 + Math.min(2.6, api.state.score / 500);
    updateScene(delta);
    obstacleSpawner.update(delta, api.state.speedMultiplier, lanePositions, canvas.width);
    coinSpawner.update(delta, api.state.speedMultiplier);
    powerUpSpawner.update(delta, api.state.speedMultiplier);

    if (api.state.activePowerUp && api.state.powerUpTimer > 0) {
      api.state.powerUpTimer -= delta;
      if (api.state.powerUpTimer <= 0) {
        api.state.activePowerUp = null;
        api.state.powerUpTimer = 0;
      }
    }

    api.state.score += delta * 0.03 * api.state.speedMultiplier;
    api.state.distance += delta * 0.04 * api.state.speedMultiplier;

    for (const obstacle of obstacleSpawner.obstacles) {
      const playerRect = player.getRect();
      const obstacleRect = obstacle.getRect();
      if (playerRect.x < obstacleRect.x + obstacleRect.width && playerRect.x + playerRect.width > obstacleRect.x && playerRect.y < obstacleRect.y + obstacleRect.height && playerRect.y + playerRect.height > obstacleRect.y) {
        if (api.state.shieldActive) {
          api.state.shieldActive = false;
          obstacle.x = -200;
          api.state.shake = 10;
          api.audio.play("jump");
        } else {
          api.state.shake = 18;
          endGame();
          break;
        }
      }
    }

    for (const coin of coinSpawner.coins) {
      if (coin.collected) continue;
      if (player.getRect().x < coin.getRect().x + coin.getRect().width && player.getRect().x + player.getRect().width > coin.getRect().x && player.getRect().y < coin.getRect().y + coin.getRect().height && player.getRect().y + player.getRect().height > coin.getRect().y) {
        coin.collected = true;
        const reward = api.state.activePowerUp === "double" ? 40 : 20;
        api.state.score += reward;
        api.state.coins += 1;
        api.addCoinsToWallet(1);
        coin.sparkle = 1;
        api.state.particles.push({ x: coin.x, y: coin.y, vx: (Math.random() - 0.5) * 1.5, vy: -1.2, life: 1, size: 3 });
        api.audio.play("coin");
        api.ui.updateMenuStats(api.highScore, api.getWalletCoins());
      }
    }

    for (const powerUp of powerUpSpawner.powerUps) {
      if (powerUp.collected) continue;
      if (player.getRect().x < powerUp.getRect().x + powerUp.getRect().width && player.getRect().x + player.getRect().width > powerUp.getRect().x && player.getRect().y < powerUp.getRect().y + powerUp.getRect().height && player.getRect().y + player.getRect().height > powerUp.getRect().y) {
        powerUp.collected = true;
        api.state.activePowerUp = powerUp.type;
        api.state.powerUpTimer = 6000;
        if (powerUp.type === "shield") {
          api.state.shieldActive = true;
        }
        api.audio.play("start");
      }
    }

    if (api.state.score > api.highScore) {
      api.highScore = api.state.score;
      api.saveHighScore(api.highScore);
      api.ui.updateMenuStats(api.highScore, api.state.coins);
    }

    api.ui.updateHud(api.state.score, api.highScore, "Surging through the city");
  }

  function drawParticles() {
    ctx.save();
    api.state.particles.forEach((particle) => {
      const alpha = Math.max(0, particle.life);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = particle.life > 0.5 ? "#ffd36b" : "#ffffff";
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }

  function drawTrail() {
    if (!api.state.trail.length) return;
    ctx.save();
    api.state.trail.forEach((segment, index) => {
      const alpha = segment.life * 0.35;
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = index % 2 === 0 ? "rgba(39,208,255,0.9)" : "rgba(124,92,255,0.7)";
      ctx.lineWidth = 2 + (1 - segment.life) * 2;
      ctx.beginPath();
      ctx.moveTo(segment.x, segment.y);
      ctx.lineTo(segment.x - 12, segment.y + 8);
      ctx.stroke();
    });
    ctx.restore();
  }

  function drawSky() {
    const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
    gradient.addColorStop(0, "#050816");
    gradient.addColorStop(0.48, "#17284b");
    gradient.addColorStop(1, "#0a1230");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const glow = ctx.createRadialGradient(canvas.width * 0.78, 140 + api.state.skyOffset * 0.02, 0, canvas.width * 0.78, 140, 220);
    glow.addColorStop(0, "rgba(255, 219, 121, 0.45)");
    glow.addColorStop(1, "rgba(255, 219, 121, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = "rgba(255,255,255,0.16)";
    for (let i = 0; i < 24; i += 1) {
      const x = (i * 67 + api.state.skyOffset * 0.1) % canvas.width;
      const y = 40 + (i % 7) * 32;
      ctx.fillRect(x, y, 2, 2);
    }
  }

  function drawClouds() {
    ctx.save();
    api.state.clouds.forEach((cloud) => {
      ctx.beginPath();
      ctx.arc(cloud.x, cloud.y, cloud.size * 0.5, 0, Math.PI * 2);
      ctx.arc(cloud.x + cloud.size * 0.35, cloud.y - cloud.size * 0.2, cloud.size * 0.4, 0, Math.PI * 2);
      ctx.arc(cloud.x + cloud.size * 0.7, cloud.y + cloud.size * 0.1, cloud.size * 0.34, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(255,255,255,0.2)";
      ctx.fill();
    });
    ctx.restore();
  }

  function drawBuildings() {
    ctx.save();
    for (let i = 0; i < 10; i += 1) {
      const x = ((i * 150) - (api.state.sceneOffset * 0.6)) % (canvas.width + 170) - 80;
      const height = 90 + (i % 4) * 45;
      const width = 64 + (i % 3) * 18;
      const y = 300 - height + 18;
      const gradient = ctx.createLinearGradient(x, y, x, y + height);
      gradient.addColorStop(0, "#131d3d");
      gradient.addColorStop(1, "#070b18");
      ctx.fillStyle = gradient;
      ctx.fillRect(x, y, width, height);
      ctx.fillStyle = "rgba(255,255,255,0.08)";
      for (let win = 0; win < 4; win += 1) {
        ctx.fillRect(x + 12 + win * 12, y + 20 + (win % 2) * 16, 6, 10);
      }
    }
    ctx.restore();
  }

  function drawTrees() {
    ctx.save();
    for (let i = 0; i < 10; i += 1) {
      const x = ((i * 140) - (api.state.sceneOffset * 0.3)) % (canvas.width + 160) - 80;
      const y = 390 + (i % 2) * 12;
      ctx.fillStyle = "#2f241d";
      ctx.fillRect(x, y, 10, 40);
      ctx.beginPath();
      ctx.arc(x + 5, y - 6, 18, 0, Math.PI * 2);
      ctx.arc(x + 16, y - 2, 16, 0, Math.PI * 2);
      ctx.arc(x - 8, y - 2, 16, 0, Math.PI * 2);
      ctx.fillStyle = "#2ca34f";
      ctx.fill();
    }
    ctx.restore();
  }

  function drawStreetLights() {
    ctx.save();
    for (let i = 0; i < 8; i += 1) {
      const y = 220 + i * 48 + (api.state.sceneOffset % 48);
      drawLight(110, y);
      drawLight(canvas.width - 110, y);
    }
    ctx.restore();
  }

  function drawLight(x, y) {
    ctx.fillStyle = "#1f243d";
    ctx.fillRect(x - 4, y, 8, 140);
    ctx.beginPath();
    ctx.arc(x, y + 12, 14, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(39, 208, 255, 0.2)";
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y + 12, 8, 0, Math.PI * 2);
    ctx.fillStyle = "#ffe08f";
    ctx.fill();
  }

  function drawRoad() {
    const roadTopY = 240;
    const roadBottomY = 486;
    const topWidth = 260;
    const bottomWidth = 730;
    const leftTop = canvas.width / 2 - topWidth / 2;
    const rightTop = canvas.width / 2 + topWidth / 2;
    const leftBottom = canvas.width / 2 - bottomWidth / 2;
    const rightBottom = canvas.width / 2 + bottomWidth / 2;

    ctx.save();
    ctx.fillStyle = "#0f182d";
    ctx.beginPath();
    ctx.moveTo(leftTop, roadTopY);
    ctx.lineTo(rightTop, roadTopY);
    ctx.lineTo(rightBottom, roadBottomY);
    ctx.lineTo(leftBottom, roadBottomY);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#33415d";
    ctx.beginPath();
    ctx.moveTo(leftTop - 26, roadTopY + 6);
    ctx.lineTo(rightTop + 26, roadTopY + 6);
    ctx.lineTo(rightBottom + 28, roadBottomY + 2);
    ctx.lineTo(leftBottom - 28, roadBottomY + 2);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = "#f1c46d";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(leftTop - 18, roadTopY + 8);
    ctx.lineTo(rightTop + 18, roadTopY + 8);
    ctx.lineTo(rightBottom + 24, roadBottomY + 4);
    ctx.lineTo(leftBottom - 24, roadBottomY + 4);
    ctx.closePath();
    ctx.stroke();

    const laneCount = 3;
    for (let lane = 1; lane < laneCount; lane += 1) {
      const t = lane / laneCount;
      const xTop = leftTop + (rightTop - leftTop) * t;
      const xBottom = leftBottom + (rightBottom - leftBottom) * t;
      ctx.strokeStyle = "rgba(255,255,255,0.8)";
      ctx.lineWidth = 4;
      ctx.setLineDash([18, 24]);
      ctx.lineDashOffset = -api.state.sceneOffset * 1.4;
      ctx.beginPath();
      ctx.moveTo(xTop, roadTopY + 18);
      ctx.lineTo(xBottom, roadBottomY - 18);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.restore();
  }

  function drawPlayer() {
    player.draw(ctx);
  }

  function drawObstacles() {
    obstacleSpawner.obstacles.forEach((obstacle) => {
      obstacle.draw(ctx);
    });
  }

  function drawCoins() {
    coinSpawner.coins.forEach((coin) => {
      if (coin.collected) return;
      coin.draw(ctx);
    });
  }

  function drawPowerUps() {
    powerUpSpawner.powerUps.forEach((powerUp) => {
      if (!powerUp.collected) {
        powerUp.draw(ctx);
      }
    });
  }

  function draw() {
    ctx.save();
    ctx.translate((Math.random() - 0.5) * api.state.shake, (Math.random() - 0.5) * api.state.shake);
    drawSky();
    drawClouds();
    drawBuildings();
    drawTrees();
    drawStreetLights();
    drawRoad();
    drawTrail();
    drawCoins();
    drawPowerUps();
    drawObstacles();
    drawParticles();
    drawPlayer();
    ctx.restore();
  }

  function loop(timestamp) {
    if (!api.state.lastTime) {
      api.state.lastTime = timestamp;
    }
    const delta = Math.min(33, timestamp - api.state.lastTime);
    api.state.lastTime = timestamp;
    update(delta);
    draw();
    requestAnimationFrame(loop);
  }

  function startGame() {
    resetLevel();
    api.state.mode = "playing";
    api.ui.hideOverlay();
    api.audio.play("start");
    api.ui.updateMenuStats(api.highScore, api.getWalletCoins());
    api.ui.updateHud(api.state.score, api.highScore, "Surging through the city", api.state.distance, api.state.coins, api.state.speedMultiplier, api.state.activePowerUp ? api.state.activePowerUp : "None");
    if (!api.state.isRunning) {
      api.state.isRunning = true;
      requestAnimationFrame(loop);
    }
  }

  function endGame() {
    const previousHighScore = api.highScore;
    if (api.state.score > api.highScore) {
      api.highScore = api.state.score;
      api.saveHighScore(api.highScore);
    }
    api.state.mode = "gameover";
    api.audio.play("gameover");
    api.menu.setState("gameover", {
      score: api.state.score,
      distance: api.state.distance,
      coins: api.state.coins,
      highScore: api.highScore,
      newHighScore: api.state.score > previousHighScore,
    });
  }

  function togglePause() {
    if (api.state.mode === "paused") {
      api.state.mode = "playing";
      api.ui.hideOverlay();
      api.ui.updateHud(api.state.score, api.highScore, "Surging through the city", api.state.distance, api.state.coins, api.state.speedMultiplier, api.state.activePowerUp ? api.state.activePowerUp : "None");
    } else if (api.state.mode === "playing") {
      api.state.mode = "paused";
      api.menu.setState("paused");
    }
  }

  api.startGame = startGame;
  api.togglePause = togglePause;
  api.endGame = endGame;
  api.resetRun = resetLevel;

  const isTouchDevice = () => {
    return (
      typeof window !== "undefined" &&
      (navigator.maxTouchPoints > 0 ||
        navigator.msMaxTouchPoints > 0 ||
        (window.matchMedia && window.matchMedia("(pointer:coarse)").matches))
    );
  };

  const mobileControls = document.getElementById("mobileControls");
  const mobileLeftBtn = document.getElementById("mobileLeftBtn");
  const mobileRightBtn = document.getElementById("mobileRightBtn");
  const mobileJumpBtn = document.getElementById("mobileJumpBtn");
  const mobileSlideBtn = document.getElementById("mobileSlideBtn");

  if (isTouchDevice()) {
    mobileControls?.classList.add("active");
  }

  if (mobileLeftBtn) {
    mobileLeftBtn.addEventListener("touchstart", (e) => {
      e.preventDefault();
      if (api.state.mode === "playing") {
        player.changeLane(-1);
      }
    });
    mobileLeftBtn.addEventListener("click", () => {
      if (api.state.mode === "playing") {
        player.changeLane(-1);
      }
    });
  }

  if (mobileRightBtn) {
    mobileRightBtn.addEventListener("touchstart", (e) => {
      e.preventDefault();
      if (api.state.mode === "playing") {
        player.changeLane(1);
      }
    });
    mobileRightBtn.addEventListener("click", () => {
      if (api.state.mode === "playing") {
        player.changeLane(1);
      }
    });
  }

  if (mobileJumpBtn) {
    mobileJumpBtn.addEventListener("touchstart", (e) => {
      e.preventDefault();
      if (api.state.mode === "playing") {
        player.jump();
      }
    });
    mobileJumpBtn.addEventListener("click", () => {
      if (api.state.mode === "playing") {
        player.jump();
      }
    });
  }

  if (mobileSlideBtn) {
    let isSliding = false;
    mobileSlideBtn.addEventListener("touchstart", (e) => {
      e.preventDefault();
      if (api.state.mode === "playing" && !isSliding) {
        player.slide();
        isSliding = true;
      }
    });
    mobileSlideBtn.addEventListener("touchend", (e) => {
      e.preventDefault();
      player.stopSlide();
      isSliding = false;
    });
    mobileSlideBtn.addEventListener("mousedown", () => {
      if (api.state.mode === "playing" && !isSliding) {
        player.slide();
        isSliding = true;
      }
    });
    mobileSlideBtn.addEventListener("mouseup", () => {
      player.stopSlide();
      isSliding = false;
    });
  }

  root.addEventListener("keydown", (event) => {
    const code = event.code;
    if (code === "Space" || code === "ArrowUp") {
      event.preventDefault();
      if (api.state.mode === "playing") {
        player.jump();
      }
    }

    if (code === "ArrowLeft") {
      event.preventDefault();
      if (api.state.mode === "playing") {
        player.changeLane(-1);
      }
    }

    if (code === "ArrowRight") {
      event.preventDefault();
      if (api.state.mode === "playing") {
        player.changeLane(1);
      }
    }

    if (code === "ArrowDown") {
      event.preventDefault();
      if (api.state.mode === "playing") {
        player.slide();
      }
    }

    if (code === "Escape") {
      event.preventDefault();
      if (api.state.mode === "playing" || api.state.mode === "paused") {
        togglePause();
      }
    }
  });

  root.addEventListener("keyup", (event) => {
    if (event.code === "ArrowDown") {
      player.stopSlide();
    }
  });

  root.__keys = {};
  root.addEventListener("keydown", (event) => {
    root.__keys[event.key] = true;
  });
  root.addEventListener("keyup", (event) => {
    root.__keys[event.key] = false;
  });

  api.ui.init();
  api.menu.setState("menu");
  api.ui.updateHud(api.state.score, api.highScore, "Ready to sprint");
  seedClouds();
  draw();
})(window);
