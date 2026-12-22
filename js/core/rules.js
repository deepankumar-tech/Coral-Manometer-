/**
 * Coral Manometer — Level Objectives, Win/Lose Rules & Score Calculation
 * Pure testable evaluation logic shared by Level 1, Level 2, and automated tests.
 */
(function (root, factory) {
  const Config =
    (root.CoralManometer && root.CoralManometer.Config) ||
    (typeof require === 'function' ? require('../config.js') : null);
  const exported = factory(Config);
  if (typeof module === 'object' && module.exports) {
    module.exports = exported;
  }
  root.CoralManometer = root.CoralManometer || {};
  root.CoralManometer.Rules = exported;
})(typeof globalThis !== 'undefined' ? globalThis : window, function (Config) {
  const P = (Config && Config.PHYSICS) || {
    overloadFillRate: 18,
    overloadDrainRate: 24
  };

  function calculateScoreBreakdown(params) {
    const levelIndex = params.levelIndex || 0;
    const moves = Math.max(0, params.moves || 0);
    const parMoves = Math.max(1, params.parMoves || 4);
    const timeRemaining = Math.max(0, params.timeRemaining || 0);
    const integrity = Math.max(0, params.integrity !== undefined ? params.integrity : 100);
    const hasBarriers = Boolean(params.hasBarriers);

    const baseScore = levelIndex === 0 ? 1000 : 1600;
    const moveDiff = Math.max(0, moves - parMoves);
    const moveBonus = Math.max(0, 600 - moveDiff * 85);
    const timeBonus = Math.round(timeRemaining * 10);
    const hullBonus = hasBarriers ? Math.round(integrity * 5) : 250;
    const total = baseScore + moveBonus + timeBonus + hullBonus;

    return {
      baseScore,
      moveBonus,
      timeBonus,
      hullBonus,
      moves,
      parMoves,
      timeRemaining: Math.round(timeRemaining),
      integrity,
      total
    };
  }

  function stepLevelConditions(gameState, pressureState, dt) {
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.1);

    gameState.elapsedTime += safeDt;
    gameState.timeRemaining = Math.max(0, gameState.timeRemaining - safeDt);

    // Check hull integrity first (calcifying barrier impact loss)
    if (gameState.integrity <= 0) {
      return {
        outcome: 'lose',
        reason: 'Calcifying tide barriers shattered the calibration chamber hull integrity.'
      };
    }

    // Track continuous equilibrium hold (Level 2 requires Aux Chamber C in safe band too)
    const auxOk = !pressureState || !pressureState.hasAux || pressureState.auxInSafeBand;
    if (pressureState && pressureState.isBalanced && auxOk) {
      gameState.stabilityTime = Math.min(
        gameState.requiredStabilityTime,
        gameState.stabilityTime + safeDt
      );
    } else {
      gameState.stabilityTime = Math.max(0, gameState.stabilityTime - safeDt * 1.15);
    }

    // Track continuous tank overpressure / underpressure overload
    if (pressureState && pressureState.isOverload) {
      gameState.overloadMeter = Math.min(100, gameState.overloadMeter + P.overloadFillRate * safeDt);
    } else {
      gameState.overloadMeter = Math.max(0, gameState.overloadMeter - P.overloadDrainRate * safeDt);
    }

    if (gameState.stabilityTime >= gameState.requiredStabilityTime) {
      return {
        outcome: 'win',
        reason: pressureState && pressureState.hasAux
          ? 'Reef network equilibrium and Auxiliary Chamber C stabilized!'
          : 'Equilibrium stabilized!'
      };
    }

    if (gameState.overloadMeter >= 100) {
      return {
        outcome: 'lose',
        reason: 'Critical pressure overload ruptured the glass tank seal.'
      };
    }

    if (gameState.timeRemaining <= 0) {
      return {
        outcome: 'lose',
        reason: 'Tide timer expired before manometer equilibrium could be stabilized.'
      };
    }

    return {
      outcome: 'playing',
      reason: ''
    };
  }

  return {
    calculateScoreBreakdown,
    stepLevelConditions
  };
});
