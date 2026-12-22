/**
 * Coral Manometer — Main Application Orchestrator
 * Connects viewport, state store, physics, validation, renderers, levels, and input controller.
 */
(function () {
  const CM = window.CoralManometer || {};
  const Config = CM.Config;
  const Canvas = CM.Canvas;
  const State = CM.State;
  const PressurePhysics = CM.PressurePhysics;
  const FluidPhysics = CM.FluidPhysics;
  const Nodes = CM.Nodes;
  const Rails = CM.Rails;
  const Validation = CM.Validation;
  const Rules = CM.Rules;
  const Barriers = CM.Barriers;
  const InputController = CM.InputController;
  const BackgroundRenderer = CM.BackgroundRenderer;
  const CoralRenderer = CM.CoralRenderer;
  const ParticleSystem = CM.ParticleSystem;
  const TankRenderer = CM.TankRenderer;
  const ManometerRenderer = CM.ManometerRenderer;
  const ConduitRenderer = CM.ConduitRenderer;
  const RailRenderer = CM.RailRenderer;
  const BarrierRenderer = CM.BarrierRenderer;
  const NodeRenderer = CM.NodeRenderer;
  const Level1 = CM.Level1;
  const Level2 = CM.Level2;

  function boot() {
    const canvas = document.getElementById('game-canvas');
    if (!canvas || !Canvas || !State) return;

    const viewport = Canvas.createCanvasViewport(canvas);
    const levels = [];
    if (Level1) levels.push(Level1.createLevel1);
    if (Level2) levels.push(Level2.createLevel2);

    const store = State.createGameStore({ totalLevels: Math.max(1, levels.length) });
    const particles = ParticleSystem ? ParticleSystem.createParticleSystem() : null;
    const fluid = FluidPhysics ? FluidPhysics.createFluidSimulation() : null;

    let activeLevel = null;
    let activeNodes = [];
    let activeBarriers = [];
    let pressureState = null;
    let repulsionArcs = [];

    function recalcPressure(snapFluid) {
      if (!activeLevel || !PressurePhysics) return;
      pressureState = PressurePhysics.calculatePressureState({
        baseA: activeLevel.baseA,
        baseB: activeLevel.baseB,
        baseC: activeLevel.baseC,
        hasAux: activeLevel.hasAux,
        auxNeutral: activeLevel.auxNeutral,
        auxSafeMin: activeLevel.auxSafeMin,
        auxSafeMax: activeLevel.auxSafeMax,
        propagation: activeLevel.propagation,
        tolerance: activeLevel.tolerance,
        overloadThreshold: activeLevel.overloadThreshold,
        overloadDeltaThreshold: activeLevel.overloadDeltaThreshold,
        rails: activeLevel.rails,
        nodes: activeNodes
      });
      if (snapFluid && fluid) {
        fluid.snapToDelta(pressureState.deltaP);
      }
    }

    function loadLevel(index) {
      const factory = levels[index] || levels[0];
      if (!factory) return;
      activeLevel = factory();
      activeNodes = Nodes.createNodes(activeLevel.nodes);
      activeBarriers = Barriers ? Barriers.createBarriers(activeLevel.barriers) : [];
      Nodes.syncNodeTargets(activeNodes, Rails, activeLevel.rails);
      Nodes.snapNodesToTargets(activeNodes);
      repulsionArcs = [];
      store.startLevel(index, activeLevel);
      recalcPressure(true);
    }

    function pushRepulsionArc(nodeA, nodeB) {
      repulsionArcs.push({
        x1: nodeA.x,
        y1: nodeA.y,
        x2: nodeB.x,
        y2: nodeB.y,
        charge: nodeA.charge,
        ttl: 0.48
      });
    }

    function attemptMove(node, targetSlot) {
      if (!activeLevel || store.state.screen !== State.SCREENS.PLAYING) return false;
      const rail = Rails.findRail(activeLevel.rails, node.railId);
      if (!rail) return false;

      const check = Validation.validateMove({
        node,
        rail,
        nodes: activeNodes,
        targetSlot
      });

      if (!check.valid) {
        if (check.code !== 'same') {
          Nodes.triggerNodeShake(node, 7, 0.34);
          store.setFeedback(check.reason, check.code.indexOf('same_charge') === 0 ? 'warn' : 'danger', 3.2);
          if (check.blockerNode && check.code.indexOf('same_charge') === 0) {
            pushRepulsionArc(node, check.blockerNode);
            if (particles) {
              const mx = (node.x + check.blockerNode.x) * 0.5;
              const my = (node.y + check.blockerNode.y) * 0.5;
              particles.emitSparks(mx, my, node.charge === '+' ? '#ff9f6e' : '#5ef2ff', 14);
            }
          }
          viewport.triggerShake(4, 0.16);
        }
        return false;
      }

      node.slotIndex = targetSlot;
      Nodes.syncNodeTargets(activeNodes, Rails, activeLevel.rails);
      store.recordMove();
      recalcPressure(false);

      if (fluid) {
        fluid.impulse(pressureState.deltaP * 2.2);
      }
      if (particles) {
        particles.emitBubbles(node.targetX, node.targetY, 10);
      }
      store.setFeedback(
        pressureState.isBalanced
          ? 'Equilibrium reached! Hold steady to calibrate.'
          : `Moved ${node.label} → ΔP is now ${pressureState.deltaP > 0 ? '+' : ''}${pressureState.deltaP.toFixed(1)} kPa.`,
        pressureState.isBalanced ? 'success' : 'info',
        2.6
      );
      return true;
    }

    const input = InputController.createInputController({
      canvas,
      viewport,
      getContext() {
        return {
          interactive: store.state.screen === State.SCREENS.PLAYING && Boolean(activeLevel),
          nodes: activeNodes,
          rails: activeLevel ? activeLevel.rails : [],
          getRail(id) {
            return activeLevel ? Rails.findRail(activeLevel.rails, id) : null;
          },
          hitTestNode(wx, wy) {
            return Nodes.hitTestNode(activeNodes, wx, wy, 10);
          },
          hitTestSlot(wx, wy, restrictRailId) {
            return activeLevel ? Rails.hitTestSlot(activeLevel.rails, wx, wy, restrictRailId, 38) : null;
          },
          getNearestSlot(railId, wx) {
            const rail = activeLevel ? Rails.findRail(activeLevel.rails, railId) : null;
            return rail ? Rails.getNearestSlot(rail, wx) : null;
          }
        };
      },
      callbacks: {
        onAttemptMove: attemptMove,
        onPickSound(node) {
          if (particles) particles.emitBubbles(node.x, node.y, 5);
        }
      }
    });

    // Basic title/retry wiring until full HUD module takes over
    const btnPlay = document.getElementById('btn-play');
    const titleScreen = document.getElementById('screen-title');
    if (btnPlay) {
      btnPlay.addEventListener('click', function () {
        if (titleScreen) titleScreen.classList.add('hidden');
        loadLevel(0);
      });
    }
    const btnRetry = document.getElementById('btn-retry');
    const gameOverScreen = document.getElementById('screen-game-over');
    if (btnRetry) {
      btnRetry.addEventListener('click', function () {
        if (gameOverScreen) gameOverScreen.classList.add('hidden');
        loadLevel(store.state.currentLevelIndex);
      });
    }
    const btnCompleteReplay = document.getElementById('btn-complete-replay');
    const completeScreen = document.getElementById('screen-level-complete');
    if (btnCompleteReplay) {
      btnCompleteReplay.addEventListener('click', function () {
        if (completeScreen) completeScreen.classList.add('hidden');
        loadLevel(store.state.currentLevelIndex);
      });
    }

    function finishLevelWin() {
      const breakdown = Rules.calculateScoreBreakdown({
        levelIndex: store.state.currentLevelIndex,
        moves: store.state.moves,
        parMoves: activeLevel.parMoves,
        timeRemaining: store.state.timeRemaining,
        integrity: store.state.integrity,
        hasBarriers: Boolean(activeLevel.barriers && activeLevel.barriers.length)
      });
      const isFinal = store.state.currentLevelIndex >= levels.length - 1;
      input.clearSelection();
      if (particles) {
        particles.emitBloom(600, 360, 42);
        particles.emitBloom(114, 340, 18);
        particles.emitBloom(1086, 340, 18);
      }
      store.completeLevel(breakdown, isFinal);
    }

    function finishLevelLoss(reason) {
      input.clearSelection();
      viewport.triggerShake(10, 0.42);
      if (particles) {
        particles.emitShards(600, 560, 20);
      }
      store.failLevel(reason);
    }

    function computePreviews() {
      const iState = input.getState();
      const activeId = iState.draggingId || iState.selectedId;
      if (!activeId || !activeLevel || store.state.screen !== State.SCREENS.PLAYING) return null;
      const node = activeNodes.find(function (n) {
        return n.id === activeId;
      });
      if (!node) return null;
      const rail = Rails.findRail(activeLevel.rails, node.railId);
      return Validation.computeSlotPreviews({
        node,
        rail,
        nodes: activeNodes
      });
    }

    function update(dt) {
      store.state.worldTime += dt;
      if (particles) particles.update(dt);

      if (activeLevel && pressureState) {
        Nodes.updateNodeVisuals(activeNodes, dt);
        if (fluid) fluid.update(dt, pressureState.deltaP);
        for (let i = repulsionArcs.length - 1; i >= 0; i--) {
          repulsionArcs[i].ttl -= dt;
          if (repulsionArcs[i].ttl <= 0) repulsionArcs.splice(i, 1);
        }

        if (store.state.screen === State.SCREENS.PLAYING) {
          store.tickFeedback(dt, activeLevel.hint);

          if (Barriers && activeBarriers.length) {
            Barriers.updateBarriers(activeBarriers, dt);
          }

          if (Rules) {
            const res = Rules.stepLevelConditions(store.state, pressureState, dt);
            if (pressureState.isBalanced && particles && Math.random() < dt * 9) {
              particles.emitBubbles(600, 560, 2);
            }
            if (res.outcome === 'win') {
              finishLevelWin();
            } else if (res.outcome === 'lose') {
              finishLevelLoss(res.reason);
            }
          }
        }
      }
    }

    function render(ctx) {
      const t = store.state.worldTime;
      const pState = pressureState || {
        pressureA: 17,
        pressureB: 9,
        deltaP: 8,
        harmony: 0.25,
        isBalanced: false
      };
      const stabilityProgress = store.state.requiredStabilityTime > 0
        ? store.state.stabilityTime / store.state.requiredStabilityTime
        : 0;

      BackgroundRenderer.render(ctx, viewport, t, store.state.currentLevelIndex === 1);

      viewport.enterWorldSpace();
      if (particles) particles.renderAmbient(ctx, t);

      ManometerRenderer.render(ctx, {
        leftOffset: fluid ? fluid.state.leftOffset : pState.deltaP * 11,
        rightOffset: fluid ? fluid.state.rightOffset : -pState.deltaP * 11,
        ripple: fluid ? fluid.state.ripple : 0,
        deltaP: pState.deltaP,
        balanced: pState.isBalanced,
        stabilityProgress,
        overloadRatio: store.state.overloadMeter / 100,
        time: t
      });

      // Subtle chamber objective banner above upper rail (Level 1)
      if (activeLevel && !activeLevel.hasAux) {
        ctx.save();
        ctx.fillStyle = 'rgba(4, 24, 38, 0.84)';
        ctx.beginPath();
        ctx.roundRect(450, 148, 300, 44, 12);
        ctx.fill();
        ctx.strokeStyle = pState.isBalanced ? '#6effb8' : 'rgba(112, 224, 240, 0.36)';
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#9bc4d3';
        ctx.font = '700 10px "Segoe UI", system-ui, sans-serif';
        ctx.fillText(`CHAMBER 1 · ${activeLevel.title.toUpperCase()}`, 600, 161);
        ctx.fillStyle = pState.isBalanced ? '#6effb8' : '#eaf9fc';
        ctx.font = '700 12.5px "Cascadia Code", Consolas, monospace';
        ctx.fillText(`GOAL: |ΔP| ≤ ${activeLevel.tolerance.toFixed(2)} kPa  (PAR ${activeLevel.parMoves})`, 600, 179);
        ctx.restore();
      }

      TankRenderer.render(ctx, {
        pressureA: pState.pressureA,
        pressureB: pState.pressureB,
        pressureC: pState.pressureC,
        auxSafeMin: pState.auxSafeMin,
        auxSafeMax: pState.auxSafeMax,
        balanced: pState.isBalanced,
        time: t,
        showAux: Boolean(activeLevel && activeLevel.hasAux)
      });

      if (activeLevel) {
        if (ConduitRenderer) {
          ConduitRenderer.render(ctx, activeLevel, pState, t);
        }
        const iState = input.getState();
        RailRenderer.render(ctx, activeLevel.rails, {
          time: t,
          slotPreviews: computePreviews(),
          hoveredSlot: iState.hoveredSlot
        });
        if (BarrierRenderer && activeBarriers.length) {
          BarrierRenderer.render(ctx, activeBarriers, activeLevel.rails, t);
        }
        NodeRenderer.render(ctx, activeNodes, {
          time: t,
          selectedId: iState.selectedId,
          hoveredId: iState.hoveredId,
          repulsionArcs
        });
      }

      CoralRenderer.render(ctx, t, pState.harmony);
      if (particles) particles.renderBursts(ctx);
      viewport.exitWorldSpace();
    }

    // Load Level 1 behind the title screen so the live canvas showcases the real apparatus
    if (levels.length) {
      activeLevel = levels[0]();
      activeNodes = Nodes.createNodes(activeLevel.nodes);
      Nodes.syncNodeTargets(activeNodes, Rails, activeLevel.rails);
      Nodes.snapNodesToTargets(activeNodes);
      recalcPressure(true);
    }

    viewport.startLoop(update, render);

    window.__coralApp = {
      viewport,
      store,
      loadLevel,
      getActiveState: function () {
        return { activeLevel, activeNodes, pressureState };
      }
    };
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
