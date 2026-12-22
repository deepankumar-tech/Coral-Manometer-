/**
 * Coral Manometer — Level 1: Reef Calibration
 * Twin calibration rails feeding Tank A and Tank B across the primary U-tube manometer.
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
  root.CoralManometer.Level1 = exported;
})(typeof globalThis !== 'undefined' ? globalThis : window, function (Rails) {
  function standardSlots() {
    return [
      { target: 'A', weight: 2, label: '2×A' },
      { target: 'A', weight: 1, label: '1×A' },
      { target: 'none', weight: 0, label: 'PARK' },
      { target: 'none', weight: 0, label: 'PARK' },
      { target: 'B', weight: 1, label: '1×B' },
      { target: 'B', weight: 2, label: '2×B' }
    ];
  }

  function createLevel1() {
    const rails = [
      Rails.createRail({
        id: 'upper',
        label: 'Upper Calibration Rail',
        y: 274,
        slots: standardSlots()
      }),
      Rails.createRail({
        id: 'lower',
        label: 'Lower Calibration Rail',
        y: 416,
        slots: standardSlots()
      })
    ];

    const nodes = [
      { id: 'l1-u1', label: '+3', value: 3, charge: '+', railId: 'upper', slotIndex: 1 },
      { id: 'l1-u2', label: '-2', value: -2, charge: '-', railId: 'upper', slotIndex: 2 },
      { id: 'l1-u3', label: '+2', value: 2, charge: '+', railId: 'upper', slotIndex: 4 },
      { id: 'l1-l1', label: '+4', value: 4, charge: '+', railId: 'lower', slotIndex: 2 },
      { id: 'l1-l2', label: '-3', value: -3, charge: '-', railId: 'lower', slotIndex: 4 }
    ];

    return {
      id: 'level-1',
      index: 0,
      title: 'Reef Calibration',
      subtitle: 'Equalize Tank A and Tank B across the U-tube manometer.',
      hint: 'Slide coral nodes left/right to equalize Tank A and Tank B (ΔP ≈ 0). Opposite charges can sit adjacent.',
      baseA: 14,
      baseB: 10,
      hasAux: false,
      tolerance: 0.25,
      overloadThreshold: 23.5,
      overloadDeltaThreshold: 12.5,
      timeLimit: 90,
      requiredStabilityTime: 2.5,
      parMoves: 4,
      maxIntegrity: 100,
      rails,
      nodes,
      barriers: []
    };
  }

  return {
    createLevel1
  };
});
