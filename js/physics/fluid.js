/**
 * Coral Manometer — U-Tube Fluid Level Simulation
 * Second-order spring-damper solver modeling incompressible fluid column displacement
 * under differential tank pressure: ΔP = P_A - P_B pushes the left column DOWN and right UP.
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
  root.CoralManometer.FluidPhysics = exported;
})(typeof globalThis !== 'undefined' ? globalThis : window, function (Config) {
  const P = (Config && Config.PHYSICS) || {
    fluidStiffness: 18,
    fluidDamping: 5.2,
    fluidPixelsPerKpa: 11.5,
    fluidMaxOffset: 128
  };

  function createFluidSimulation(options) {
    const opts = options || {};
    const stiffness = opts.stiffness || P.fluidStiffness;
    const damping = opts.damping || P.fluidDamping;
    const pixelsPerKpa = opts.pixelsPerKpa || P.fluidPixelsPerKpa;
    const maxOffset = opts.maxOffset || P.fluidMaxOffset;

    const state = {
      offset: 0,
      velocity: 0,
      targetOffset: 0,
      leftOffset: 0,
      rightOffset: 0,
      ripple: 0,
      settled: true
    };

    function snapToDelta(deltaP) {
      const target = Math.max(-maxOffset, Math.min(maxOffset, deltaP * pixelsPerKpa));
      state.offset = target;
      state.targetOffset = target;
      state.velocity = 0;
      state.leftOffset = target;
      state.rightOffset = -target;
      state.ripple = 0;
      state.settled = true;
    }

    function update(dt, deltaP) {
      const safeDt = Math.min(Math.max(dt || 0, 0), 0.05);
      state.targetOffset = Math.max(-maxOffset, Math.min(maxOffset, deltaP * pixelsPerKpa));

      // Fixed micro-steps for unconditional spring stability
      const subSteps = 2;
      const h = safeDt / subSteps;
      for (let i = 0; i < subSteps; i++) {
        const accel = (state.targetOffset - state.offset) * stiffness - state.velocity * damping;
        state.velocity += accel * h;
        state.offset += state.velocity * h;
      }

      if (state.offset > maxOffset) {
        state.offset = maxOffset;
        state.velocity *= -0.25;
      } else if (state.offset < -maxOffset) {
        state.offset = -maxOffset;
        state.velocity *= -0.25;
      }

      state.leftOffset = state.offset;
      state.rightOffset = -state.offset;
      state.ripple = Math.max(-6, Math.min(6, state.velocity * 0.08));
      state.settled =
        Math.abs(state.targetOffset - state.offset) < 1.2 && Math.abs(state.velocity) < 1.5;

      return state;
    }

    function impulse(deltaVel) {
      state.velocity += deltaVel;
      state.settled = false;
    }

    return {
      state,
      snapToDelta,
      update,
      impulse
    };
  }

  return {
    createFluidSimulation
  };
});
