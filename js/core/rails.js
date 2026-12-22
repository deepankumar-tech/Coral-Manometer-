/**
 * Coral Manometer — Rail Movement & Positioning Geometry
 * Computes discrete rail slot positions, hit-testing, and nearest-slot snapping.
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
  root.CoralManometer.Rails = exported;
})(typeof globalThis !== 'undefined' ? globalThis : window, function (Config) {
  const L = (Config && Config.LAYOUT) || {
    railLeftX: 304,
    railRightX: 896
  };

  function createRail(def) {
    const slots = (def.slots || []).map(function (s, idx) {
      return {
        index: idx,
        target: s.target || 'none',
        weight: typeof s.weight === 'number' ? s.weight : 0,
        label: s.label || (s.target && s.target !== 'none' && s.weight ? `${s.weight}×${s.target}` : 'PARK')
      };
    });
    const xStart = typeof def.xStart === 'number' ? def.xStart : L.railLeftX;
    const xEnd = typeof def.xEnd === 'number' ? def.xEnd : L.railRightX;
    const count = Math.max(1, slots.length);
    const padding = typeof def.padding === 'number' ? def.padding : 42;
    const usableW = Math.max(0, xEnd - xStart - padding * 2);
    const step = count > 1 ? usableW / (count - 1) : 0;

    return {
      id: def.id,
      label: def.label || def.id,
      y: def.y,
      xStart,
      xEnd,
      padding,
      step,
      slots
    };
  }

  function getSlotPosition(rail, slotIndex) {
    if (!rail) return { x: 0, y: 0 };
    const clamped = Math.max(0, Math.min(rail.slots.length - 1, slotIndex));
    const x = rail.slots.length > 1
      ? rail.xStart + rail.padding + clamped * rail.step
      : (rail.xStart + rail.xEnd) * 0.5;
    return { x, y: rail.y };
  }

  function getNearestSlot(rail, worldX) {
    if (!rail || !rail.slots.length) return null;
    let bestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < rail.slots.length; i++) {
      const pos = getSlotPosition(rail, i);
      const d = Math.abs(worldX - pos.x);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
    return bestIdx;
  }

  function hitTestSlot(rails, worldX, worldY, restrictRailId, radius) {
    const hitR = typeof radius === 'number' ? radius : 36;
    for (let i = 0; i < (rails || []).length; i++) {
      const rail = rails[i];
      if (restrictRailId && rail.id !== restrictRailId) continue;
      if (Math.abs(worldY - rail.y) > hitR + 8) continue;
      for (let s = 0; s < rail.slots.length; s++) {
        const pos = getSlotPosition(rail, s);
        if (Math.hypot(worldX - pos.x, worldY - pos.y) <= hitR) {
          return { railId: rail.id, slotIndex: s, x: pos.x, y: pos.y };
        }
      }
    }
    return null;
  }

  function findRail(rails, railId) {
    return (rails || []).find(function (r) {
      return r.id === railId;
    }) || null;
  }

  return {
    createRail,
    getSlotPosition,
    getNearestSlot,
    hitTestSlot,
    findRail
  };
});
