(function (root) {
  const api = (root.MetroDash = root.MetroDash || {});
  const overlay = document.getElementById("overlay");
  const scoreValue = document.getElementById("scoreValue");
  const highScoreValue = document.getElementById("highScoreValue");
  const statusValue = document.getElementById("statusValue");
  const hudScore = document.getElementById("hudScore");
  const hudHigh = document.getElementById("hudHigh");
  const hudDistance = document.getElementById("hudDistance");
  const hudCoins = document.getElementById("hudCoins");
  const hudSpeed = document.getElementById("hudSpeed");
  const hudPowerUps = document.getElementById("hudPowerUps");
  const pauseButton = document.getElementById("pauseButton");
  const menuHighScore = document.getElementById("menuHighScore");
  const menuCoins = document.getElementById("menuCoins");
  const menuStatus = document.getElementById("menuStatus");
  const playButton = document.getElementById("playButton");
  const shopButton = document.getElementById("shopButton");
  const settingsButton = document.getElementById("settingsButton");
  const exitButton = document.getElementById("exitButton");
  const resumeButton = document.getElementById("resumeButton");
  const restartButton = document.getElementById("restartButton");
  const pauseSettingsButton = document.getElementById("pauseSettingsButton");
  const mainMenuButton = document.getElementById("mainMenuButton");
  const menuActions = document.getElementById("menuActions");
  const pauseActions = document.getElementById("pauseActions");
  const shopView = document.getElementById("shopView");
  const shopItems = document.getElementById("shopItems");
  const shopBackButton = document.getElementById("shopBackButton");
  const shopCoinBalance = document.getElementById("shopCoinBalance");
  const settingsView = document.getElementById("settingsView");
  const musicVolumeInput = document.getElementById("musicVolume");
  const sfxVolumeInput = document.getElementById("sfxVolume");
  const graphicsQualityInput = document.getElementById("graphicsQuality");
  const fullscreenToggle = document.getElementById("fullscreenToggle");
  const resetProgressButton = document.getElementById("resetProgressButton");
  const settingsSaveButton = document.getElementById("settingsSaveButton");
  const settingsBackButton = document.getElementById("settingsBackButton");
  const gameOverStats = document.getElementById("gameOverStats");
  const gameOverActions = document.getElementById("gameOverActions");
  const gameOverPlayButton = document.getElementById("gameOverPlayButton");
  const gameOverMainMenuButton = document.getElementById("gameOverMainMenuButton");
  const finalScoreValue = document.getElementById("finalScoreValue");
  const finalDistanceValue = document.getElementById("finalDistanceValue");
  const finalCoinsValue = document.getElementById("finalCoinsValue");
  const finalHighValue = document.getElementById("finalHighValue");
  const overlayTitle = overlay?.querySelector("h2");
  const overlayCopy = overlay?.querySelector(".menu-copy");

  api.shopCatalog = [
    { id: "nova-runner", name: "Nova Runner", category: "Characters", price: 80, preview: "🤖" },
    { id: "aurora-fox", name: "Aurora Fox", category: "Characters", price: 120, preview: "🦊" },
    { id: "sky-spark", name: "Sky Spark", category: "Hoverboards", price: 90, preview: "🛹" },
    { id: "storm-rider", name: "Storm Rider", category: "Hoverboards", price: 140, preview: "🛴" },
    { id: "neon-tail", name: "Neon Tail", category: "Trails", price: 70, preview: "✨" },
    { id: "comet-stream", name: "Comet Stream", category: "Trails", price: 100, preview: "🌠" },
    { id: "night-grid", name: "Night Grid", category: "Environments", price: 110, preview: "🌃" },
    { id: "sunset-loop", name: "Sunset Loop", category: "Environments", price: 150, preview: "🌅" },
  ];

  api.ui = {
    init() {
      playButton?.addEventListener("click", () => api.startGame());
      pauseButton?.addEventListener("click", () => api.togglePause());
      resumeButton?.addEventListener("click", () => api.togglePause());
      restartButton?.addEventListener("click", () => api.startGame());
      gameOverPlayButton?.addEventListener("click", () => api.startGame());
      gameOverMainMenuButton?.addEventListener("click", () => api.menu.returnToMainMenu());
      pauseSettingsButton?.addEventListener("click", () => this.showSettings());
      mainMenuButton?.addEventListener("click", () => api.menu.returnToMainMenu());
      shopBackButton?.addEventListener("click", () => this.showMainMenu());
      shopButton?.addEventListener("click", () => this.showShop());
      settingsButton?.addEventListener("click", () => this.showSettings());
      settingsSaveButton?.addEventListener("click", () => this.saveSettings());
      this.syncSettings();
      settingsBackButton?.addEventListener("click", () => this.showMainMenu());
      resetProgressButton?.addEventListener("click", () => {
        api.audio.resetSettings();
        api.resetProgress?.();
        this.setMenuStatus("Progress reset.");
        this.syncSettings();
        api.audio.play("click");
      });
      [playButton, pauseButton, resumeButton, restartButton, gameOverPlayButton, gameOverMainMenuButton, shopBackButton, shopButton, settingsButton, settingsSaveButton, settingsBackButton, resetProgressButton, pauseSettingsButton, mainMenuButton, exitButton]
        .filter(Boolean)
        .forEach((button) => {
          button.addEventListener("click", () => api.audio.play("click"));
        });

      exitButton?.addEventListener("click", () => {
        if (typeof window.close === "function" && !window.closed) {
          window.close();
        } else {
          this.setMenuStatus("See you on the next run.");
        }
      });
    },
    updateHud(score, highScore, status, distance = 0, coins = 0, speed = 1, powerUps = "None") {
      scoreValue.textContent = Math.floor(score);
      highScoreValue.textContent = Math.floor(highScore);
      statusValue.textContent = status;
      hudScore.textContent = Math.floor(score);
      hudHigh.textContent = Math.floor(highScore);
      hudDistance.textContent = `${Math.floor(distance)} m`;
      hudCoins.textContent = Math.floor(coins);
      hudSpeed.textContent = `${speed.toFixed(1)}x`;
      hudPowerUps.textContent = powerUps;
    },
    updateMenuStats(highScore, coins) {
      if (menuHighScore) {
        menuHighScore.textContent = Math.floor(highScore);
      }
      if (menuCoins) {
        menuCoins.textContent = Math.floor(coins);
      }
    },
    setMenuStatus(message) {
      if (menuStatus) {
        menuStatus.textContent = message;
      }
    },
    showMenu() {
      if (!overlay) return;
      overlay.classList.remove("is-hidden");
    },
    showMainMenu() {
      menuActions?.classList.remove("is-hidden");
      pauseActions?.classList.add("is-hidden");
      gameOverStats?.classList.add("is-hidden");
      gameOverActions?.classList.add("is-hidden");
      shopView?.classList.add("is-hidden");
      settingsView?.classList.add("is-hidden");
      if (overlayTitle) {
        overlayTitle.textContent = "Metro Dash";
      }
      if (overlayCopy) {
        overlayCopy.textContent = "Rush through glowing rails, dodge hazards, and collect coins.";
      }
      this.renderShop();
    },
    showPauseMenu() {
      menuActions?.classList.add("is-hidden");
      pauseActions?.classList.remove("is-hidden");
      gameOverStats?.classList.add("is-hidden");
      gameOverActions?.classList.add("is-hidden");
      shopView?.classList.add("is-hidden");
      settingsView?.classList.add("is-hidden");
      if (overlayTitle) {
        overlayTitle.textContent = "Paused";
      }
      if (overlayCopy) {
        overlayCopy.textContent = "Take a breath and choose your next move.";
      }
    },
    showShop() {
      menuActions?.classList.add("is-hidden");
      pauseActions?.classList.add("is-hidden");
      gameOverStats?.classList.add("is-hidden");
      gameOverActions?.classList.add("is-hidden");
      shopView?.classList.remove("is-hidden");
      settingsView?.classList.add("is-hidden");
      if (overlayTitle) {
        overlayTitle.textContent = "Neon Store";
      }
      if (overlayCopy) {
        overlayCopy.textContent = "Spend your collected coins on style, speed, and new scenery.";
      }
      this.renderShop();
    },
    showSettings() {
      menuActions?.classList.add("is-hidden");
      pauseActions?.classList.add("is-hidden");
      gameOverStats?.classList.add("is-hidden");
      gameOverActions?.classList.add("is-hidden");
      shopView?.classList.add("is-hidden");
      settingsView?.classList.remove("is-hidden");
      this.syncSettings();
      if (overlayTitle) {
        overlayTitle.textContent = "Settings";
      }
      if (overlayCopy) {
        overlayCopy.textContent = "Tune the audio, visuals, and display to your style.";
      }
    },
    syncSettings() {
      if (musicVolumeInput) musicVolumeInput.value = api.audio.musicVolume;
      if (sfxVolumeInput) sfxVolumeInput.value = api.audio.sfxVolume;
      if (graphicsQualityInput) graphicsQualityInput.value = api.audio.graphicsQuality;
      if (fullscreenToggle) fullscreenToggle.checked = api.audio.fullscreen;
    },
    saveSettings() {
      api.audio.musicVolume = Number(musicVolumeInput?.value ?? 70);
      api.audio.sfxVolume = Number(sfxVolumeInput?.value ?? 80);
      api.audio.graphicsQuality = graphicsQualityInput?.value || "medium";
      api.audio.fullscreen = Boolean(fullscreenToggle?.checked);
      api.audio.saveSettings();
      api.audio.applySettings();
      this.setMenuStatus("Settings saved.");
      if (document.fullscreenElement) {
        document.exitFullscreen?.();
      }
      if (api.audio.fullscreen) {
        document.documentElement.requestFullscreen?.();
      }
      api.audio.play("click");
    },
    renderShop() {
      if (!shopItems) return;
      const balance = api.getWalletCoins();
      if (shopCoinBalance) {
        shopCoinBalance.textContent = balance;
      }
      shopItems.innerHTML = api.shopCatalog
        .map((item) => {
          const owned = api.isOwnedItem(item.id);
          const affordable = !owned && balance >= item.price;
          return `
            <article class="shop-card">
              <div class="shop-preview">${item.preview}</div>
              <h4>${item.name}</h4>
              <div class="shop-meta">${item.category}</div>
              <div class="shop-price-row">
                <span class="shop-price">${item.price} Coins</span>
                ${owned ? '<span class="shop-owned">Owned</span>' : '<button class="shop-btn" data-item-id="' + item.id + '"' + (affordable ? '' : ' disabled') + '>Buy</button>'}
              </div>
            </article>
          `;
        })
        .join("");

      shopItems.querySelectorAll(".shop-btn").forEach((button) => {
        button.addEventListener("click", () => {
          const itemId = button.getAttribute("data-item-id");
          const purchased = api.purchaseItem(itemId);
          if (purchased) {
            this.setMenuStatus("Purchase complete.");
          } else {
            this.setMenuStatus("Not enough coins for that item.");
          }
          this.renderShop();
        });
      });
    },
    showGameOverMenu(summary = {}) {
      menuActions?.classList.add("is-hidden");
      pauseActions?.classList.add("is-hidden");
      gameOverStats?.classList.remove("is-hidden");
      gameOverActions?.classList.remove("is-hidden");
      if (overlayTitle) {
        overlayTitle.textContent = "GAME OVER";
      }
      if (overlayCopy) {
        overlayCopy.textContent = summary.newHighScore ? "A new skyline record was set." : "The run ended, but the city is still waiting.";
      }
      if (finalScoreValue) {
        finalScoreValue.textContent = Math.floor(summary.score || 0);
      }
      if (finalDistanceValue) {
        finalDistanceValue.textContent = `${Math.floor(summary.distance || 0)} m`;
      }
      if (finalCoinsValue) {
        finalCoinsValue.textContent = Math.floor(summary.coins || 0);
      }
      if (finalHighValue) {
        finalHighValue.textContent = summary.newHighScore ? "New Best" : `${Math.floor(summary.highScore || 0)}`;
      }
      this.setMenuStatus(summary.newHighScore ? "New High Score!" : "Try another run and chase the skyline.");
    },
    hideOverlay() {
      if (overlay) {
        overlay.classList.add("is-hidden");
      }
    },
    setOverlay(type, title, subtitle, label) {
      if (!overlay) return;
      if (type === "hidden") {
        overlay.classList.add("is-hidden");
        return;
      }

      overlay.classList.remove("is-hidden");
      const card = overlay.querySelector(".overlay-card");
      if (card) {
        card.querySelector("h2")?.replaceChildren(document.createTextNode(title));
        const copy = card.querySelector(".menu-copy");
        if (copy) {
          copy.textContent = subtitle;
        }
        if (playButton) {
          playButton.textContent = label;
        }
      }
    },
  };
})(window);
