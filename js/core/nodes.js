/**
 * Coral Manometer — Pressure Node System
 * Data model, charge helpers, hit-testing, and spring interpolation for movable pressure nodes.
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
  root.CoralManometer.Nodes = exported;
})(typeof globalThis !== 'undefined' ? globalThis : window, function (Config) {
  const DEFAULT_RADIUS = (Config && Config.LAYOUT && Config.LAYOUT.nodeRadius) || 23;

  function inferCharge(value, explicitCharge) {
    if (explicitCharge === '+' || explicitCharge === '-') return explicitCharge;
    return value >= 0 ? '+' : '-';
  }

  function createNode(def, index) {
    const value = typeof def.value === 'number' ? def.value : 0;
    const charge = inferCharge(value, def.charge);
    return {
      id: def.id || `node-${index || 0}`,
      label: def.label || `${value > 0 ? '+' : ''}${value}`,
      value,
      charge,
      railId: def.railId,
      slotIndex: def.slotIndex,
      radius: def.radius || DEFAULT_RADIUS,
      x: typeof def.x === 'number' ? def.x : 0,
      y: typeof def.y === 'number' ? def.y : 0,
      targetX: typeof def.x === 'number' ? def.x : 0,
      targetY: typeof def.y === 'number' ? def.y : 0,
      pulsePhase: (index || 0) * 1.15,
      shakeTimer: 0,
      shakeMag: 0,
      dragging: false
    };
  }

  function createNodes(defs) {
    return (defs || []).map(function (d, idx) {
      return createNode(d, idx);
    });
  }

  function cloneNodes(nodes) {
    return (nodes || []).map(function (n) {
      return Object.assign({}, n);
    });
  }

  function haveIdenticalCharge(nodeA, nodeB) {
    if (!nodeA || !nodeB) return false;
    return nodeA.charge === nodeB.charge;
  }

  function triggerNodeShake(node, magnitude, duration) {
    if (!node) return;
    node.shakeMag = magnitude || 7;
    node.shakeTimer = duration || 0.34;
  }

  function syncNodeTargets(nodes, railApi, rails) {
    const railMap = {};
    (rails || []).forEach(function (r) {
      railMap[r.id] = r;
    });
    (nodes || []).forEach(function (node) {
      const rail = railMap[node.railId];
      if (!rail || !railApi) return;
      const pos = railApi.getSlotPosition(rail, node.slotIndex);
      node.targetX = pos.x;
      node.targetY = pos.y;
    });
  }

  function snapNodesToTargets(nodes) {
    (nodes || []).forEach(function (node) {
      node.x = node.targetX;
      node.y = node.targetY;
    });
  }

  function updateNodeVisuals(nodes, dt) {
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.05);
    const lerpFactor = 1 - Math.exp(-15 * safeDt);
    (nodes || []).forEach(function (node) {
      if (!node.dragging) {
        node.x += (node.targetX - node.x) * lerpFactor;
        node.y += (node.targetY - node.y) * lerpFactor;
      }
      if (node.shakeTimer > 0) {
        node.shakeTimer = Math.max(0, node.shakeTimer - safeDt);
      }
    });
  }

  function hitTestNode(nodes, worldX, worldY, pad) {
    const extra = typeof pad === 'number' ? pad : 8;
    for (let i = (nodes || []).length - 1; i >= 0; i--) {
      const n = nodes[i];
      const dx = worldX - n.x;
      const dy = worldY - n.y;
      const hitR = n.radius + extra;
      if (dx * dx + dy * dy <= hitR * hitR) {
        return n;
      }
    }
    return null;
  }

  return {
    createNode,
    createNodes,
    cloneNodes,
    inferCharge,
    haveIdenticalCharge,
    triggerNodeShake,
    syncNodeTargets,
    snapNodesToTargets,
    updateNodeVisuals,
    hitTestNode
  };
});
