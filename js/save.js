(function (root) {
  const api = (root.MetroDash = root.MetroDash || {});
  const STORAGE_KEY = "metro-dash-save-state";

  function getDefaultSaveState() {
    return {
      highScore: 0,
      coins: 0,
      purchasedItems: [],
      unlockedCharacters: ["default-runner"],
      settings: {
        musicVolume: 70,
        sfxVolume: 80,
        graphicsQuality: "medium",
        fullscreen: false,
      },
    };
  }

  api.getDefaultSaveState = getDefaultSaveState;

  api.getSaveState = function () {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (!stored) {
        return getDefaultSaveState();
      }
      const parsed = JSON.parse(stored);
      const base = getDefaultSaveState();
      return {
        ...base,
        ...parsed,
        purchasedItems: Array.isArray(parsed?.purchasedItems) ? parsed.purchasedItems : base.purchasedItems,
        unlockedCharacters: Array.isArray(parsed?.unlockedCharacters) ? parsed.unlockedCharacters : base.unlockedCharacters,
        settings: {
          ...base.settings,
          ...(parsed?.settings || {}),
        },
      };
    } catch (error) {
      console.warn("Saved progress could not be loaded.", error);
      return getDefaultSaveState();
    }
  };

  api.saveProgress = function (overrides = {}) {
    try {
      const currentState = api.getSaveState();
      const nextState = {
        ...currentState,
        ...overrides,
        purchasedItems: Array.isArray(overrides.purchasedItems) ? overrides.purchasedItems : currentState.purchasedItems,
        unlockedCharacters: Array.isArray(overrides.unlockedCharacters) ? overrides.unlockedCharacters : currentState.unlockedCharacters,
        settings: {
          ...currentState.settings,
          ...(overrides.settings || {}),
        },
      };
      nextState.coins = Math.max(0, Math.floor(nextState.coins || 0));
      nextState.highScore = Math.max(0, Math.floor(nextState.highScore || 0));
      localStorage.setItem(STORAGE_KEY, JSON.stringify(nextState));
      return nextState;
    } catch (error) {
      console.warn("Saved progress could not be saved.", error);
      return api.getSaveState();
    }
  };

  api.loadProgress = function () {
    const state = api.getSaveState();
    api.highScore = Math.max(0, Math.floor(state.highScore || 0));
    api.walletCoins = Math.max(0, Math.floor(state.coins || 0));
    api.shopState = { owned: Array.isArray(state.purchasedItems) ? state.purchasedItems : [] };
    api.unlockedCharacters = Array.isArray(state.unlockedCharacters) && state.unlockedCharacters.length
      ? state.unlockedCharacters
      : ["default-runner"];
    if (api.audio) {
      api.audio.musicVolume = state.settings?.musicVolume ?? 70;
      api.audio.sfxVolume = state.settings?.sfxVolume ?? 80;
      api.audio.graphicsQuality = state.settings?.graphicsQuality ?? "medium";
      api.audio.fullscreen = Boolean(state.settings?.fullscreen);
      api.audio.applySettings();
    }
    return state;
  };

  api.getUnlockedCharacters = function () {
    const base = ["default-runner"];
    const owned = api.shopState?.owned || [];
    const characterIds = (api.shopCatalog || [])
      .filter((item) => item.category === "Characters")
      .map((item) => item.id);
    const unlocked = [...new Set([...base, ...owned.filter((id) => characterIds.includes(id))])];
    return unlocked;
  };

  api.saveHighScore = function (score) {
    const safeScore = Math.max(0, Math.floor(score));
    api.highScore = safeScore;
    api.saveProgress({ highScore: safeScore });
  };

  api.loadHighScore = function () {
    const state = api.loadProgress();
    return Math.max(0, Math.floor(state.highScore || 0));
  };

  api.getWalletCoins = function () {
    const currentCoins = api.walletCoins ?? api.getSaveState().coins ?? 0;
    return Math.max(0, Math.floor(currentCoins));
  };

  api.addCoinsToWallet = function (amount) {
    const safeAmount = Math.max(0, Math.floor(amount));
    if (!safeAmount) return api.getWalletCoins();
    const nextBalance = api.getWalletCoins() + safeAmount;
    api.walletCoins = nextBalance;
    api.saveProgress({ coins: nextBalance });
    return nextBalance;
  };

  api.spendCoins = function (amount) {
    const safeAmount = Math.max(0, Math.floor(amount));
    const currentBalance = api.getWalletCoins();
    if (currentBalance < safeAmount) return false;
    const nextBalance = currentBalance - safeAmount;
    api.walletCoins = nextBalance;
    api.saveProgress({ coins: nextBalance });
    return true;
  };

  api.loadShopState = function () {
    const state = api.getSaveState();
    api.shopState = { owned: Array.isArray(state.purchasedItems) ? state.purchasedItems : [] };
    return api.shopState;
  };

  api.saveShopState = function (state) {
    api.shopState = state;
    api.saveProgress({ purchasedItems: state.owned || [] });
  };

  api.isOwnedItem = function (itemId) {
    const state = api.shopState || api.loadShopState();
    return state.owned.includes(itemId);
  };

  api.purchaseItem = function (itemId) {
    const item = api.shopCatalog?.find((entry) => entry.id === itemId);
    if (!item) return false;
    const state = api.shopState || api.loadShopState();
    if (state.owned.includes(itemId)) return false;
    if (api.getWalletCoins() < item.price) return false;
    if (!api.spendCoins(item.price)) return false;
    state.owned.push(itemId);
    api.shopState = state;
    const unlockedCharacters = api.getUnlockedCharacters();
    api.saveProgress({ purchasedItems: state.owned, unlockedCharacters: unlockedCharacters });
    return true;
  };

  api.resetProgress = function () {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (error) {
      console.warn("Progress could not be reset.", error);
    }
    api.highScore = 0;
    api.walletCoins = 0;
    api.shopState = { owned: [] };
    api.unlockedCharacters = ["default-runner"];
    api.saveProgress({
      highScore: 0,
      coins: 0,
      purchasedItems: [],
      unlockedCharacters: ["default-runner"],
      settings: api.getDefaultSaveState().settings,
    });
    if (api.state) {
      api.state.coins = 0;
      api.state.score = 0;
      api.state.distance = 0;
      api.state.speedMultiplier = 1;
    }
    api.ui?.updateMenuStats?.(api.highScore, api.getWalletCoins?.() || 0);
  };

  api.loadProgress();
  api.shopState = api.loadShopState();
})(window);
