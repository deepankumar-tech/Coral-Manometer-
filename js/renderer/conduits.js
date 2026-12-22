/**
 * Coral Manometer — Pressure Propagation Conduit Renderer
 * Draws animated glass manifold conduits connecting rail zones, Auxiliary Chamber C, and Tanks A/B.
 */
(function (root, factory) {
  const Config = root.CoralManometer && root.CoralManometer.Config;
  const Rails = root.CoralManometer && root.CoralManometer.Rails;
  const exported = factory(Config, Rails);
  if (typeof module === 'object' && module.exports) {
    module.exports = exported;
  }
  root.CoralManometer = root.CoralManometer || {};
  root.CoralManometer.ConduitRenderer = exported;
})(typeof globalThis !== 'undefined' ? globalThis : window, function (Config, Rails) {
  const L = Config.LAYOUT;

  function drawAnimatedPipe(ctx, x1, y1, cx, cy, x2, y2, color, flowMag, time, phase, reverse) {
    ctx.save();
    // Glass outer tube
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo(cx, cy, x2, y2);
    ctx.strokeStyle = 'rgba(4, 24, 38, 0.72)';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.stroke();

    ctx.strokeStyle = 'rgba(115, 224, 242, 0.34)';
    ctx.lineWidth = 11;
    ctx.stroke();

    ctx.strokeStyle = 'rgba(6, 30, 44, 0.9)';
    ctx.lineWidth = 6.5;
    ctx.stroke();

    // Inner tint proportional to flow
    const active = Math.abs(flowMag) > 0.05;
    if (active) {
      ctx.strokeStyle = color;
      ctx.globalAlpha = 0.28 + Math.min(0.42, Math.abs(flowMag) * 0.12);
      ctx.lineWidth = 4.5;
      ctx.stroke();
    }

    // Animated traveling energy pulse beads along quadratic curve
    const count = active ? 4 : 2;
    const speed = active ? (0.45 + Math.min(1.1, Math.abs(flowMag) * 0.22)) : 0.18;
    const dir = (flowMag < 0 ? -1 : 1) * (reverse ? -1 : 1);

    ctx.globalAlpha = active ? 0.92 : 0.24;
    ctx.fillStyle = active ? color : '#7ad8e8';
    for (let i = 0; i < count; i++) {
      let t = (i / count + time * speed * dir + phase) % 1;
      if (t < 0) t += 1;
      const omt = 1 - t;
      const px = omt * omt * x1 + 2 * omt * t * cx + t * t * x2;
      const py = omt * omt * y1 + 2 * omt * t * cy + t * t * y2;
      ctx.beginPath();
      ctx.arc(px, py, active ? 3.5 : 2.1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function render(ctx, level, pressureState, time) {
    if (!level || !pressureState) return;
    const rails = level.rails || [];

    // Subtle side supply conduits from rail ends into U-tube / tanks
    rails.forEach(function (rail, idx) {
      drawAnimatedPipe(
        ctx,
        rail.xStart - 2,
        rail.y,
        (rail.xStart + L.tankAX + L.tankWidth) * 0.5,
        rail.y + 8,
        L.tankAX + L.tankWidth + 2,
        Math.min(500, rail.y + 12),
        'rgba(77, 245, 220, 0.9)',
        pressureState.directA,
        time,
        idx * 0.31,
        true
      );
      drawAnimatedPipe(
        ctx,
        rail.xEnd + 2,
        rail.y,
        (rail.xEnd + L.tankBX) * 0.5,
        rail.y + 8,
        L.tankBX - 2,
        Math.min(500, rail.y + 12),
        'rgba(76, 229, 255, 0.9)',
        pressureState.directB,
        time,
        idx * 0.43,
        false
      );
    });

    if (!level.hasAux) return;

    // Level 2 propagation conduits: Aux Chamber C -> Tank A & Tank B
    const auxX = L.auxCenterX;
    const auxY = L.auxCenterY;
    const propAColor = pressureState.propA >= 0 ? '#ff9c59' : '#35e6ff';
    const propBColor = pressureState.propB >= 0 ? '#ff9c59' : '#35e6ff';

    // West conduit (C -> Tank A)
    drawAnimatedPipe(
      ctx,
      auxX - L.auxRadius,
      auxY + 4,
      260,
      96,
      L.tankAX + L.tankWidth * 0.5 + 32,
      L.tankY + 8,
      propAColor,
      pressureState.propA,
      time,
      0.1,
      false
    );

    // East conduit (C -> Tank B)
    drawAnimatedPipe(
      ctx,
      auxX + L.auxRadius,
      auxY + 4,
      940,
      96,
      L.tankBX + L.tankWidth * 0.5 - 32,
      L.tankY + 8,
      propBColor,
      pressureState.propB,
      time,
      0.55,
      false
    );

    // Vertical collector pipes from center 1×C slots upward to Aux Chamber C
    rails.forEach(function (rail, rIdx) {
      rail.slots.forEach(function (slot) {
        if (slot.target !== 'C') return;
        const pos = Rails.getSlotPosition(rail, slot.index);
        drawAnimatedPipe(
          ctx,
          pos.x,
          pos.y - 16,
          (pos.x + auxX) * 0.5,
          (pos.y + auxY) * 0.5,
          auxX + (slot.index === 2 ? -14 : 14),
          auxY + L.auxRadius - 4,
          '#ffd166',
          pressureState.directC,
          time,
          rIdx * 0.25 + slot.index * 0.13,
          false
        );
      });
    });

    // Propagation flow tags on West & East conduits
    ctx.save();
    ctx.font = '700 10.5px "Cascadia Code", Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const drawTag = function (x, y, text, color) {
      ctx.fillStyle = 'rgba(4, 24, 38, 0.9)';
      ctx.beginPath();
      ctx.roundRect(x - 56, y - 11, 112, 22, 7);
      ctx.fill();
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = '#eefcff';
      ctx.fillText(text, x, y + 0.5);
    };

    const pASign = pressureState.propA > 0 ? '+' : '';
    const pBSign = pressureState.propB > 0 ? '+' : '';
    drawTag(365, 114, `A ← ${pASign}${pressureState.propA.toFixed(1)} kPa`, propAColor);
    drawTag(835, 114, `B ← ${pBSign}${pressureState.propB.toFixed(1)} kPa`, propBColor);
    ctx.restore();
  }

  return {
    drawAnimatedPipe,
    render
  };
});
