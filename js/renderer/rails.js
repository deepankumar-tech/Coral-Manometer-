/**
 * Coral Manometer — Rail Track & Socket Renderer
 * Renders slotted brass calibration rails, zone tinting, leverage badges, and slot preview states.
 */
(function (root, factory) {
  const Config = root.CoralManometer && root.CoralManometer.Config;
  const Rails = root.CoralManometer && root.CoralManometer.Rails;
  const exported = factory(Config, Rails);
  if (typeof module === 'object' && module.exports) {
    module.exports = exported;
  }
  root.CoralManometer = root.CoralManometer || {};
  root.CoralManometer.RailRenderer = exported;
})(typeof globalThis !== 'undefined' ? globalThis : window, function (Config, Rails) {
  const COLORS = Config.COLORS;

  function targetAccent(target) {
    if (target === 'A') return 'rgba(77, 245, 220, 0.85)';
    if (target === 'B') return 'rgba(76, 229, 255, 0.85)';
    if (target === 'C') return 'rgba(255, 209, 102, 0.9)';
    return 'rgba(155, 196, 211, 0.52)';
  }

  function drawRail(ctx, rail, opts) {
    const o = opts || {};
    const time = o.time || 0;
    const slotStates = (o.slotPreviews && o.slotPreviews[rail.id]) || null;

    ctx.save();

    // Subtle brass rail backing strut spanning Tank A side to Tank B side
    const trackH = 18;
    const trackY = rail.y - trackH * 0.5;
    const beamGrad = ctx.createLinearGradient(rail.xStart, trackY, rail.xStart, trackY + trackH);
    beamGrad.addColorStop(0, '#5a3d18');
    beamGrad.addColorStop(0.32, COLORS.brassMid);
    beamGrad.addColorStop(0.65, '#8c6228');
    beamGrad.addColorStop(1, '#362209');

    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.roundRect(rail.xStart, trackY, rail.xEnd - rail.xStart, trackH, 9);
    ctx.fill();

    ctx.strokeStyle = 'rgba(240, 207, 136, 0.35)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Recessed center sliding groove
    ctx.fillStyle = 'rgba(4, 22, 34, 0.85)';
    ctx.beginPath();
    ctx.roundRect(rail.xStart + 18, rail.y - 4, rail.xEnd - rail.xStart - 36, 8, 4);
    ctx.fill();

    // End mounting caps
    [rail.xStart - 4, rail.xEnd - 12].forEach(function (ex) {
      ctx.fillStyle = COLORS.brassDark;
      ctx.beginPath();
      ctx.roundRect(ex, rail.y - 16, 16, 32, 4);
      ctx.fill();
      ctx.strokeStyle = 'rgba(240, 207, 136, 0.5)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    });

    // Rail label floating cleanly at top-left
    ctx.fillStyle = 'rgba(182, 226, 236, 0.72)';
    ctx.font = '700 10.5px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'bottom';
    ctx.fillText(rail.label.toUpperCase(), rail.xStart + 8, rail.y - 29);

    // Draw individual discrete slot sockets
    rail.slots.forEach(function (slot) {
      const pos = Rails.getSlotPosition(rail, slot.index);
      const preview = slotStates ? slotStates[slot.index] : null;
      const isHovered =
        o.hoveredSlot && o.hoveredSlot.railId === rail.id && o.hoveredSlot.slotIndex === slot.index;

      // Zone halo behind socket when previewing a move
      if (preview && preview !== 'current') {
        const pulse = 0.55 + 0.35 * Math.sin(time * 8);
        ctx.save();
        if (preview === 'valid') {
          ctx.fillStyle = `rgba(110, 255, 184, ${0.18 * pulse})`;
          ctx.strokeStyle = '#6effb8';
        } else if (preview === 'repulsion') {
          ctx.fillStyle = `rgba(255, 158, 68, ${0.2 * pulse})`;
          ctx.strokeStyle = '#ff9e44';
        } else if (preview === 'barrier') {
          ctx.fillStyle = `rgba(217, 242, 247, ${0.2 * pulse})`;
          ctx.strokeStyle = '#ff5d7a';
        } else {
          ctx.fillStyle = `rgba(255, 93, 122, ${0.16 * pulse})`;
          ctx.strokeStyle = 'rgba(255, 93, 122, 0.85)';
        }
        ctx.lineWidth = isHovered ? 3 : 2;
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, isHovered ? 29 : 25, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Socket base ring
      ctx.fillStyle = '#072233';
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = targetAccent(slot.target);
      ctx.lineWidth = 2.1;
      ctx.stroke();

      // Inner dimple
      ctx.fillStyle = 'rgba(130, 224, 240, 0.16)';
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, 7, 0, Math.PI * 2);
      ctx.fill();

      // Slot leverage badge beneath socket
      ctx.fillStyle = 'rgba(4, 22, 34, 0.86)';
      ctx.beginPath();
      ctx.roundRect(pos.x - 24, pos.y + 24, 48, 17, 5);
      ctx.fill();
      ctx.strokeStyle = targetAccent(slot.target);
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.fillStyle = slot.target === 'none' ? '#9bc4d3' : '#effcff';
      ctx.font = '700 10px "Cascadia Code", Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(slot.label, pos.x, pos.y + 32.5);
    });

    ctx.restore();
  }

  function render(ctx, rails, opts) {
    (rails || []).forEach(function (rail) {
      drawRail(ctx, rail, opts);
    });
  }

  return {
    drawRail,
    render
  };
});
