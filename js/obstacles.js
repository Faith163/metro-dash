(function (root) {
  const api = (root.MetroDash = root.MetroDash || {});

  api.Obstacle = class Obstacle {
    constructor(x, y, width, height, type = "barrier", laneIndex = 0) {
      this.x = x;
      this.y = y;
      this.width = width;
      this.height = height;
      this.type = type;
      this.laneIndex = laneIndex;
      this.speed = 0.28;
      this.bob = Math.random() * 12;
    }

    update(delta) {
      this.x -= this.speed * delta;
      this.bob += delta * 0.003;
    }

    getRect() {
      return {
        x: this.x,
        y: this.y,
        width: this.width,
        height: this.height,
      };
    }

    draw(ctx) {
      ctx.save();
      ctx.translate(this.x, this.y);

      if (this.type === "cone") {
        ctx.fillStyle = "#ff8a00";
        ctx.beginPath();
        ctx.moveTo(15, 0);
        ctx.lineTo(30, 40);
        ctx.lineTo(0, 40);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(8, 36, 14, 8);
      } else if (this.type === "car") {
        ctx.fillStyle = "#6d7cff";
        ctx.fillRect(0, 8, 46, 28);
        ctx.fillStyle = "#f5f7ff";
        ctx.fillRect(8, 14, 12, 10);
        ctx.fillRect(26, 14, 12, 10);
        ctx.fillStyle = "#0b1225";
        ctx.fillRect(8, 2, 30, 8);
      } else if (this.type === "construction") {
        ctx.fillStyle = "#ff7f2a";
        ctx.fillRect(0, 10, 46, 22);
        ctx.fillStyle = "#ffe7b4";
        ctx.fillRect(8, 0, 6, 32);
        ctx.fillRect(32, 0, 6, 32);
      } else if (this.type === "bus") {
        ctx.fillStyle = "#2d4069";
        ctx.fillRect(0, 0, 74, 38);
        ctx.fillStyle = "#f4f7ff";
        ctx.fillRect(10, 8, 16, 12);
        ctx.fillRect(32, 8, 16, 12);
        ctx.fillRect(54, 8, 12, 12);
        ctx.fillStyle = "#ffcd4c";
        ctx.fillRect(14, 34, 12, 6);
        ctx.fillRect(56, 34, 12, 6);
      } else {
        ctx.fillStyle = "#1e2a50";
        ctx.fillRect(0, 12, 34, 30);
        ctx.fillStyle = "#ffda5b";
        ctx.fillRect(6, 0, 22, 12);
        ctx.fillRect(6, 42, 22, 8);
      }

      ctx.restore();
    }
  };

  api.ObstacleSpawner = class ObstacleSpawner {
    constructor() {
      this.timer = 0;
      this.interval = 1200;
      this.obstacles = [];
    }

    update(delta, speedMultiplier, lanePositions, spawnWidth) {
      this.timer += delta * speedMultiplier;
      if (this.timer >= this.interval) {
        this.spawn(lanePositions, spawnWidth);
        this.timer = 0;
      }

      this.obstacles = this.obstacles.filter((item) => item.x + item.width > -80);
      this.obstacles.forEach((item) => item.update(delta * speedMultiplier));
    }

    spawn(lanePositions = [], spawnWidth = 960) {
      const availableLanes = lanePositions
        .map((_, index) => index)
        .filter((laneIndex) => !this.obstacles.some((item) => item.laneIndex === laneIndex && item.x > 80 && item.x < spawnWidth - 140));

      if (availableLanes.length === 0) {
        return;
      }

      const laneIndex = availableLanes[Math.floor(Math.random() * availableLanes.length)];
      const typeOptions = ["barrier", "cone", "car", "construction", "bus"];
      const type = typeOptions[Math.floor(Math.random() * typeOptions.length)];
      const width = type === "bus" ? 74 : type === "car" ? 46 : type === "cone" ? 32 : type === "construction" ? 46 : 34;
      const height = type === "bus" ? 38 : type === "car" ? 36 : type === "cone" ? 48 : type === "construction" ? 42 : 64;
      const y = 338 + (Math.random() > 0.5 ? 0 : 18);
      const x = spawnWidth + 40;
      this.obstacles.push(new api.Obstacle(x, y, width, height, type, laneIndex));
    }
  };
})(window);
