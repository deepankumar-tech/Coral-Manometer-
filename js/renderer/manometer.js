/**
 * Coral Manometer — U-Tube Manometer Visual Renderer
 * Wide brass-mounted glass U-tube spanning between Tank A and Tank B with dual fluid columns,
 * concave meniscus, millimeter graduation ticks, zero-delta equilibrium band, and Δh visual callout.
 */
(function (root, factory) {
  const Config = root.CoralManometer && root.CoralManometer.Config;
  const exported = factory(Config);
  if (typeof module === 'object' && module.exports) {
    module.exports = exported;
  }
  root.CoralManometer = root.CoralManometer || {};
  root.CoralManometer.ManometerRenderer = exported;
})(typeof globalThis !== 'undefined' ? globalThis : window, function (Config) {
  const L = Config.LAYOUT;
  const COLORS = Config.COLORS;

  function traceUTubePath(ctx, leftX, rightX, topY, bottomY, cornerR) {
    ctx.beginPath();
    ctx.moveTo(leftX, topY);
    ctx.lineTo(leftX, bottomY - cornerR);
    ctx.quadraticCurveTo(leftX, bottomY, leftX + cornerR, bottomY);
    ctx.lineTo(rightX - cornerR, bottomY);
    ctx.quadraticCurveTo(rightX, bottomY, rightX, bottomY - cornerR);
    ctx.lineTo(rightX, topY);
  }

  function drawColumnTicks(ctx, colX, neutralY, side) {
    ctx.save();
    const dir = side === 'left' ? 1 : -1;
    const tickStart = colX + dir * (L.manometerTubeWidth * 0.5 + 4);

    for (let step = -5; step <= 5; step++) {
      const y = neutralY - step * 24;
      const isMajor = step === 0 || Math.abs(step) === 5;
      const len = step === 0 ? 18 : isMajor ? 13 : 8;
      ctx.strokeStyle = step === 0 ? 'rgba(110, 255, 184, 0.92)' : 'rgba(195, 240, 248, 0.45)';
      ctx.lineWidth = step === 0 ? 2.4 : 1.2;
      ctx.beginPath();
      ctx.moveTo(tickStart, y);
      ctx.lineTo(tickStart + dir * len, y);
      ctx.stroke();

      if (step === 0) {
        ctx.fillStyle = '#7dffbf';
        ctx.font = '700 10px "Cascadia Code", Consolas, monospace';
        ctx.textAlign = side === 'left' ? 'left' : 'right';
        ctx.textBaseline = 'middle';
        ctx.fillText('0', tickStart + dir * (len + 6), y);
      }
    }
    ctx.restore();
  }

  function drawBrassClamp(ctx, x, y, w, h) {
    const grad = ctx.createLinearGradient(x, y, x + w, y);
    grad.addColorStop(0, COLORS.brassDark);
    grad.addColorStop(0.32, COLORS.brassMid);
    grad.addColorStop(0.55, COLORS.brassLight);
    grad.addColorStop(1, COLORS.brassDark);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 4);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 236, 185, 0.35)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  function drawMeniscus(ctx, cx, y, innerW, color, time, ripple) {
    ctx.save();
    const wave = Math.sin(time * 5.2) * (1.2 + Math.abs(ripple || 0) * 0.4);
    const half = innerW * 0.5;
    ctx.beginPath();
    ctx.moveTo(cx - half, y - 4 + wave * 0.4);
    ctx.quadraticCurveTo(cx, y + 6 + wave, cx + half, y - 4 - wave * 0.4);
    ctx.lineTo(cx + half, y + 10);
    ctx.lineTo(cx - half, y + 10);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();

    // Specular meniscus lip
    ctx.beginPath();
    ctx.moveTo(cx - half + 1, y - 3 + wave * 0.4);
    ctx.quadraticCurveTo(cx, y + 6 + wave, cx + half - 1, y - 3 - wave * 0.4);
    ctx.strokeStyle = 'rgba(235, 255, 255, 0.88)';
    ctx.lineWidth = 2.4;
    ctx.stroke();
    ctx.restore();
  }

  function render(ctx, opts) {
    const s = opts || {};
    const leftX = L.manometerCenterX - L.manometerHalfSpan;
    const rightX = L.manometerCenterX + L.manometerHalfSpan;
    const topY = L.manometerTopY;
    const bottomY = L.manometerBottomY;
    const neutralY = L.manometerNeutralY;
    const tubeW = L.manometerTubeWidth;
    const innerW = tubeW - 8;
    const cornerR = 44;
    const time = s.time || 0;
    const leftOffset = typeof s.leftOffset === 'number' ? s.leftOffset : 44;
    const rightOffset = typeof s.rightOffset === 'number' ? s.rightOffset : -44;
    const ripple = s.ripple || 0;
    const balanced = Boolean(s.balanced);
    const deltaP = typeof s.deltaP === 'number' ? s.deltaP : 0;

    // Physical U-tube: leftOffset > 0 pushes left column DOWN (higher Tank A pressure)
    const leftFluidY = Math.max(topY + 46, Math.min(bottomY - 52, neutralY + leftOffset));
    const rightFluidY = Math.max(topY + 46, Math.min(bottomY - 52, neutralY + rightOffset));

    ctx.save();

    // Rear glass glow aura when balanced
    if (balanced) {
      ctx.save();
      traceUTubePath(ctx, leftX, rightX, topY, bottomY, cornerR);
      ctx.strokeStyle = `rgba(110, 255, 184, ${0.22 + 0.1 * Math.sin(time * 5)})`;
      ctx.lineWidth = tubeW + 18;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke();
      ctx.restore();
    }

    // Outer glass casing dark interior
    traceUTubePath(ctx, leftX, rightX, topY, bottomY, cornerR);
    ctx.strokeStyle = 'rgba(4, 24, 38, 0.92)';
    ctx.lineWidth = tubeW + 4;
    ctx.lineCap = 'butt';
    ctx.lineJoin = 'round';
    ctx.stroke();

    // Soft glass edge outline
    traceUTubePath(ctx, leftX, rightX, topY, bottomY, cornerR);
    ctx.strokeStyle = COLORS.glassEdge;
    ctx.lineWidth = tubeW + 6;
    ctx.stroke();

    // Re-fill dark hollow interior
    traceUTubePath(ctx, leftX, rightX, topY, bottomY, cornerR);
    ctx.strokeStyle = 'rgba(5, 29, 44, 0.94)';
    ctx.lineWidth = innerW + 2;
    ctx.stroke();

    // Continuous manometer fluid path
    const fluidColor = balanced
      ? COLORS.fluidBalanced
      : Math.abs(deltaP) > 10
      ? COLORS.fluidCrit
      : Math.abs(deltaP) > 5.5
      ? COLORS.fluidWarn
      : COLORS.fluidLeft;

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(leftX, leftFluidY);
    ctx.lineTo(leftX, bottomY - cornerR);
    ctx.quadraticCurveTo(leftX, bottomY, leftX + cornerR, bottomY);
    ctx.lineTo(rightX - cornerR, bottomY);
    ctx.quadraticCurveTo(rightX, bottomY, rightX, bottomY - cornerR);
    ctx.lineTo(rightX, rightFluidY);
    ctx.strokeStyle = fluidColor;
    ctx.lineWidth = innerW - 1;
    ctx.lineCap = 'butt';
    ctx.lineJoin = 'round';
    ctx.stroke();

    // Glowing inner fluid core highlight
    ctx.strokeStyle = 'rgba(220, 255, 250, 0.34)';
    ctx.lineWidth = innerW * 0.36;
    ctx.stroke();
    ctx.restore();

    // Meniscus curves at both liquid tops
    drawMeniscus(ctx, leftX, leftFluidY, innerW - 1, fluidColor, time, ripple);
    drawMeniscus(ctx, rightX, rightFluidY, innerW - 1, fluidColor, time + 1.4, -ripple);

    // Subtle glass specular reflection down left/right columns and bottom tube
    ctx.save();
    ctx.strokeStyle = COLORS.glassHighlight;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(leftX - tubeW * 0.28, topY + 20);
    ctx.lineTo(leftX - tubeW * 0.28, bottomY - cornerR - 8);
    ctx.moveTo(rightX - tubeW * 0.28, topY + 20);
    ctx.lineTo(rightX - tubeW * 0.28, bottomY - cornerR - 8);
    ctx.moveTo(leftX + cornerR + 12, bottomY - tubeW * 0.28);
    ctx.lineTo(rightX - cornerR - 12, bottomY - tubeW * 0.28);
    ctx.stroke();
    ctx.restore();

    // Dashed equilibrium reference horizon line between columns
    ctx.save();
    ctx.setLineDash([7, 7]);
    ctx.strokeStyle = balanced ? 'rgba(110, 255, 184, 0.45)' : 'rgba(165, 232, 240, 0.16)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(leftX + 36, neutralY);
    ctx.lineTo(rightX - 36, neutralY);
    ctx.stroke();
    ctx.restore();

    // Millimeter graduation ticks beside both vertical arms
    drawColumnTicks(ctx, leftX, neutralY, 'left');
    drawColumnTicks(ctx, rightX, neutralY, 'right');

    // Brass collar clamps anchoring the U-tube
    drawBrassClamp(ctx, leftX - tubeW * 0.65, topY - 4, tubeW * 1.3, 16);
    drawBrassClamp(ctx, rightX - tubeW * 0.65, topY - 4, tubeW * 1.3, 16);
    drawBrassClamp(ctx, leftX - tubeW * 0.62, neutralY - 6, tubeW * 1.24, 12);
    drawBrassClamp(ctx, rightX - tubeW * 0.62, neutralY - 6, tubeW * 1.24, 12);
    drawBrassClamp(ctx, 430, bottomY - tubeW * 0.65, 16, tubeW * 1.3);
    drawBrassClamp(ctx, 754, bottomY - tubeW * 0.65, 16, tubeW * 1.3);

    // Central differential height / balance badge on bottom bridge
    const badgeX = L.manometerCenterX;
    const badgeY = bottomY;
    ctx.fillStyle = 'rgba(4, 24, 38, 0.94)';
    ctx.beginPath();
    ctx.roundRect(badgeX - 88, badgeY - 22, 176, 44, 14);
    ctx.fill();
    ctx.strokeStyle = balanced ? '#6effb8' : 'rgba(240, 207, 136, 0.52)';
    ctx.lineWidth = balanced ? 2.4 : 1.6;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = COLORS.textMuted;
    ctx.font = '700 10px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('MANOMETER ΔP (A − B)', badgeX, badgeY - 9);

    const sign = deltaP > 0.05 ? '+' : '';
    ctx.fillStyle = balanced ? '#6effb8' : fluidColor;
    ctx.font = '700 15px "Cascadia Code", Consolas, monospace';
    ctx.fillText(`${sign}${deltaP.toFixed(1)} kPa`, badgeX, badgeY + 9);

    // Equilibrium stabilization progress bar inside bottom badge
    const stabProgress = Math.max(0, Math.min(1, s.stabilityProgress || 0));
    if (stabProgress > 0 || balanced) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.beginPath();
      ctx.roundRect(badgeX - 74, badgeY + 26, 148, 7, 4);
      ctx.fill();

      const fillGrad = ctx.createLinearGradient(badgeX - 74, 0, badgeX + 74, 0);
      fillGrad.addColorStop(0, '#35e6ff');
      fillGrad.addColorStop(0.6, '#6effb8');
      fillGrad.addColorStop(1, '#ffd166');
      ctx.fillStyle = fillGrad;
      ctx.beginPath();
      ctx.roundRect(badgeX - 74, badgeY + 26, 148 * Math.max(0.04, stabProgress), 7, 4);
      ctx.fill();
    }

    // Subtle directional equalization cue above bottom badge
    const cueY = badgeY - 36;
    ctx.font = '700 11.5px "Segoe UI", system-ui, sans-serif';
    if (s.hasAux && s.auxInSafeBand === false) {
      ctx.fillStyle = '#ff6b81';
      ctx.fillText('AUX C OUT OF SAFE BAND (6–16 kPa)!', badgeX, cueY);
    } else if (balanced) {
      ctx.fillStyle = '#7dffbf';
      ctx.fillText(
        `HOLD EQUILIBRIUM · ${Math.round(stabProgress * 100)}%`,
        badgeX,
        cueY
      );
    } else if (deltaP > 0.25) {
      ctx.fillStyle = '#ffd166';
      ctx.fillText('A > B  ·  Lower A or raise B  →', badgeX, cueY);
    } else if (deltaP < -0.25) {
      ctx.fillStyle = '#5ef2ff';
      ctx.fillText('←  Raise A or lower B  ·  B > A', badgeX, cueY);
    }

    // Differential indicator arrow between fluid meniscus levels on inner side
    const leftDiffY = leftFluidY - neutralY;
    if (Math.abs(leftDiffY) > 10) {
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 209, 102, 0.55)';
      ctx.lineWidth = 2;
      const bracketX = leftX + tubeW * 0.5 + 26;
      ctx.beginPath();
      ctx.moveTo(bracketX, neutralY);
      ctx.lineTo(bracketX, leftFluidY);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 209, 102, 0.72)';
      ctx.beginPath();
      const arrowDir = leftDiffY > 0 ? 1 : -1;
      ctx.moveTo(bracketX, leftFluidY);
      ctx.lineTo(bracketX - 4, leftFluidY - arrowDir * 7);
      ctx.lineTo(bracketX + 4, leftFluidY - arrowDir * 7);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Optional overload bar indicator directly under the stabilization zone
    const overload = Math.max(0, Math.min(1, s.overloadRatio || 0));
    if (overload > 0.01) {
      ctx.fillStyle = 'rgba(4, 18, 28, 0.88)';
      ctx.beginPath();
      ctx.roundRect(badgeX - 88, badgeY + 38, 176, 12, 6);
      ctx.fill();
      ctx.fillStyle = overload > 0.65 ? '#ff4d6d' : '#ff9e44';
      ctx.beginPath();
      ctx.roundRect(badgeX - 86, badgeY + 40, 172 * overload, 8, 4);
      ctx.fill();
      ctx.fillStyle = '#ffecee';
      ctx.font = '700 8.5px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(`OVERPRESSURE ${Math.round(overload * 100)}%`, badgeX, badgeY + 44.5);
    }

    ctx.restore();
  }

  return {
    traceUTubePath,
    render
  };
});
