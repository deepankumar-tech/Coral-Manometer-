/**
 * Coral Manometer — Calcifying Tide Barrier Renderer
 * Draws crystalline biomineral gates with telegraph warnings, countdown bars, and active calcite walls.
 */
(function (root, factory) {
  const Rails = root.CoralManometer && root.CoralManometer.Rails;
  const exported = factory(Rails);
  if (typeof module === 'object' && module.exports) {
    module.exports = exported;
  }
  root.CoralManometer = root.CoralManometer || {};
  root.CoralManometer.BarrierRenderer = exported;
})(typeof globalThis !== 'undefined' ? globalThis : window, function (Rails) {
  function drawCrystalCluster(ctx, x, y, growScale, alpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, Math.max(0.15, growScale));
    ctx.globalAlpha = alpha;

    const shards = [
      { pts: [[-22, 18], [-16, -24], [-4, -8], [-2, 18]], fill: '#cceff7' },
      { pts: [[-8, 22], [0, -34], [12, -10], [8, 22]], fill: '#e8fbff' },
      { pts: [[6, 18], [16, -22], [24, 2], [18, 18]], fill: '#9ecdd9' },
      { pts: [[-18, -12], [-10, -28], [-2, -14], [-8, 0]], fill: 'rgba(255,255,255,0.65)' }
    ];

    shards.forEach(function (s) {
      ctx.fillStyle = s.fill;
      ctx.beginPath();
      s.pts.forEach(function (pt, idx) {
        if (idx === 0) ctx.moveTo(pt[0], pt[1]);
        else ctx.lineTo(pt[0], pt[1]);
      });
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    });

    // Inner specular refraction sheen
    ctx.fillStyle = 'rgba(130, 232, 255, 0.35)';
    ctx.beginPath();
    ctx.moveTo(-2, -30);
    ctx.lineTo(5, -6);
    ctx.lineTo(0, 14);
    ctx.lineTo(-5, -8);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  function drawBarrier(ctx, barrier, rail, time) {
    if (!rail || !Rails) return;
    const pos = Rails.getSlotPosition(rail, barrier.slotIndex);
    const x = pos.x;
    const y = pos.y;

    ctx.save();

    // Subtle mounting brackets above/below the tidal zone slot
    ctx.strokeStyle =
      barrier.phase === 'active'
        ? 'rgba(217, 242, 247, 0.85)'
        : barrier.phase === 'warning'
        ? 'rgba(255, 209, 102, 0.88)'
        : 'rgba(145, 206, 222, 0.34)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - 28, y - 34);
    ctx.lineTo(x - 28, y - 24);
    ctx.moveTo(x + 28, y - 34);
    ctx.lineTo(x + 28, y - 24);
    ctx.stroke();

    if (barrier.phase === 'clear') {
      // Faint tidal silt dots + miniature progress bar
      const rem = 1 - barrier.phaseProgress;
      ctx.fillStyle = 'rgba(160, 228, 242, 0.2)';
      for (let i = 0; i < 3; i++) {
        const dx = Math.sin(time * 2.2 + i * 2.1) * 14;
        const dy = Math.cos(time * 1.8 + i * 1.7) * 12;
        ctx.beginPath();
        ctx.arc(x + dx, y + dy, 2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(10, 44, 62, 0.72)';
      ctx.fillRect(x - 22, y - 38, 44, 4);
      ctx.fillStyle = 'rgba(110, 224, 240, 0.45)';
      ctx.fillRect(x - 22, y - 38, 44 * rem, 4);
    } else if (barrier.phase === 'warning') {
      // Pulsing amber calcite telegraph warning
      const pulse = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(time * 14));
      ctx.save();
      ctx.strokeStyle = `rgba(255, 209, 102, ${0.4 + pulse * 0.55})`;
      ctx.fillStyle = `rgba(255, 196, 86, ${0.08 + pulse * 0.14})`;
      ctx.lineWidth = 2.6;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.roundRect(x - 29, y - 32, 58, 60, 12);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Growing nascent crystal preview tips
      drawCrystalCluster(ctx, x, y + 6, 0.22 + barrier.phaseProgress * 0.35, 0.35 + pulse * 0.25);

      // Amber telegraph countdown bar + label
      ctx.fillStyle = 'rgba(30, 18, 4, 0.9)';
      ctx.fillRect(x - 26, y - 46, 52, 12);
      ctx.fillStyle = '#ffd166';
      ctx.fillRect(x - 25, y - 45, 50 * barrier.phaseProgress, 10);
      ctx.fillStyle = '#1d1202';
      ctx.font = '800 8px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('TIDE!', x, y - 40);
    } else if (barrier.phase === 'active') {
      // Solid calcified mineral barrier with quick grow-in and dissolve flicker
      const grow = barrier.phaseProgress < 0.14 ? barrier.phaseProgress / 0.14 : 1;
      const dissolve =
        barrier.phaseProgress > 0.85
          ? 0.55 + 0.45 * Math.sin(time * 28)
          : 0.96;

      // Cold glow aura
      const aura = ctx.createRadialGradient(x, y, 8, x, y, 48);
      aura.addColorStop(0, 'rgba(205, 248, 255, 0.45)');
      aura.addColorStop(1, 'rgba(205, 248, 255, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(x, y, 48, 0, Math.PI * 2);
      ctx.fill();

      drawCrystalCluster(ctx, x, y + 2, grow, dissolve);

      // Remaining lock countdown bar
      const rem = 1 - barrier.phaseProgress;
      ctx.fillStyle = 'rgba(4, 24, 38, 0.9)';
      ctx.beginPath();
      ctx.roundRect(x - 26, y - 46, 52, 12, 4);
      ctx.fill();
      ctx.fillStyle = '#8ef0ff';
      ctx.beginPath();
      ctx.roundRect(x - 25, y - 45, 50 * rem, 10, 3);
      ctx.fill();
      ctx.fillStyle = '#031e2c';
      ctx.font = '800 8px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('LOCKED', x, y - 40);
    }

    ctx.restore();
  }

  function render(ctx, barriers, rails, time) {
    if (!barriers || !barriers.length) return;
    barriers.forEach(function (b) {
      const rail = Rails.findRail(rails, b.railId);
      drawBarrier(ctx, b, rail, time);
    });
  }

  return {
    drawBarrier,
    render
  };
});
