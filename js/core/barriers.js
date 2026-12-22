/**
 * Coral Manometer — Calcifying Tide Barrier System
 * Periodic mineral tide barriers cycling through clear → warning → active (calcified) phases.
 */
(function (root, factory) {
  const exported = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = exported;
  }
  root.CoralManometer = root.CoralManometer || {};
  root.CoralManometer.Barriers = exported;
})(typeof globalThis !== 'undefined' ? globalThis : window, function () {
  function createBarriers(defs) {
    return (defs || []).map(function (d, idx) {
      const clearDuration = typeof d.clearDuration === 'number' ? d.clearDuration : 4.2;
      const warnDuration = typeof d.warnDuration === 'number' ? d.warnDuration : 1.7;
      const activeDuration = typeof d.activeDuration === 'number' ? d.activeDuration : 2.5;
      const totalCycle = clearDuration + warnDuration + activeDuration;
      const b = {
        id: d.id || `barrier-${idx}`,
        label: d.label || 'Calcite Barrier',
        railId: d.railId,
        slotIndex: d.slotIndex,
        clearDuration,
        warnDuration,
        activeDuration,
        totalCycle,
        timer: ((d.phaseOffset || 0) % totalCycle + totalCycle) % totalCycle,
        phase: 'clear',
        phaseProgress: 0,
        justActivated: false,
        justCleared: false,
        justWarned: false
      };
      syncPhase(b);
      return b;
    });
  }

  function syncPhase(barrier) {
    const t = barrier.timer;
    if (t < barrier.clearDuration) {
      barrier.phase = 'clear';
      barrier.phaseProgress = t / Math.max(0.01, barrier.clearDuration);
    } else if (t < barrier.clearDuration + barrier.warnDuration) {
      barrier.phase = 'warning';
      barrier.phaseProgress =
        (t - barrier.clearDuration) / Math.max(0.01, barrier.warnDuration);
    } else {
      barrier.phase = 'active';
      barrier.phaseProgress =
        (t - barrier.clearDuration - barrier.warnDuration) /
        Math.max(0.01, barrier.activeDuration);
    }
  }

  function updateBarriers(barriers, dt) {
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.1);
    const events = [];
    (barriers || []).forEach(function (b) {
      const prevPhase = b.phase;
      b.justActivated = false;
      b.justCleared = false;
      b.justWarned = false;

      b.timer = (b.timer + safeDt) % b.totalCycle;
      syncPhase(b);

      if (b.phase !== prevPhase) {
        if (b.phase === 'warning') {
          b.justWarned = true;
          events.push({ type: 'warning', barrier: b });
        } else if (b.phase === 'active') {
          b.justActivated = true;
          events.push({ type: 'activated', barrier: b });
        } else if (b.phase === 'clear') {
          b.justCleared = true;
          events.push({ type: 'cleared', barrier: b });
        }
      }
    });
    return events;
  }

  function getActiveBarrierAt(barriers, railId, slotIndex) {
    return (
      (barriers || []).find(function (b) {
        return b.phase === 'active' && b.railId === railId && b.slotIndex === slotIndex;
      }) || null
    );
  }

  function getWarningBarrierAt(barriers, railId, slotIndex) {
    return (
      (barriers || []).find(function (b) {
        return b.phase === 'warning' && b.railId === railId && b.slotIndex === slotIndex;
      }) || null
    );
  }

  function findSafeEjectionSlot(node, rail, nodes, barriers) {
    if (!rail || !rail.slots) return node.slotIndex;
    const candidates = [];
    for (let s = 0; s < rail.slots.length; s++) {
      if (s === node.slotIndex) continue;
      const occupied = (nodes || []).some(function (n) {
        return n.id !== node.id && n.railId === rail.id && n.slotIndex === s;
      });
      const locked = Boolean(getActiveBarrierAt(barriers, rail.id, s));
      if (!occupied && !locked) {
        const sameAdjacent = (nodes || []).some(function (n) {
          return (
            n.id !== node.id &&
            n.railId === rail.id &&
            n.charge === node.charge &&
            Math.abs(n.slotIndex - s) <= 1
          );
        });
        candidates.push({ slot: s, dist: Math.abs(s - node.slotIndex), penalty: sameAdjacent ? 1 : 0 });
      }
    }
    candidates.sort(function (a, b) {
      if (a.penalty !== b.penalty) return a.penalty - b.penalty;
      return a.dist - b.dist;
    });
    return candidates.length ? candidates[0].slot : node.slotIndex;
  }

  function resolveBarrierImpacts(events, nodes, rails, barriers) {
    const impacts = [];
    (events || []).forEach(function (ev) {
      if (ev.type !== 'activated') return;
      const b = ev.barrier;
      const trapped = (nodes || []).find(function (n) {
        return n.railId === b.railId && n.slotIndex === b.slotIndex;
      });
      if (!trapped) return;
      const rail = (rails || []).find(function (r) {
        return r.id === b.railId;
      });
      const ejectedTo = findSafeEjectionSlot(trapped, rail, nodes, barriers);
      trapped.slotIndex = ejectedTo;
      impacts.push({
        barrier: b,
        node: trapped,
        ejectedTo,
        damaged: true
      });
    });
    return impacts;
  }

  return {
    createBarriers,
    updateBarriers,
    getActiveBarrierAt,
    getWarningBarrierAt,
    findSafeEjectionSlot,
    resolveBarrierImpacts
  };
});
