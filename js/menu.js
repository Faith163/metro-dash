(function (root) {
  const api = (root.MetroDash = root.MetroDash || {});

  api.menu = {
    setState(mode, details = {}) {
      api.state.mode = mode;
      if (mode === "menu") {
        api.ui.showMenu();
        api.ui.showMainMenu();
        api.ui.updateMenuStats(api.highScore, api.getWalletCoins());
        api.ui.setMenuStatus("Choose your path and dash into the city.");
        api.ui.updateHud(api.state.score, api.highScore, "Ready to sprint");
      }
      if (mode === "paused") {
        api.ui.showMenu();
        api.ui.showPauseMenu();
        api.ui.setMenuStatus("Paused — resume when you're ready.");
      }
      if (mode === "gameover") {
        api.ui.showMenu();
        api.ui.showGameOverMenu({
          score: details.score ?? api.state.score,
          distance: details.distance ?? api.state.distance,
          coins: details.coins ?? api.state.coins,
          highScore: api.highScore,
          newHighScore: details.newHighScore ?? false,
        });
      }
    },
    returnToMainMenu() {
      api.resetRun?.();
      this.setState("menu");
    },
  };
})(window);
