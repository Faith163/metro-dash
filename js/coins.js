(function (root) {
  const api = (root.MetroDash = root.MetroDash || {});

  api.Coin = class Coin {
    constructor(x, y, radius, pattern = "straight") {
      this.x = x;
      this.y = y;
      this.radius = radius;
      this.speed = 0.28;
      this.pattern = pattern;
      this.collected = false;
      this.phase = Math.random() * Math.PI * 2;
      this.amplitude = 10 + Math.random() * 10;
      this.rotation = 0;
      this.sparkle = 0;
      this.value = 10;
    }

    update(delta) {
      this.rotation += delta * 0.01;
      this.sparkle = Math.max(0, this.sparkle - delta * 0.002);
      this.x -= this.speed * delta;

      if (this.pattern === "curve") {
        this.y += Math.sin(this.phase + this.rotation * 0.2) * 0.02 * delta;
      } else if (this.pattern === "zigzag") {
        this.y += Math.sin(this.phase + this.rotation * 0.4) * 0.04 * delta;
      }

      if (this.y < 220) {
        this.y = 220;
      }
      if (this.y > 400) {
        this.y = 400;
      }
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
      const pulse = 1 + Math.sin(this.rotation * 3) * 0.12;
      ctx.save();
      ctx.translate(this.x, this.y);
      ctx.scale(pulse, pulse);
      ctx.rotate(this.rotation);
      ctx.fillStyle = "#ffd36b";
      ctx.beginPath();
      ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffb300";
      ctx.beginPath();
      ctx.arc(0, 0, this.radius - 4, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "#fff4a7";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-this.radius + 2, 0);
      ctx.lineTo(this.radius - 2, 0);
      ctx.moveTo(0, -this.radius + 2);
      ctx.lineTo(0, this.radius - 2);
      ctx.stroke();
      ctx.restore();

      if (this.sparkle > 0) {
        ctx.save();
        ctx.globalAlpha = this.sparkle;
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(this.x - 14, this.y - 14);
        ctx.lineTo(this.x - 6, this.y - 6);
        ctx.moveTo(this.x + 14, this.y + 14);
        ctx.lineTo(this.x + 6, this.y + 6);
        ctx.moveTo(this.x + 14, this.y - 14);
        ctx.lineTo(this.x + 6, this.y - 6);
        ctx.moveTo(this.x - 14, this.y + 14);
        ctx.lineTo(this.x - 6, this.y + 6);
        ctx.stroke();
        ctx.restore();
      }
    }
  };

  api.CoinSpawner = class CoinSpawner {
    constructor() {
      this.timer = 0;
      this.interval = 700;
      this.coins = [];
    }

    update(delta, speedMultiplier) {
      this.timer += delta * speedMultiplier;
      if (this.timer >= this.interval) {
        this.spawn();
        this.timer = 0;
      }

      this.coins = this.coins.filter((item) => !item.collected && item.x + item.radius > -20);
      this.coins.forEach((item) => item.update(delta * speedMultiplier));
    }

    spawn() {
      const patterns = ["straight", "curve", "zigzag"];
      const pattern = patterns[Math.floor(Math.random() * patterns.length)];
      const baseY = 220 + Math.random() * 140;
      const x = 940;
      this.coins.push(new api.Coin(x, baseY, 12, pattern));
    }
  };
})(window);
