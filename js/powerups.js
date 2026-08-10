(function (root) {
  const api = (root.MetroDash = root.MetroDash || {});

  api.PowerUp = class PowerUp {
    constructor(x, y, type) {
      this.x = x;
      this.y = y;
      this.type = type;
      this.radius = 14;
      this.speed = 0.26;
      this.collected = false;
      this.rotation = 0;
      this.bob = Math.random() * Math.PI * 2;
      this.duration = 5000;
    }

    update(delta) {
      this.x -= this.speed * delta;
      this.rotation += delta * 0.01;
      this.bob += delta * 0.006;
      this.y += Math.sin(this.bob) * 0.02 * delta;
    }

    getRect() {
      return {
        x: this.x - this.radius,
        y: this.y - this.radius,
        width: this.radius * 2,
        height: this.radius * 2,
      };
    }

    draw(ctx) {
      ctx.save();
      ctx.translate(this.x, this.y);
      ctx.rotate(this.rotation);
      ctx.fillStyle = "rgba(255,255,255,0.2)";
      ctx.beginPath();
      ctx.arc(0, 0, this.radius + 5, 0, Math.PI * 2);
      ctx.fill();

      const colors = {
        magnet: "#64d6ff",
        shield: "#8b7cff",
        boost: "#ffce4d",
        double: "#ff6b8a",
        hoverboard: "#2ce3b7",
      };
      ctx.fillStyle = colors[this.type] || "#ffffff";
      ctx.beginPath();
      ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#ffffff";
      if (this.type === "magnet") {
        ctx.fillRect(-6, -4, 12, 8);
        ctx.fillRect(-4, -6, 8, 12);
      } else if (this.type === "shield") {
        ctx.beginPath();
        ctx.arc(0, 0, 7, 0, Math.PI * 2);
        ctx.fill();
      } else if (this.type === "boost") {
        ctx.beginPath();
        ctx.moveTo(-5, 8);
        ctx.lineTo(0, -8);
        ctx.lineTo(5, 8);
        ctx.closePath();
        ctx.fill();
      } else if (this.type === "double") {
        ctx.fillRect(-4, -7, 8, 14);
      } else if (this.type === "hoverboard") {
        ctx.fillRect(-8, -2, 16, 4);
        ctx.fillRect(-4, -6, 8, 4);
      }
      ctx.restore();
    }
  };

  api.PowerUpSpawner = class PowerUpSpawner {
    constructor() {
      this.timer = 0;
      this.interval = 6500;
      this.powerUps = [];
    }

    update(delta, speedMultiplier) {
      this.timer += delta * speedMultiplier;
      if (this.timer >= this.interval) {
        this.spawn();
        this.timer = 0;
      }

      this.powerUps = this.powerUps.filter((item) => !item.collected && item.x + item.radius > -20);
      this.powerUps.forEach((item) => item.update(delta * speedMultiplier));
    }

    spawn() {
      const types = ["magnet", "shield", "boost", "double", "hoverboard"];
      const type = types[Math.floor(Math.random() * types.length)];
      this.powerUps.push(new api.PowerUp(960, 220 + Math.random() * 140, type));
    }
  };
})(window);
