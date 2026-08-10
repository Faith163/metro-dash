(function (root) {
  const api = (root.MetroDash = root.MetroDash || {});

  api.Player = class Player {
    constructor(x, y, width, height, laneConfig = {}) {
      this.x = x;
      this.y = y;
      this.width = width;
      this.height = height;
      this.baseHeight = height;
      this.velocityY = 0;
      this.gravity = 0.0011;
      this.jumpPower = 0.42;
      this.groundY = y;
      this.isJumping = false;
      this.isSliding = false;
      this.slideTimer = 0;
      this.laneIndex = 1;
      this.targetLaneIndex = 1;
      this.lanePositions = laneConfig.lanePositions || [x - 80, x, x + 80];
      this.roadBounds = laneConfig.roadBounds || { min: this.lanePositions[0] - 30, max: this.lanePositions[this.lanePositions.length - 1] + 30 };
      this.runCycle = 0;
      this.animationTime = 0;
      this.laneMoveSpeed = 0.16;
      this.x = this.lanePositions[this.laneIndex];
    }

    update(delta) {
      this.animationTime += delta * 0.002;
      this.runCycle = (this.runCycle + delta * 0.008) % (Math.PI * 2);

      if (this.isJumping) {
        this.velocityY += this.gravity * delta;
        this.y += this.velocityY * delta;

        if (this.y >= this.groundY) {
          this.y = this.groundY;
          this.velocityY = 0;
          this.isJumping = false;
        }
      }

      if (this.isSliding) {
        this.slideTimer -= delta;
        if (this.slideTimer <= 0) {
          this.isSliding = false;
        }
      }

      const targetX = this.lanePositions[this.targetLaneIndex];
      if (typeof targetX === "number") {
        const moveAmount = (targetX - this.x) * Math.min(1, (delta / 16.67) * this.laneMoveSpeed * 10);
        this.x += moveAmount;
        if (Math.abs(targetX - this.x) < 0.6) {
          this.x = targetX;
        }
      }

      this.x = Math.max(this.roadBounds.min, Math.min(this.roadBounds.max, this.x));
    }

    jump() {
      if (this.isJumping || this.isSliding) return;
      this.velocityY = -this.jumpPower;
      this.isJumping = true;
      root.MetroDash.audio.play("jump");
    }

    slide() {
      if (this.isSliding || this.isJumping) return;
      this.isSliding = true;
      this.slideTimer = 220;
      root.MetroDash.audio.play("slide");
    }

    stopSlide() {
      this.isSliding = false;
      this.slideTimer = 0;
    }

    changeLane(direction) {
      const nextIndex = this.targetLaneIndex + direction;
      if (nextIndex < 0 || nextIndex >= this.lanePositions.length) return;
      this.targetLaneIndex = nextIndex;
      this.laneIndex = nextIndex;
    }

    resetLane() {
      this.targetLaneIndex = 1;
      this.laneIndex = 1;
      this.x = this.lanePositions[1];
    }

    getRect() {
      const height = this.isSliding ? this.height * 0.6 : this.height;
      const baseY = this.y + (this.isSliding ? this.height * 0.4 : 0);
      return {
        x: this.x,
        y: baseY,
        width: this.width,
        height,
      };
    }

    draw(ctx) {
      const bob = Math.sin(this.runCycle) * 3.5;
      const verticalOffset = this.isJumping ? -Math.sin(this.animationTime * 5) * 3 : bob;
      const bodyY = this.y + verticalOffset;
      const bodyHeight = this.isSliding ? this.height * 0.72 : this.height;

      ctx.save();
      ctx.translate(this.x, bodyY);
      ctx.fillStyle = "#27d0ff";
      ctx.fillRect(8, 12, this.width - 16, bodyHeight - 20);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(8, 8, this.width - 16, 8);
      ctx.fillStyle = "#7c5cff";
      ctx.fillRect(10, bodyHeight - 16, this.width - 20, 10);
      ctx.fillStyle = "#ff5e7f";
      ctx.fillRect(this.width / 2 - 6, bodyHeight - 8, 12, 8);
      ctx.restore();
    }
  };
})(window);
