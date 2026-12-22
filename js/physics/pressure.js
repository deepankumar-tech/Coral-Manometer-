/**
 * Coral Manometer — Pressure Calculation System
 * Computes tank hydrostatic pressures, rail slot leverage contributions, optional auxiliary
 * chamber propagation, differential pressure ΔP, equilibrium state, and overload flags.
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
  root.CoralManometer.PressurePhysics = exported;
})(typeof globalThis !== 'undefined' ? globalThis : window, function (Config) {
  const P = (Config && Config.PHYSICS) || {
    defaultTolerance: 0.25,
    maxTankPressure: 26,
    minTankPressure: 2,
    overloadThreshold: 23.5,
    overloadDeltaThreshold: 12.5
  };

  function round1(n) {
    return Math.round(n * 100) / 100;
  }

  function calculatePressureState(params) {
    const spec = params || {};
    const baseA = typeof spec.baseA === 'number' ? spec.baseA : 12;
    const baseB = typeof spec.baseB === 'number' ? spec.baseB : 12;
    const baseC = typeof spec.baseC === 'number' ? spec.baseC : 10;
    const hasAux = Boolean(spec.hasAux);
    const auxNeutral = typeof spec.auxNeutral === 'number' ? spec.auxNeutral : 10;
    const auxSafeMin = typeof spec.auxSafeMin === 'number' ? spec.auxSafeMin : 6;
    const auxSafeMax = typeof spec.auxSafeMax === 'number' ? spec.auxSafeMax : 16;
    const tolerance = typeof spec.tolerance === 'number' ? spec.tolerance : P.defaultTolerance;
    const overloadThreshold =
      typeof spec.overloadThreshold === 'number' ? spec.overloadThreshold : P.overloadThreshold;
    const overloadDeltaThreshold =
      typeof spec.overloadDeltaThreshold === 'number'
        ? spec.overloadDeltaThreshold
        : P.overloadDeltaThreshold;

    const railMap = {};
    (spec.rails || []).forEach(function (rail) {
      railMap[rail.id] = rail;
    });

    let directA = 0;
    let directB = 0;
    let directC = 0;
    const contributions = [];

    (spec.nodes || []).forEach(function (node) {
      const rail = railMap[node.railId];
      if (!rail || !rail.slots) return;
      const slot = rail.slots[node.slotIndex];
      if (!slot) return;

      const signedValue = typeof node.value === 'number' ? node.value : 0;
      const weight = typeof slot.weight === 'number' ? slot.weight : 0;
      const effect = signedValue * weight;

      if (slot.target === 'A') {
        directA += effect;
      } else if (slot.target === 'B') {
        directB += effect;
      } else if (slot.target === 'C' && hasAux) {
        directC += effect;
      }

      contributions.push({
        nodeId: node.id,
        railId: node.railId,
        slotIndex: node.slotIndex,
        target: slot.target || 'none',
        weight,
        effect: round1(effect)
      });
    });

    const pressureC = round1(hasAux ? baseC + directC : 0);
    let propA = 0;
    let propB = 0;
    if (hasAux && spec.propagation && spec.propagation.enabled) {
      const auxDelta = pressureC - auxNeutral;
      propA = round1(auxDelta * (spec.propagation.aFactor || 0));
      propB = round1(auxDelta * (spec.propagation.bFactor || 0));
    }

    const pressureA = round1(baseA + directA + propA);
    const pressureB = round1(baseB + directB + propB);
    const deltaP = round1(pressureA - pressureB);
    const absDeltaP = round1(Math.abs(deltaP));

    const auxInSafeBand = !hasAux || (pressureC >= auxSafeMin && pressureC <= auxSafeMax);
    const isBalanced = absDeltaP <= tolerance && auxInSafeBand;
    const isOverload =
      pressureA >= overloadThreshold ||
      pressureB >= overloadThreshold ||
      pressureA <= P.minTankPressure ||
      pressureB <= P.minTankPressure ||
      absDeltaP >= overloadDeltaThreshold;

    const harmony = Math.max(0, Math.min(1, 1 - absDeltaP / 9));

    return {
      baseA,
      baseB,
      baseC,
      directA: round1(directA),
      directB: round1(directB),
      directC: round1(directC),
      propA,
      propB,
      pressureA,
      pressureB,
      pressureC,
      hasAux,
      auxNeutral,
      auxSafeMin,
      auxSafeMax,
      auxInSafeBand,
      deltaP,
      absDeltaP,
      tolerance,
      isBalanced,
      isOverload,
      harmony,
      contributions
    };
  }

  function describePropagation(pressureState) {
    if (!pressureState || !pressureState.hasAux) {
      return { active: false, auxDelta: 0, toA: 0, toB: 0, safe: true };
    }
    const auxDelta = round1(pressureState.pressureC - pressureState.auxNeutral);
    return {
      active: Math.abs(auxDelta) > 0.01,
      auxDelta,
      toA: pressureState.propA,
      toB: pressureState.propB,
      safe: pressureState.auxInSafeBand
    };
  }

  return {
    calculatePressureState,
    describePropagation
  };
});
