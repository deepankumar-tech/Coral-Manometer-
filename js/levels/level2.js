/**
 * Coral Manometer — Level 2: Bioluminescent Network & Calcifying Tide
 * Coupled 3-rail multi-node network linked through Auxiliary Chamber C with periodic calcifying barriers.
 */
(function (root, factory) {
  const Rails =
    (root.CoralManometer && root.CoralManometer.Rails) ||
    (typeof require === 'function' ? require('../core/rails.js') : null);
  const exported = factory(Rails);
  if (typeof module === 'object' && module.exports) {
    module.exports = exported;
  }
  root.CoralManometer = root.CoralManometer || {};
  root.CoralManometer.Level2 = exported;
})(typeof globalThis !== 'undefined' ? globalThis : window, function (Rails) {
  function manifoldSlots() {
    return [
      { target: 'A', weight: 2, label: '2×A' },
      { target: 'A', weight: 1, label: '1×A' },
      { target: 'C', weight: 1, label: '1×C' },
      { target: 'C', weight: 1, label: '1×C' },
      { target: 'B', weight: 1, label: '1×B' },
      { target: 'B', weight: 2, label: '2×B' }
    ];
  }

  function conduitSlots() {
    return [
      { target: 'A', weight: 2, label: '2×A' },
      { target: 'A', weight: 1, label: '1×A' },
      { target: 'none', weight: 0, label: 'PARK' },
      { target: 'none', weight: 0, label: 'PARK' },
      { target: 'B', weight: 1, label: '1×B' },
      { target: 'B', weight: 2, label: '2×B' }
    ];
  }

  function createLevel2() {
    const rails = [
      Rails.createRail({
        id: 'upper',
        label: 'Upper Manifold Rail',
        y: 236,
        slots: manifoldSlots()
      }),
      Rails.createRail({
        id: 'mid',
        label: 'Mid Relay Bridge',
        y: 350,
        slots: manifoldSlots()
      }),
      Rails.createRail({
        id: 'lower',
        label: 'Deep Conduit Rail',
        y: 464,
        slots: conduitSlots()
      })
    ];

    const nodes = [
      { id: 'l2-u1', label: '+3', value: 3, charge: '+', railId: 'upper', slotIndex: 0 },
      { id: 'l2-u2', label: '-2', value: -2, charge: '-', railId: 'upper', slotIndex: 2 },
      { id: 'l2-m1', label: '-2', value: -2, charge: '-', railId: 'mid', slotIndex: 1 },
      { id: 'l2-m2', label: '+4', value: 4, charge: '+', railId: 'mid', slotIndex: 3 },
      { id: 'l2-l1', label: '+2', value: 2, charge: '+', railId: 'lower', slotIndex: 2 },
      { id: 'l2-l2', label: '-3', value: -3, charge: '-', railId: 'lower', slotIndex: 5 }
    ];

    const barriers = [
      {
        id: 'barrier-mid',
        label: 'Calcite Tide Gate α',
        railId: 'mid',
        slotIndex: 3,
        clearDuration: 4.5,
        warnDuration: 1.8,
        activeDuration: 2.6,
        phaseOffset: 0
      },
      {
        id: 'barrier-lower',
        label: 'Calcite Tide Gate β',
        railId: 'lower',
        slotIndex: 4,
        clearDuration: 4.0,
        warnDuration: 1.7,
        activeDuration: 2.5,
        phaseOffset: 3.8
      }
    ];

    return {
      id: 'level-2',
      index: 1,
      title: 'Calcifying Tide',
      subtitle: 'Balance the propagated 3-rail network while avoiding calcifying tide barriers.',
      hint: 'Center 1×C slots propagate through Aux Chamber C into A (+0.5×) and B (−0.5×). Keep C inside SAFE 6–16!',
      baseA: 12,
      baseB: 15,
      baseC: 10,
      hasAux: true,
      auxNeutral: 10,
      auxSafeMin: 6,
      auxSafeMax: 16,
      propagation: {
        enabled: true,
        aFactor: 0.5,
        bFactor: -0.5
      },
      tolerance: 0.25,
      overloadThreshold: 24,
      overloadDeltaThreshold: 13.5,
      timeLimit: 120,
      requiredStabilityTime: 3.0,
      parMoves: 5,
      maxIntegrity: 100,
      rails,
      nodes,
      barriers
    };
  }

  return {
    createLevel2
  };
});
