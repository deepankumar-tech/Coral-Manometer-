/**
 * Coral Manometer — HiDPI Canvas Rendering Setup & Coordinate Transform
 */
(function (root, factory) {
  const Config = root.CoralManometer && root.CoralManometer.Config;
  const exported = factory(Config);
  if (typeof module === 'object' && module.exports) {
    module.exports = exported;
  }
  root.CoralManometer = root.CoralManometer || {};
  root.CoralManometer.Canvas = exported;
})(typeof globalThis !== 'undefined' ? globalThis : window, function (Config) {
  const LOGICAL_WIDTH = Config ? Config.LOGICAL_WIDTH : 1200;
  const LOGICAL_HEIGHT = Config ? Config.LOGICAL_HEIGHT : 720;
  const MAX_DT = Config ? Config.MAX_DT : 0.05;

  function createCanvasViewport(canvas) {
    const ctx = canvas.getContext('2d');
    const state = {
      canvas,
      ctx,
      cssWidth: LOGICAL_WIDTH,
      cssHeight: LOGICAL_HEIGHT,
      dpr: 1,
      scale: 1,
      offsetX: 0,
      offsetY: 0,
      shakeIntensity: 0,
      shakeDuration: 0,
      shakeElapsed: 0,
      shakeX: 0,
      shakeY: 0,
      rafId: null,
      lastTime: 0,
      running: false
    };

    function resize() {
      const rect = canvas.getBoundingClientRect();
      const width = Math.max(320, rect.width || window.innerWidth);
      const height = Math.max(240, rect.height || window.innerHeight);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      state.cssWidth = width;
      state.cssHeight = height;
      state.dpr = dpr;

      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);

      const scaleX = width / LOGICAL_WIDTH;
      const scaleY = height / LOGICAL_HEIGHT;
      state.scale = Math.min(scaleX, scaleY);
      state.offsetX = (width - LOGICAL_WIDTH * state.scale) * 0.5;
      state.offsetY = (height - LOGICAL_HEIGHT * state.scale) * 0.5;
    }

    function clientToWorld(clientX, clientY) {
      const rect = canvas.getBoundingClientRect();
      const localX = clientX - rect.left;
      const localY = clientY - rect.top;
      return {
        x: (localX - state.offsetX) / state.scale,
        y: (localY - state.offsetY) / state.scale
      };
    }

    function worldToClient(worldX, worldY) {
      const rect = canvas.getBoundingClientRect();
      return {
        x: rect.left + state.offsetX + worldX * state.scale,
        y: rect.top + state.offsetY + worldY * state.scale
      };
    }

    function triggerShake(intensity, duration) {
      state.shakeIntensity = Math.max(state.shakeIntensity, intensity || 6);
      state.shakeDuration = Math.max(state.shakeDuration, duration || 0.25);
      state.shakeElapsed = 0;
    }

    function updateShake(dt) {
      if (state.shakeDuration <= 0 || state.shakeElapsed >= state.shakeDuration) {
        state.shakeX = 0;
        state.shakeY = 0;
        state.shakeIntensity = 0;
        state.shakeDuration = 0;
        return;
      }
      state.shakeElapsed += dt;
      const decay = 1 - state.shakeElapsed / state.shakeDuration;
      const mag = state.shakeIntensity * decay * decay;
      state.shakeX = (Math.random() * 2 - 1) * mag;
      state.shakeY = (Math.random() * 2 - 1) * mag;
    }

    function beginFrame() {
      ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
      ctx.clearRect(0, 0, state.cssWidth, state.cssHeight);
    }

    function enterWorldSpace() {
      ctx.save();
      ctx.translate(
        state.offsetX + state.shakeX * state.scale,
        state.offsetY + state.shakeY * state.scale
      );
      ctx.scale(state.scale, state.scale);
    }

    function exitWorldSpace() {
      ctx.restore();
    }

    function startLoop(onUpdate, onRender) {
      if (state.running) return;
      state.running = true;
      state.lastTime = performance.now();

      function tick(now) {
        if (!state.running) return;
        const rawDt = (now - state.lastTime) / 1000;
        state.lastTime = now;
        const dt = Math.min(Math.max(rawDt, 0), MAX_DT);

        updateShake(dt);
        if (onUpdate) onUpdate(dt);

        beginFrame();
        if (onRender) onRender(ctx, state);

        state.rafId = requestAnimationFrame(tick);
      }

      state.rafId = requestAnimationFrame(tick);
    }

    function stopLoop() {
      state.running = false;
      if (state.rafId !== null) {
        cancelAnimationFrame(state.rafId);
        state.rafId = null;
      }
    }

    resize();
    window.addEventListener('resize', resize);

    return {
      state,
      ctx,
      resize,
      clientToWorld,
      worldToClient,
      triggerShake,
      beginFrame,
      enterWorldSpace,
      exitWorldSpace,
      startLoop,
      stopLoop,
      destroy() {
        stopLoop();
        window.removeEventListener('resize', resize);
      }
    };
  }

  return {
    LOGICAL_WIDTH,
    LOGICAL_HEIGHT,
    createCanvasViewport
  };
});
