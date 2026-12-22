/**
 * Coral Manometer — Rail Move Validation
 * Validates slot bounds, rail occupancy, and path clearance during node sliding.
 */
(function (root, factory) {
  const exported = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = exported;
  }
  root.CoralManometer = root.CoralManometer || {};
  root.CoralManometer.Validation = exported;
})(typeof globalThis !== 'undefined' ? globalThis : window, function () {
  function getOccupant(nodes, railId, slotIndex, excludeNodeId) {
    return (
      (nodes || []).find(function (n) {
        return n.id !== excludeNodeId && n.railId === railId && n.slotIndex === slotIndex;
      }) || null
    );
  }

  function findPathOccupant(nodes, movingNode, targetSlot) {
    const start = movingNode.slotIndex;
    const step = targetSlot > start ? 1 : -1;
    for (let s = start + step; step > 0 ? s <= targetSlot : s >= targetSlot; s += step) {
      const occ = getOccupant(nodes, movingNode.railId, s, movingNode.id);
      if (occ) {
        return { occupant: occ, slotIndex: s };
      }
    }
    return null;
  }

  function validateMove(params) {
    const node = params.node;
    const rail = params.rail;
    const nodes = params.nodes || [];
    const targetSlot = params.targetSlot;

    if (!node || !rail || !rail.slots) {
      return { valid: false, code: 'bounds', reason: 'Invalid rail or node reference.' };
    }
    if (targetSlot < 0 || targetSlot >= rail.slots.length) {
      return { valid: false, code: 'bounds', reason: 'Target slot is outside the calibration rail.' };
    }
    if (targetSlot === node.slotIndex) {
      return { valid: false, code: 'same', reason: 'Node is already seated in that slot.' };
    }

    const directOccupant = getOccupant(nodes, rail.id, targetSlot, node.id);
    if (directOccupant) {
      return {
        valid: false,
        code: 'occupied',
        reason: `Slot occupied by ${directOccupant.label}. Each socket holds one coral node.`,
        blockerNode: directOccupant,
        blockedSlot: targetSlot
      };
    }

    const pathHit = findPathOccupant(nodes, node, targetSlot);
    if (pathHit) {
      return {
        valid: false,
        code: 'path_blocked',
        reason: `Path blocked by ${pathHit.occupant.label} at slot ${pathHit.slotIndex + 1}.`,
        blockerNode: pathHit.occupant,
        blockedSlot: pathHit.slotIndex
      };
    }

    return { valid: true, code: 'valid', reason: 'Slot clear.' };
  }

  function computeSlotPreviews(params) {
    const node = params.node;
    const rail = params.rail;
    if (!node || !rail) return {};

    const statuses = [];
    for (let s = 0; s < rail.slots.length; s++) {
      if (s === node.slotIndex) {
        statuses.push('current');
        continue;
      }
      const res = validateMove({
        node,
        rail,
        nodes: params.nodes,
        targetSlot: s
      });
      if (res.valid) {
        statuses.push('valid');
      } else {
        statuses.push('blocked');
      }
    }

    const map = {};
    map[rail.id] = statuses;
    return map;
  }

  return {
    getOccupant,
    findPathOccupant,
    validateMove,
    computeSlotPreviews
  };
});
