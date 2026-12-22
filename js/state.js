/**
 * Coral Manometer — Game State Management
 * Pure state machine with subscriber notifications and safe persistence helpers.
 */
(function (root, factory) {
  const Config =
    (root.CoralManometer && root.CoralManometer.Config) ||
    (typeof require === 'function' ? require('./config.js') : null);
  const exported = factory(Config);
  if (typeof module === 'object' && module.exports) {
    module.exports = exported;
  }
  root.CoralManometer = root.CoralManometer || {};
  root.CoralManometer.State = exported;
})(typeof globalThis !== 'undefined' ? globalThis : window, function (Config) {
  const SCREENS = {
    TITLE: 'title',
    PLAYING: 'playing',
    PAUSED: 'paused',
    RULES: 'rules',
    LEVEL_COMPLETE: 'levelComplete',
    GAME_OVER: 'gameOver',
    VICTORY: 'victory'
  };

  const STORAGE_KEYS = (Config && Config.STORAGE_KEYS) || {
    bestScore: 'coralManometer.bestScore',
    unlockedLevel: 'coralManometer.unlockedLevel',
    muted: 'coralManometer.muted'
  };

  function safeStorageGet(key, fallback) {
    try {
      if (typeof localStorage === 'undefined') return fallback;
      const val = localStorage.getItem(key);
      return val === null ? fallback : val;
    } catch (_) {
      return fallback;
    }
  }

  function safeStorageSet(key, value) {
    try {
      if (typeof localStorage === 'undefined') return;
      localStorage.setItem(key, String(value));
    } catch (_) {
      // Ignore quota / privacy mode errors
    }
  }

  function createGameStore(options) {
    const opts = options || {};
    const totalLevels = opts.totalLevels || 2;
    const listeners = new Set();

    const state = {
      screen: SCREENS.TITLE,
      previousScreen: SCREENS.TITLE,
      selectedLevelIndex: 0,
      currentLevelIndex: 0,
      totalLevels,
      unlockedLevel: Math.max(0, Math.min(totalLevels - 1, Number(safeStorageGet(STORAGE_KEYS.unlockedLevel, 0)) || 0)),
      bestScore: Math.max(0, Number(safeStorageGet(STORAGE_KEYS.bestScore, 0)) || 0),
      muted: safeStorageGet(STORAGE_KEYS.muted, 'false') === 'true',
      score: 0,
      totalScore: 0,
      moves: 0,
      elapsedTime: 0,
      timeRemaining: 90,
      timeLimit: 90,
      stabilityTime: 0,
      requiredStabilityTime: 2.5,
      overloadMeter: 0,
      integrity: 100,
      maxIntegrity: 100,
      barrierHits: 0,
      gameOverReason: '',
      lastBreakdown: null,
      feedback: {
        message: 'Balance Tank A and Tank B by sliding charged coral nodes along the rails.',
        tone: 'info',
        ttl: 0
      },
      worldTime: 0
    };

    function emit(eventType) {
      listeners.forEach(function (fn) {
        fn(state, eventType || 'change');
      });
    }

    function subscribe(listener) {
      listeners.add(listener);
      return function unsubscribe() {
        listeners.delete(listener);
      };
    }

    function setScreen(nextScreen) {
      if (state.screen === nextScreen) return;
      state.previousScreen = state.screen;
      state.screen = nextScreen;
      emit('screen');
    }

    function openRules() {
      if (state.screen === SCREENS.RULES) return;
      state.previousScreen = state.screen;
      state.screen = SCREENS.RULES;
      emit('screen');
    }

    function closeRules() {
      if (state.screen !== SCREENS.RULES) return;
      state.screen = state.previousScreen || SCREENS.TITLE;
      emit('screen');
    }

    function togglePause() {
      if (state.screen === SCREENS.PLAYING) {
        setScreen(SCREENS.PAUSED);
      } else if (state.screen === SCREENS.PAUSED) {
        setScreen(SCREENS.PLAYING);
      }
    }

    function selectLevel(levelIndex) {
      const clamped = Math.max(0, Math.min(state.totalLevels - 1, levelIndex));
      state.selectedLevelIndex = clamped;
      emit('selectLevel');
    }

    function startLevel(levelIndex, levelConfig) {
      const clamped = Math.max(0, Math.min(state.totalLevels - 1, levelIndex));
      const cfg = levelConfig || {};
      state.currentLevelIndex = clamped;
      state.selectedLevelIndex = clamped;
      if (clamped === 0) {
        state.totalScore = 0;
      }
      state.score = 0;
      state.moves = 0;
      state.elapsedTime = 0;
      state.timeLimit = cfg.timeLimit || 90;
      state.timeRemaining = state.timeLimit;
      state.stabilityTime = 0;
      state.requiredStabilityTime = cfg.requiredStabilityTime || 2.5;
      state.overloadMeter = 0;
      state.maxIntegrity = cfg.maxIntegrity || 100;
      state.integrity = state.maxIntegrity;
      state.barrierHits = 0;
      state.gameOverReason = '';
      state.lastBreakdown = null;
      state.feedback = {
        message: cfg.hint || 'Slide charged coral nodes along the rails to equalize ΔP.',
        tone: 'info',
        ttl: 0
      };
      state.screen = SCREENS.PLAYING;
      state.previousScreen = SCREENS.PLAYING;
      emit('startLevel');
    }

    function setFeedback(message, tone, ttl) {
      state.feedback = {
        message,
        tone: tone || 'info',
        ttl: typeof ttl === 'number' ? ttl : 3.5
      };
      emit('feedback');
    }

    function tickFeedback(dt, defaultHint) {
      if (state.feedback.ttl > 0) {
        state.feedback.ttl = Math.max(0, state.feedback.ttl - dt);
        if (state.feedback.ttl === 0 && defaultHint) {
          state.feedback = { message: defaultHint, tone: 'info', ttl: 0 };
        }
      }
    }

    function recordMove() {
      state.moves += 1;
      emit('move');
    }

    function applyIntegrityDamage(amount) {
      state.integrity = Math.max(0, state.integrity - Math.max(0, amount));
      state.barrierHits += 1;
      emit('damage');
      return state.integrity;
    }

    function completeLevel(breakdown, isFinalLevel) {
      state.score = breakdown.total;
      state.totalScore += breakdown.total;
      state.lastBreakdown = breakdown;
      if (state.totalScore > state.bestScore) {
        state.bestScore = state.totalScore;
        safeStorageSet(STORAGE_KEYS.bestScore, state.bestScore);
      }
      if (state.currentLevelIndex + 1 > state.unlockedLevel && state.currentLevelIndex + 1 < state.totalLevels) {
        state.unlockedLevel = state.currentLevelIndex + 1;
        safeStorageSet(STORAGE_KEYS.unlockedLevel, state.unlockedLevel);
      }
      state.screen = isFinalLevel ? SCREENS.VICTORY : SCREENS.LEVEL_COMPLETE;
      emit(isFinalLevel ? 'victory' : 'levelComplete');
    }

    function failLevel(reason) {
      state.gameOverReason = reason || 'Calibration failed.';
      state.screen = SCREENS.GAME_OVER;
      emit('gameOver');
    }

    function toggleMute() {
      state.muted = !state.muted;
      safeStorageSet(STORAGE_KEYS.muted, state.muted);
      emit('audio');
      return state.muted;
    }

    function returnToTitle() {
      state.screen = SCREENS.TITLE;
      state.previousScreen = SCREENS.TITLE;
      emit('screen');
    }

    return {
      state,
      subscribe,
      emit,
      setScreen,
      openRules,
      closeRules,
      togglePause,
      selectLevel,
      startLevel,
      setFeedback,
      tickFeedback,
      recordMove,
      applyIntegrityDamage,
      completeLevel,
      failLevel,
      toggleMute,
      returnToTitle
    };
  }

  return {
    SCREENS,
    createGameStore
  };
});
