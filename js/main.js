/**
 * Coral Manometer — Main Application Bootstrap
 * Orchestrates canvas loop, game state, simulation modules, renderers, input, HUD, and audio.
 */
(function () {
  const CM = window.CoralManometer || {};
  const Config = CM.Config;
  const Canvas = CM.Canvas;
  const State = CM.State;
  const BackgroundRenderer = CM.BackgroundRenderer;
  const CoralRenderer = CM.CoralRenderer;
  const ParticleSystem = CM.ParticleSystem;
  const TankRenderer = CM.TankRenderer;
  const ManometerRenderer = CM.ManometerRenderer;
  const FluidPhysics = CM.FluidPhysics;

  function boot() {
    const canvas = document.getElementById('game-canvas');
    if (!canvas || !Canvas || !State) return;

    const viewport = Canvas.createCanvasViewport(canvas);
    const store = State.createGameStore({ totalLevels: 2 });
    const particles = ParticleSystem ? ParticleSystem.createParticleSystem() : null;
    const fluid = FluidPhysics ? FluidPhysics.createFluidSimulation() : null;
    let previewDelta = 0;

    function update(dt) {
      store.state.worldTime += dt;
      previewDelta = Math.sin(store.state.worldTime * 0.75) * 6;
      if (fluid) fluid.update(dt, previewDelta);
      if (particles) particles.update(dt);
    }

    function render(ctx, vp) {
      const t = store.state.worldTime;
      if (BackgroundRenderer) {
        BackgroundRenderer.render(ctx, viewport, t, store.state.currentLevelIndex === 1);
      } else {
        const grad = ctx.createLinearGradient(0, 0, 0, vp.cssHeight);
        grad.addColorStop(0, Config.COLORS.deepTop);
        grad.addColorStop(0.55, Config.COLORS.deepMid);
        grad.addColorStop(1, Config.COLORS.deepBottom);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, vp.cssWidth, vp.cssHeight);
      }

      viewport.enterWorldSpace();
      if (particles) particles.renderAmbient(ctx, t);
      if (ManometerRenderer) {
        ManometerRenderer.render(ctx, {
          leftOffset: fluid ? fluid.state.leftOffset : previewDelta * 11,
          rightOffset: fluid ? fluid.state.rightOffset : -previewDelta * 11,
          ripple: fluid ? fluid.state.ripple : 0,
          deltaP: previewDelta,
          balanced: Math.abs(previewDelta) < 0.35,
          time: t
        });
      }
      if (TankRenderer) {
        TankRenderer.render(ctx, {
          pressureA: 14 + previewDelta * 0.5,
          pressureB: 14 - previewDelta * 0.5,
          balanced: Math.abs(previewDelta) < 0.35,
          time: t,
          showAux: false
        });
      }
      if (CoralRenderer) {
        CoralRenderer.render(ctx, t, 0.25);
      }
      if (particles) particles.renderBursts(ctx);
      viewport.exitWorldSpace();
    }

    viewport.startLoop(update, render);

    window.__coralApp = {
      viewport,
      store
    };
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
