/**
 * Coral Manometer — Main Application Bootstrap
 * Orchestrates canvas loop, game state, simulation modules, renderers, input, HUD, and audio.
 */
(function () {
  const CM = window.CoralManometer || {};
  const Config = CM.Config;
  const Canvas = CM.Canvas;
  const State = CM.State;

  function boot() {
    const canvas = document.getElementById('game-canvas');
    if (!canvas || !Canvas || !State) return;

    const viewport = Canvas.createCanvasViewport(canvas);
    const store = State.createGameStore({ totalLevels: 2 });

    function update(dt) {
      store.state.worldTime += dt;
    }

    function render(ctx, vp) {
      // Base pelagic backdrop until dedicated background renderer is attached
      const grad = ctx.createLinearGradient(0, 0, 0, vp.cssHeight);
      grad.addColorStop(0, Config.COLORS.deepTop);
      grad.addColorStop(0.55, Config.COLORS.deepMid);
      grad.addColorStop(1, Config.COLORS.deepBottom);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, vp.cssWidth, vp.cssHeight);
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
