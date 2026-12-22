/**
 * Coral Manometer — Scoring, HUD & Progression UI Manager
 * Synchronizes game state store to HUD bars, timers, level selector, and modal overlays.
 */
(function (root, factory) {
  const State = root.CoralManometer && root.CoralManometer.State;
  const exported = factory(State);
  if (typeof module === 'object' && module.exports) {
    module.exports = exported;
  }
  root.CoralManometer = root.CoralManometer || {};
  root.CoralManometer.HUD = exported;
})(typeof globalThis !== 'undefined' ? globalThis : window, function (State) {
  const SCREENS = (State && State.SCREENS) || {
    TITLE: 'title',
    PLAYING: 'playing',
    PAUSED: 'paused',
    RULES: 'rules',
    LEVEL_COMPLETE: 'levelComplete',
    GAME_OVER: 'gameOver',
    VICTORY: 'victory'
  };

  function formatTime(seconds) {
    const clamped = Math.max(0, Math.ceil(seconds || 0));
    const mins = Math.floor(clamped / 60);
    const secs = clamped % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  function renderBreakdownHTML(breakdown, totalCampaignScore, isVictory) {
    if (!breakdown) return '';
    const rows = [
      `<div class="score-row"><span>Chamber Base</span><strong>+${breakdown.baseScore}</strong></div>`,
      `<div class="score-row"><span>Moves (${breakdown.moves} / Par ${breakdown.parMoves})</span><strong>+${breakdown.moveBonus}</strong></div>`,
      `<div class="score-row"><span>Time Remaining (${breakdown.timeRemaining}s)</span><strong>+${breakdown.timeBonus}</strong></div>`,
      `<div class="score-row"><span>Calibration & Hull (${breakdown.integrity}%)</span><strong>+${breakdown.hullBonus}</strong></div>`,
      `<div class="score-row total"><span>Chamber Total</span><strong>${breakdown.total}</strong></div>`
    ];
    if (isVictory) {
      rows.push(`<div class="score-row total"><span>Campaign Score</span><strong>${totalCampaignScore}</strong></div>`);
    }
    return rows.join('');
  }

  function createHUD(store, handlers) {
    const h = handlers || {};

    const els = {
      hudTop: document.getElementById('hud-top'),
      hudBottom: document.getElementById('hud-bottom'),
      hudLevel: document.getElementById('hud-level'),
      hudScore: document.getElementById('hud-score'),
      hudMoves: document.getElementById('hud-moves'),
      hudIntegrityPill: document.getElementById('hud-integrity-pill'),
      hudIntegrity: document.getElementById('hud-integrity'),
      hudStabilityFill: document.getElementById('hud-stability-fill'),
      hudTimer: document.getElementById('hud-timer'),
      hudFeedback: document.getElementById('hud-feedback'),
      titleBestScore: document.getElementById('title-best-score'),
      completeTitle: document.getElementById('complete-title'),
      completeBreakdown: document.getElementById('complete-breakdown'),
      victoryBreakdown: document.getElementById('victory-breakdown'),
      gameoverReason: document.getElementById('gameover-reason'),
      btnMute: document.getElementById('btn-mute'),
      btnSelectL1: document.getElementById('btn-select-l1'),
      btnSelectL2: document.getElementById('btn-select-l2'),
      screenTitle: document.getElementById('screen-title'),
      screenRules: document.getElementById('screen-rules'),
      screenPause: document.getElementById('screen-pause'),
      screenComplete: document.getElementById('screen-level-complete'),
      screenGameOver: document.getElementById('screen-game-over'),
      screenVictory: document.getElementById('screen-victory')
    };

    function bindClick(id, fn) {
      const el = document.getElementById(id);
      if (el && fn) el.addEventListener('click', fn);
    }

    bindClick('btn-play', function () {
      if (h.onStartLevel) h.onStartLevel(store.state.selectedLevelIndex);
    });
    bindClick('btn-select-l1', function () {
      store.selectLevel(0);
      if (h.onPreviewLevel) h.onPreviewLevel(0);
    });
    bindClick('btn-select-l2', function () {
      store.selectLevel(1);
      if (h.onPreviewLevel) h.onPreviewLevel(1);
    });
    bindClick('btn-title-rules', function () {
      store.openRules();
    });
    bindClick('btn-rules', function () {
      store.openRules();
    });
    bindClick('btn-close-rules', function () {
      store.closeRules();
    });
    bindClick('btn-mute', function () {
      if (h.onToggleMute) h.onToggleMute();
    });
    bindClick('btn-restart', function () {
      if (h.onRestart) h.onRestart();
    });
    bindClick('btn-pause', function () {
      if (h.onTogglePause) h.onTogglePause();
    });
    bindClick('btn-resume', function () {
      if (h.onTogglePause) h.onTogglePause();
    });
    bindClick('btn-pause-restart', function () {
      if (h.onRestart) h.onRestart();
    });
    bindClick('btn-pause-title', function () {
      if (h.onTitle) h.onTitle();
    });
    bindClick('btn-next-level', function () {
      if (h.onNextLevel) h.onNextLevel();
    });
    bindClick('btn-complete-replay', function () {
      if (h.onRestart) h.onRestart();
    });
    bindClick('btn-retry', function () {
      if (h.onRestart) h.onRestart();
    });
    bindClick('btn-gameover-title', function () {
      if (h.onTitle) h.onTitle();
    });
    bindClick('btn-victory-replay', function () {
      if (h.onStartLevel) h.onStartLevel(0);
    });
    bindClick('btn-victory-title', function () {
      if (h.onTitle) h.onTitle();
    });

    function toggleHidden(el, hidden) {
      if (!el) return;
      el.classList.toggle('hidden', Boolean(hidden));
    }

    function sync(levelMeta) {
      const s = store.state;
      const inGameplay =
        s.screen === SCREENS.PLAYING ||
        s.screen === SCREENS.PAUSED ||
        (s.screen === SCREENS.RULES && s.previousScreen === SCREENS.PLAYING);

      toggleHidden(els.hudTop, !inGameplay);
      toggleHidden(els.hudBottom, !inGameplay);

      toggleHidden(els.screenTitle, s.screen !== SCREENS.TITLE);
      toggleHidden(els.screenRules, s.screen !== SCREENS.RULES);
      toggleHidden(els.screenPause, s.screen !== SCREENS.PAUSED);
      toggleHidden(els.screenComplete, s.screen !== SCREENS.LEVEL_COMPLETE);
      toggleHidden(els.screenGameOver, s.screen !== SCREENS.GAME_OVER);
      toggleHidden(els.screenVictory, s.screen !== SCREENS.VICTORY);

      if (els.titleBestScore) {
        els.titleBestScore.textContent = String(s.bestScore);
      }

      if (els.btnSelectL1) els.btnSelectL1.classList.toggle('active', s.selectedLevelIndex === 0);
      if (els.btnSelectL2) els.btnSelectL2.classList.toggle('active', s.selectedLevelIndex === 1);

      if (els.btnMute) {
        els.btnMute.classList.toggle('muted', s.muted);
        els.btnMute.textContent = s.muted ? '✕' : '♪';
        els.btnMute.setAttribute('aria-pressed', String(s.muted));
      }

      if (els.hudLevel) els.hudLevel.textContent = `${s.currentLevelIndex + 1} / ${s.totalLevels}`;
      if (els.hudScore) els.hudScore.textContent = String(s.totalScore);
      if (els.hudMoves) els.hudMoves.textContent = String(s.moves);

      const showHull = Boolean(levelMeta && levelMeta.barriers && levelMeta.barriers.length);
      toggleHidden(els.hudIntegrityPill, !showHull);
      if (els.hudIntegrity && showHull) {
        els.hudIntegrity.textContent = `${Math.round(s.integrity)}%`;
        els.hudIntegrity.style.color =
          s.integrity <= 25 ? '#ff5d7a' : s.integrity <= 50 ? '#ffd166' : '#eaf9fc';
      }

      if (els.hudStabilityFill) {
        const pct = s.requiredStabilityTime > 0
          ? Math.max(0, Math.min(100, (s.stabilityTime / s.requiredStabilityTime) * 100))
          : 0;
        els.hudStabilityFill.style.width = `${pct.toFixed(1)}%`;
      }

      if (els.hudTimer) {
        els.hudTimer.textContent = formatTime(s.timeRemaining);
        els.hudTimer.classList.toggle('warn', s.timeRemaining <= 20 && s.timeRemaining > 10);
        els.hudTimer.classList.toggle('danger', s.timeRemaining <= 10);
      }

      if (els.hudFeedback && s.feedback) {
        els.hudFeedback.textContent = s.feedback.message;
        els.hudFeedback.className = `feedback-text ${s.feedback.tone !== 'info' ? s.feedback.tone : ''}`;
      }

      if (s.screen === SCREENS.LEVEL_COMPLETE && s.lastBreakdown) {
        if (els.completeTitle) {
          els.completeTitle.textContent = `Chamber ${s.currentLevelIndex + 1} Calibrated!`;
        }
        if (els.completeBreakdown) {
          els.completeBreakdown.innerHTML = renderBreakdownHTML(s.lastBreakdown, s.totalScore, false);
        }
      }

      if (s.screen === SCREENS.VICTORY && s.lastBreakdown) {
        if (els.victoryBreakdown) {
          els.victoryBreakdown.innerHTML = renderBreakdownHTML(s.lastBreakdown, s.totalScore, true);
        }
      }

      if (s.screen === SCREENS.GAME_OVER && els.gameoverReason) {
        els.gameoverReason.textContent = s.gameOverReason;
      }
    }

    return {
      sync,
      formatTime
    };
  }

  return {
    createHUD,
    formatTime,
    renderBreakdownHTML
  };
});
