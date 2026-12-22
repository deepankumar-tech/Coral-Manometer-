/**
 * Coral Manometer — Input Controller (Node Selection & Movement)
 * Supports pointer drag-and-drop (mouse & touch), click-to-select + click-slot-to-move,
 * and full keyboard navigation along calibration rails.
 */
(function (root, factory) {
  const exported = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = exported;
  }
  root.CoralManometer = root.CoralManometer || {};
  root.CoralManometer.InputController = exported;
})(typeof globalThis !== 'undefined' ? globalThis : window, function () {
  function createInputController(options) {
    const canvas = options.canvas;
    const viewport = options.viewport;
    const getContext = options.getContext;
    const callbacks = options.callbacks || {};

    let selectedId = null;
    let hoveredId = null;
    let hoveredSlot = null;
    let draggingNode = null;
    let dragPointerId = null;
    let dragStartWorld = null;
    let dragMoved = false;

    function clearDrag() {
      if (draggingNode) {
        draggingNode.dragging = false;
      }
      draggingNode = null;
      dragPointerId = null;
      dragStartWorld = null;
      dragMoved = false;
    }

    function setSelected(nodeId) {
      selectedId = nodeId || null;
      if (callbacks.onSelect) callbacks.onSelect(selectedId);
    }

    function findNodeById(ctx, id) {
      if (!ctx || !ctx.nodes || !id) return null;
      return ctx.nodes.find(function (n) {
        return n.id === id;
      }) || null;
    }

    function handlePointerDown(ev) {
      const ctx = getContext ? getContext() : null;
      if (!ctx || !ctx.interactive) return;

      canvas.focus({ preventScroll: true });
      const world = viewport.clientToWorld(ev.clientX, ev.clientY);
      const hitNode = ctx.hitTestNode ? ctx.hitTestNode(world.x, world.y) : null;

      if (hitNode) {
        const wasSelected = selectedId === hitNode.id;
        setSelected(hitNode.id);
        draggingNode = hitNode;
        draggingNode.dragging = true;
        dragPointerId = ev.pointerId;
        dragStartWorld = { x: world.x, y: world.y };
        dragMoved = false;
        if (canvas.setPointerCapture) {
          try {
            canvas.setPointerCapture(ev.pointerId);
          } catch (_) {
            // Ignore capture errors on synthetic events
          }
        }
        if (!wasSelected && callbacks.onPickSound) {
          callbacks.onPickSound(hitNode);
        }
        if (callbacks.onDragPreview) {
          callbacks.onDragPreview(hitNode, world.x, world.y);
        }
        return;
      }

      // Click-slot-to-move when a node is already selected
      if (selectedId && ctx.hitTestSlot) {
        const slotHit = ctx.hitTestSlot(world.x, world.y);
        const selNode = findNodeById(ctx, selectedId);
        if (slotHit && selNode && slotHit.railId === selNode.railId) {
          if (callbacks.onAttemptMove) {
            callbacks.onAttemptMove(selNode, slotHit.slotIndex);
          }
          return;
        }
      }

      setSelected(null);
      if (callbacks.onDragPreview) callbacks.onDragPreview(null, world.x, world.y);
    }

    function handlePointerMove(ev) {
      const ctx = getContext ? getContext() : null;
      if (!ctx || !ctx.interactive) return;

      const world = viewport.clientToWorld(ev.clientX, ev.clientY);

      if (draggingNode && ev.pointerId === dragPointerId) {
        const dx = world.x - dragStartWorld.x;
        const dy = world.y - dragStartWorld.y;
        if (Math.hypot(dx, dy) > 6) {
          dragMoved = true;
        }
        const rail = ctx.getRail ? ctx.getRail(draggingNode.railId) : null;
        if (rail) {
          draggingNode.x = Math.max(rail.xStart - 16, Math.min(rail.xEnd + 16, world.x));
          draggingNode.y = rail.y + Math.max(-18, Math.min(18, (world.y - rail.y) * 0.25));
        }
        hoveredSlot = ctx.hitTestSlot ? ctx.hitTestSlot(world.x, world.y, draggingNode.railId) : null;
        if (callbacks.onDragPreview) {
          callbacks.onDragPreview(draggingNode, world.x, world.y);
        }
        canvas.style.cursor = 'grabbing';
        return;
      }

      const hitNode = ctx.hitTestNode ? ctx.hitTestNode(world.x, world.y) : null;
      hoveredId = hitNode ? hitNode.id : null;
      if (selectedId && ctx.hitTestSlot) {
        const selNode = findNodeById(ctx, selectedId);
        hoveredSlot = selNode ? ctx.hitTestSlot(world.x, world.y, selNode.railId) : null;
      } else {
        hoveredSlot = null;
      }
      canvas.style.cursor = hitNode ? 'grab' : hoveredSlot ? 'pointer' : 'default';
    }

    function handlePointerUp(ev) {
      if (!draggingNode || ev.pointerId !== dragPointerId) return;
      const ctx = getContext ? getContext() : null;
      const node = draggingNode;
      const didMove = dragMoved;
      const world = viewport.clientToWorld(ev.clientX, ev.clientY);

      clearDrag();
      canvas.style.cursor = 'grab';

      if (ctx && ctx.interactive && didMove && ctx.getNearestSlot) {
        const targetSlot = ctx.getNearestSlot(node.railId, world.x);
        if (targetSlot !== null && targetSlot !== node.slotIndex && callbacks.onAttemptMove) {
          callbacks.onAttemptMove(node, targetSlot);
        }
      }
      if (callbacks.onDragPreview) {
        callbacks.onDragPreview(null, world.x, world.y);
      }
      hoveredSlot = null;
    }

    function handleKeyDown(ev) {
      if (ev.key === 'p' || ev.key === 'P') {
        if (callbacks.onAction) callbacks.onAction('pause');
        return;
      }
      if (ev.key === 'r' || ev.key === 'R') {
        if (callbacks.onAction) callbacks.onAction('restart');
        return;
      }
      if (ev.key === 'm' || ev.key === 'M') {
        if (callbacks.onAction) callbacks.onAction('mute');
        return;
      }
      if (ev.key === 'h' || ev.key === 'H') {
        if (callbacks.onAction) callbacks.onAction('rules');
        return;
      }
      if (ev.key === 'Escape') {
        if (draggingNode) {
          clearDrag();
          if (callbacks.onDragPreview) callbacks.onDragPreview(null, 0, 0);
        } else if (selectedId) {
          setSelected(null);
        } else if (callbacks.onAction) {
          callbacks.onAction('escape');
        }
        return;
      }

      const ctx = getContext ? getContext() : null;
      if (!ctx || !ctx.interactive || !ctx.nodes || !ctx.nodes.length) return;

      if (ev.key === 'Tab') {
        ev.preventDefault();
        const nodes = ctx.nodes;
        const idx = nodes.findIndex(function (n) {
          return n.id === selectedId;
        });
        const step = ev.shiftKey ? -1 : 1;
        const nextIdx = idx < 0 ? 0 : (idx + step + nodes.length) % nodes.length;
        setSelected(nodes[nextIdx].id);
        if (callbacks.onPickSound) callbacks.onPickSound(nodes[nextIdx]);
        return;
      }

      if (ev.key === 'ArrowUp' || ev.key === 'ArrowDown') {
        ev.preventDefault();
        const rails = ctx.rails || [];
        if (!rails.length) return;
        const current = findNodeById(ctx, selectedId) || ctx.nodes[0];
        const railIdx = rails.findIndex(function (r) {
          return r.id === current.railId;
        });
        const dir = ev.key === 'ArrowUp' ? -1 : 1;
        const nextRailIdx = (railIdx + dir + rails.length) % rails.length;
        const targetRail = rails[nextRailIdx];
        const candidates = ctx.nodes.filter(function (n) {
          return n.railId === targetRail.id;
        });
        if (candidates.length) {
          candidates.sort(function (a, b) {
            return Math.abs(a.slotIndex - current.slotIndex) - Math.abs(b.slotIndex - current.slotIndex);
          });
          setSelected(candidates[0].id);
          if (callbacks.onPickSound) callbacks.onPickSound(candidates[0]);
        }
        return;
      }

      if (ev.key === 'ArrowLeft' || ev.key === 'ArrowRight') {
        ev.preventDefault();
        let current = findNodeById(ctx, selectedId);
        if (!current) {
          current = ctx.nodes[0];
          setSelected(current.id);
          if (callbacks.onPickSound) callbacks.onPickSound(current);
          return;
        }
        const dir = ev.key === 'ArrowLeft' ? -1 : 1;
        const rail = ctx.getRail ? ctx.getRail(current.railId) : null;
        if (!rail) return;
        const nextSlot = current.slotIndex + dir;
        if (nextSlot >= 0 && nextSlot < rail.slots.length && callbacks.onAttemptMove) {
          callbacks.onAttemptMove(current, nextSlot);
        }
      }
    }

    canvas.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
    window.addEventListener('keydown', handleKeyDown);

    return {
      getState() {
        return {
          selectedId,
          hoveredId,
          hoveredSlot,
          draggingId: draggingNode ? draggingNode.id : null
        };
      },
      clearSelection() {
        clearDrag();
        setSelected(null);
        hoveredSlot = null;
      },
      destroy() {
        canvas.removeEventListener('pointerdown', handlePointerDown);
        window.removeEventListener('pointermove', handlePointerMove);
        window.removeEventListener('pointerup', handlePointerUp);
        window.removeEventListener('pointercancel', handlePointerUp);
        window.removeEventListener('keydown', handleKeyDown);
      }
    };
  }

  return {
    createInputController
  };
});
