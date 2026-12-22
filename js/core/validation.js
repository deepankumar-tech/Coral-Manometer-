/**
 * Coral Manometer — Rail Move Validation
 * Validates slot bounds, rail occupancy, and path clearance during node sliding.
 */
(function (root, factory) {
  const Nodes =
    (root.CoralManometer && root.CoralManometer.Nodes) ||
    (typeof require === 'function' ? require('./nodes.js') : null);
  const exported = factory(Nodes);
  if (typeof module === 'object' && module.exports) {
    module.exports = exported;
  }
  root.CoralManometer = root.CoralManometer || {};
  root.CoralManometer.Validation = exported;
})(typeof globalThis !== 'undefined' ? globalThis : window, function (Nodes) {
  function sameCharge(a, b) {
    if (Nodes && Nodes.haveIdenticalCharge) {
      return Nodes.haveIdenticalCharge(a, b);
    }
    return Boolean(a && b && a.charge === b.charge);
  }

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

  function findAdjacentSameCharge(nodes, movingNode, targetSlot) {
    const neighbors = [targetSlot - 1, targetSlot + 1];
    for (let i = 0; i < neighbors.length; i++) {
      const occ = getOccupant(nodes, movingNode.railId, neighbors[i], movingNode.id);
      if (occ && sameCharge(movingNode, occ)) {
        return occ;
      }
    }
    return null;
  }

  function findPathBarrier(barriers, railId, startSlot, targetSlot) {
    if (!barriers || !barriers.length) return null;
    const step = targetSlot > startSlot ? 1 : -1;
    for (let s = startSlot + step; step > 0 ? s <= targetSlot : s >= targetSlot; s += step) {
      const hit = barriers.find(function (b) {
        return b.phase === 'active' && b.railId === railId && b.slotIndex === s;
      });
      if (hit) return hit;
    }
    return null;
  }

  function validateMove(params) {
    const node = params.node;
    const rail = params.rail;
    const nodes = params.nodes || [];
    const barriers = params.barriers || [];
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

    const barrierHit = findPathBarrier(barriers, rail.id, node.slotIndex, targetSlot);
    if (barrierHit) {
      return {
        valid: false,
        code: 'barrier_blocked',
        reason: `${barrierHit.label} is calcified at slot ${barrierHit.slotIndex + 1} — wait for the tide to clear!`,
        blockerBarrier: barrierHit,
        blockedSlot: barrierHit.slotIndex
      };
    }

    const directOccupant = getOccupant(nodes, rail.id, targetSlot, node.id);
    if (directOccupant) {
      const repelled = sameCharge(node, directOccupant);
      return {
        valid: false,
        code: repelled ? 'same_charge_collision' : 'occupied',
        reason: repelled
          ? `Identical charge repulsion! (${node.charge}) cannot collide with (${directOccupant.charge}).`
          : `Slot occupied by ${directOccupant.label}. Each socket holds one coral node.`,
        blockerNode: directOccupant,
        blockedSlot: targetSlot
      };
    }

    const pathHit = findPathOccupant(nodes, node, targetSlot);
    if (pathHit) {
      const repelled = sameCharge(node, pathHit.occupant);
      return {
        valid: false,
        code: repelled ? 'same_charge_collision' : 'path_blocked',
        reason: repelled
          ? `Repelled along rail! (${node.charge}) cannot cross identical charge (${pathHit.occupant.charge}).`
          : `Path blocked by ${pathHit.occupant.label} at slot ${pathHit.slotIndex + 1}.`,
        blockerNode: pathHit.occupant,
        blockedSlot: pathHit.slotIndex
      };
    }

    const adjacentSame = findAdjacentSameCharge(nodes, node, targetSlot);
    if (adjacentSame) {
      return {
        valid: false,
        code: 'same_charge_repulsion',
        reason: `Identical charges (${node.charge} / ${adjacentSame.charge}) repel — leave a gap or opposite charge between them.`,
        blockerNode: adjacentSame,
        blockedSlot: adjacentSame.slotIndex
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
        barriers: params.barriers,
        targetSlot: s
      });
      if (res.valid) {
        statuses.push('valid');
      } else if (res.code === 'barrier_blocked') {
        statuses.push('barrier');
      } else if (res.code === 'same_charge_repulsion' || res.code === 'same_charge_collision') {
        statuses.push('repulsion');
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
    findPathBarrier,
    findAdjacentSameCharge,
    validateMove,
    computeSlotPreviews
  };
});
