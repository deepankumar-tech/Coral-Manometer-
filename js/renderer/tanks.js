/**
 * Coral Manometer — Pressure Tank Graphics Renderer
 * Draws riveted brass-and-glass pressure tanks (Tank A, Tank B, and optional Auxiliary Chamber C)
 * with animated sloshing liquid, foam crests, internal bubbles, and depth ticks.
 */
(function (root, factory) {
  const Config = root.CoralManometer && root.CoralManometer.Config;
  const exported = factory(Config);
  if (typeof module === 'object' && module.exports) {
    module.exports = exported;
  }
  root.CoralManometer = root.CoralManometer || {};
  root.CoralManometer.TankRenderer = exported;
})(typeof globalThis !== 'undefined' ? globalThis : window, function (Config) {
  const L = Config.LAYOUT;
  const COLORS = Config.COLORS;
  const P = Config.PHYSICS;

  const TANK_BUBBLES = [
    { u: 0.22, v: 0.14, r: 2.8, speed: 0.24, phase: 0.4 },
    { u: 0.48, v: 0.42, r: 3.6, speed: 0.19, phase: 1.8 },
    { u: 0.72, v: 0.68, r: 2.2, speed: 0.28, phase: 3.1 },
    { u: 0.34, v: 0.85, r: 3.0, speed: 0.22, phase: 4.5 },
    { u: 0.64, v: 0.25, r: 2.5, speed: 0.26, phase: 2.2 }
  ];

  function drawBrassCap(ctx, x, y, w, h) {
    const grad = ctx.createLinearGradient(x, y, x + w, y);
    grad.addColorStop(0, COLORS.brassDark);
    grad.addColorStop(0.28, COLORS.brassMid);
    grad.addColorStop(0.5, COLORS.brassLight);
    grad.addColorStop(0.76, COLORS.brassMid);
    grad.addColorStop(1, COLORS.brassDark);

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 7);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 238, 190, 0.38)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Rivets
    ctx.fillStyle = '#3f280c';
    const rivets = 5;
    for (let i = 0; i < rivets; i++) {
      const rx = x + 14 + ((w - 28) * i) / (rivets - 1);
      ctx.beginPath();
      ctx.arc(rx, y + h * 0.5, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 232, 175, 0.55)';
      ctx.beginPath();
      ctx.arc(rx - 0.8, y + h * 0.5 - 0.8, 1.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#3f280c';
    }
  }

  function drawPressureTank(ctx, opts) {
    const x = opts.x;
    const y = opts.y;
    const w = opts.width || L.tankWidth;
    const h = opts.height || L.tankHeight;
    const pressure = typeof opts.pressure === 'number' ? opts.pressure : 12;
    const label = opts.label || 'TANK';
    const time = opts.time || 0;
    const side = opts.side || 'left';
    const fillFrac = Math.max(0.1, Math.min(0.95, (pressure - P.minTankPressure) / (P.maxTankPressure - P.minTankPressure)));
    const isOverload = pressure >= P.overloadThreshold;
    const isLow = pressure <= 4.5;

    ctx.save();

    // Floor support pedestal
    const pedGrad = ctx.createLinearGradient(x, y + h, x + w, y + h);
    pedGrad.addColorStop(0, '#2a1d0f');
    pedGrad.addColorStop(0.5, '#59401f');
    pedGrad.addColorStop(1, '#24180c');
    ctx.fillStyle = pedGrad;
    ctx.beginPath();
    ctx.roundRect(x + 8, y + h + 16, w - 16, 66, 6);
    ctx.fill();
    ctx.strokeStyle = 'rgba(240, 207, 136, 0.28)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Inner glass chamber shadow backdrop
    const backGrad = ctx.createLinearGradient(x, y, x + w, y);
    backGrad.addColorStop(0, 'rgba(3, 22, 34, 0.92)');
    backGrad.addColorStop(0.45, 'rgba(8, 42, 60, 0.8)');
    backGrad.addColorStop(1, 'rgba(3, 18, 28, 0.94)');
    ctx.fillStyle = backGrad;
    ctx.beginPath();
    ctx.roundRect(x + 6, y + 12, w - 12, h - 24, 18);
    ctx.fill();

    // Clipped liquid inside tank
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x + 9, y + 16, w - 18, h - 32, 14);
    ctx.clip();

    const innerTop = y + 16;
    const innerH = h - 32;
    const surfaceY = innerTop + innerH * (1 - fillFrac);
    const waveAmp = 4 + (isOverload ? 3.5 : 0);
    const phaseShift = side === 'left' ? 0 : 1.9;

    const liqGrad = ctx.createLinearGradient(x, surfaceY - 8, x, innerTop + innerH);
    if (isOverload) {
      liqGrad.addColorStop(0, '#ff8e72');
      liqGrad.addColorStop(0.35, '#ff5d7a');
      liqGrad.addColorStop(1, '#6b1831');
    } else if (isLow) {
      liqGrad.addColorStop(0, '#72c5e8');
      liqGrad.addColorStop(1, '#123e5e');
    } else {
      liqGrad.addColorStop(0, side === 'left' ? '#4df5dc' : '#4ce5ff');
      liqGrad.addColorStop(0.35, side === 'left' ? '#1ea8a8' : '#1896bd');
      liqGrad.addColorStop(1, '#083a4f');
    }

    ctx.beginPath();
    ctx.moveTo(x + 6, innerTop + innerH + 6);
    ctx.lineTo(x + 6, surfaceY);
    for (let sx = 0; sx <= w; sx += 8) {
      const wave =
        Math.sin(sx * 0.065 + time * 2.8 + phaseShift) * waveAmp +
        Math.cos(sx * 0.11 - time * 1.9) * (waveAmp * 0.4);
      ctx.lineTo(x + sx, surfaceY + wave);
    }
    ctx.lineTo(x + w, innerTop + innerH + 6);
    ctx.closePath();
    ctx.fillStyle = liqGrad;
    ctx.fill();

    // Luminous foam crest
    ctx.beginPath();
    for (let sx = 0; sx <= w; sx += 8) {
      const wave =
        Math.sin(sx * 0.065 + time * 2.8 + phaseShift) * waveAmp +
        Math.cos(sx * 0.11 - time * 1.9) * (waveAmp * 0.4);
      if (sx === 0) ctx.moveTo(x + sx, surfaceY + wave);
      else ctx.lineTo(x + sx, surfaceY + wave);
    }
    ctx.strokeStyle = isOverload ? 'rgba(255, 224, 212, 0.9)' : 'rgba(205, 255, 250, 0.85)';
    ctx.lineWidth = 3.2;
    ctx.stroke();

    // Internal rising bubbles
    const liqHeight = innerTop + innerH - surfaceY;
    TANK_BUBBLES.forEach(function (b) {
      const progress = (b.v + time * b.speed) % 1;
      const by = innerTop + innerH - progress * Math.max(12, liqHeight - 6);
      const bx = x + 14 + b.u * (w - 28) + Math.sin(time * 2.4 + b.phase) * 5;
      if (by > surfaceY + 4) {
        ctx.strokeStyle = 'rgba(218, 255, 255, 0.45)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(bx, by, b.r, 0, Math.PI * 2);
        ctx.stroke();
      }
    });

    // Horizontal measurement ticks etched on glass
    ctx.strokeStyle = 'rgba(215, 248, 255, 0.25)';
    ctx.lineWidth = 1.2;
    for (let i = 1; i < 8; i++) {
      const ty = innerTop + (innerH * i) / 8;
      const tickLen = i % 2 === 0 ? 18 : 10;
      ctx.beginPath();
      ctx.moveTo(x + 12, ty);
      ctx.lineTo(x + 12 + tickLen, ty);
      ctx.stroke();
    }

    ctx.restore();

    // Glass specular highlight strips
    const shineGrad = ctx.createLinearGradient(x + 18, y, x + 44, y);
    shineGrad.addColorStop(0, 'rgba(225, 252, 255, 0.34)');
    shineGrad.addColorStop(0.5, 'rgba(225, 252, 255, 0.08)');
    shineGrad.addColorStop(1, 'rgba(225, 252, 255, 0)');
    ctx.fillStyle = shineGrad;
    ctx.beginPath();
    ctx.roundRect(x + 16, y + 26, 22, h - 52, 10);
    ctx.fill();

    // Outer glass rim
    ctx.strokeStyle = COLORS.glassEdge;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(x + 6, y + 12, w - 12, h - 24, 18);
    ctx.stroke();

    // Top & bottom brass flanges
    drawBrassCap(ctx, x - 4, y + 2, w + 8, 20);
    drawBrassCap(ctx, x - 4, y + h - 22, w + 8, 22);

    // Side brass flange connecting tank top gas dome toward the U-tube arm
    const pipeLen = 46;
    const elbowX = side === 'left' ? x + w - 2 : x - pipeLen + 2;
    const elbowY = y + 30;
    const pipeGrad = ctx.createLinearGradient(elbowX, elbowY, elbowX, elbowY + 20);
    pipeGrad.addColorStop(0, COLORS.brassLight);
    pipeGrad.addColorStop(0.5, COLORS.brassMid);
    pipeGrad.addColorStop(1, COLORS.brassDark);
    ctx.fillStyle = pipeGrad;
    ctx.fillRect(elbowX, elbowY, pipeLen, 18);
    ctx.strokeStyle = 'rgba(255, 232, 175, 0.35)';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(elbowX, elbowY, pipeLen, 18);

    // Chamber name engraved plaque
    ctx.fillStyle = 'rgba(6, 30, 44, 0.88)';
    ctx.beginPath();
    ctx.roundRect(x + 22, y - 34, w - 44, 24, 8);
    ctx.fill();
    ctx.strokeStyle = 'rgba(240, 207, 136, 0.45)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.fillStyle = COLORS.textMain;
    ctx.font = '700 13px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x + w * 0.5, y - 22);

    // Analog dial pressure gauge above the plaque
    drawDialGauge(ctx, x + w * 0.5, y - 74, 28, pressure, time, isOverload || isLow);

    // Vertical segmented LED bar along outer tank edge
    const ledX = side === 'left' ? x - 18 : x + w + 8;
    drawLedStrip(ctx, ledX, y + 36, 10, h - 72, pressure);

    // Digital kPa readout plate on pedestal
    drawDigitalReadout(ctx, x + w * 0.5, y + h + 46, pressure, isOverload, isLow, opts.balanced);

    // Overload / Low pressure warning halo
    if (isOverload || isLow) {
      const pulse = 0.25 + 0.35 * (0.5 + 0.5 * Math.sin(time * 9));
      ctx.save();
      ctx.strokeStyle = isOverload
        ? `rgba(255, 77, 109, ${pulse})`
        : `rgba(255, 209, 102, ${pulse})`;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.roundRect(x + 2, y + 8, w - 4, h - 16, 20);
      ctx.stroke();
      ctx.restore();
    } else if (opts.balanced) {
      const glow = 0.28 + 0.16 * Math.sin(time * 4.5);
      ctx.save();
      ctx.strokeStyle = `rgba(110, 255, 184, ${glow})`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(x + 3, y + 9, w - 6, h - 18, 19);
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }

  function drawDialGauge(ctx, cx, cy, r, pressure, time, alarm) {
    const startAngle = Math.PI * 0.78;
    const sweep = Math.PI * 1.44;
    const norm = Math.max(0, Math.min(1, (pressure - P.minTankPressure) / (P.maxTankPressure - P.minTankPressure)));

    ctx.save();
    // Brass bezel
    const bezel = ctx.createRadialGradient(cx - 6, cy - 6, 4, cx, cy, r + 5);
    bezel.addColorStop(0, COLORS.brassLight);
    bezel.addColorStop(0.7, COLORS.brassMid);
    bezel.addColorStop(1, COLORS.brassDark);
    ctx.fillStyle = bezel;
    ctx.beginPath();
    ctx.arc(cx, cy, r + 4, 0, Math.PI * 2);
    ctx.fill();

    // Dark dial face
    ctx.fillStyle = '#072233';
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();

    // Safe / warning / critical colored arcs
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, r - 6, startAngle, startAngle + sweep * 0.15);
    ctx.strokeStyle = '#ffd166';
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, r - 6, startAngle + sweep * 0.15, startAngle + sweep * 0.78);
    ctx.strokeStyle = '#2ee6b8';
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, r - 6, startAngle + sweep * 0.78, startAngle + sweep);
    ctx.strokeStyle = '#ff5d7a';
    ctx.stroke();

    // Needle
    const angle = startAngle + norm * sweep + (alarm ? Math.sin(time * 28) * 0.04 : 0);
    ctx.strokeStyle = alarm ? '#ff5d7a' : '#ffe8a3';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(angle) * (r - 8), cy + Math.sin(angle) * (r - 8));
    ctx.stroke();

    // Center hub
    ctx.fillStyle = COLORS.brassLight;
    ctx.beginPath();
    ctx.arc(cx, cy, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawLedStrip(ctx, x, y, w, h, pressure) {
    const segments = 12;
    const gap = 3;
    const segH = (h - gap * (segments - 1)) / segments;
    const frac = Math.max(0, Math.min(1, (pressure - P.minTankPressure) / (P.maxTankPressure - P.minTankPressure)));
    const lit = Math.round(frac * segments);

    ctx.save();
    ctx.fillStyle = 'rgba(3, 18, 28, 0.85)';
    ctx.beginPath();
    ctx.roundRect(x - 2, y - 3, w + 4, h + 6, 4);
    ctx.fill();

    for (let i = 0; i < segments; i++) {
      const sy = y + h - (i + 1) * segH - i * gap;
      const on = i < lit;
      let color = '#133242';
      if (on) {
        if (i >= segments - 2) color = '#ff5d7a';
        else if (i >= segments - 4) color = '#ffd166';
        else color = '#38f0c8';
      }
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.roundRect(x, sy, w, segH, 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawDigitalReadout(ctx, cx, cy, pressure, isOverload, isLow, balanced) {
    ctx.save();
    ctx.fillStyle = 'rgba(4, 22, 34, 0.94)';
    ctx.beginPath();
    ctx.roundRect(cx - 46, cy - 19, 92, 38, 9);
    ctx.fill();
    ctx.strokeStyle = isOverload
      ? '#ff5d7a'
      : isLow
      ? '#ffd166'
      : balanced
      ? '#6effb8'
      : 'rgba(112, 224, 240, 0.42)';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = isOverload ? '#ff8e9e' : balanced ? '#7dffbf' : '#eefcff';
    ctx.font = '700 16px "Cascadia Code", Consolas, monospace';
    ctx.fillText(`${pressure.toFixed(1)}`, cx, cy - 4);
    ctx.fillStyle = COLORS.textMuted;
    ctx.font = '600 9.5px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('kPa', cx, cy + 11);
    ctx.restore();
  }

  function drawAuxChamber(ctx, cx, cy, r, pressure, safeMin, safeMax, time) {
    const frac = Math.max(0.08, Math.min(0.95, (pressure - 2) / 20));
    const inSafe = pressure >= safeMin && pressure <= safeMax;

    ctx.save();
    // Outer brass collar
    const collarGrad = ctx.createRadialGradient(cx - 8, cy - 8, 8, cx, cy, r + 9);
    collarGrad.addColorStop(0, COLORS.brassLight);
    collarGrad.addColorStop(0.7, COLORS.brassMid);
    collarGrad.addColorStop(1, COLORS.brassDark);
    ctx.fillStyle = collarGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, r + 8, 0, Math.PI * 2);
    ctx.fill();

    // Inner glass chamber
    ctx.fillStyle = 'rgba(4, 24, 38, 0.92)';
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r - 2, 0, Math.PI * 2);
    ctx.clip();

    const sy = cy + r - frac * (r * 2);
    ctx.fillStyle = inSafe ? '#32d9c8' : '#ff6b7c';
    ctx.beginPath();
    ctx.moveTo(cx - r, cy + r);
    for (let sx = -r; sx <= r; sx += 6) {
      ctx.lineTo(cx + sx, sy + Math.sin(sx * 0.14 + time * 3.1) * 2.5);
    }
    ctx.lineTo(cx + r, cy + r);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Glass specular highlight
    ctx.fillStyle = 'rgba(220, 252, 255, 0.25)';
    ctx.beginPath();
    ctx.ellipse(cx - r * 0.32, cy - r * 0.32, r * 0.28, r * 0.16, -0.65, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#f2fcff';
    ctx.font = '700 10px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('AUX C', cx, cy - 10);
    ctx.font = '700 13px "Cascadia Code", Consolas, monospace';
    ctx.fillText(pressure.toFixed(1), cx, cy + 8);

    // Safe band badge below chamber
    ctx.fillStyle = 'rgba(4, 24, 38, 0.9)';
    ctx.beginPath();
    ctx.roundRect(cx - 46, cy + r + 10, 92, 18, 6);
    ctx.fill();
    ctx.strokeStyle = inSafe ? 'rgba(110, 255, 184, 0.5)' : 'rgba(255, 93, 122, 0.85)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = inSafe ? '#7dffbf' : '#ff8c9e';
    ctx.font = '700 9.5px "Cascadia Code", Consolas, monospace';
    ctx.fillText(`SAFE ${safeMin}-${safeMax}`, cx, cy + r + 19);
    ctx.restore();
  }

  function render(ctx, state) {
    const s = state || {};
    drawPressureTank(ctx, {
      x: L.tankAX,
      y: L.tankY,
      pressure: s.pressureA !== undefined ? s.pressureA : 14,
      label: 'TANK A',
      side: 'left',
      time: s.time || 0,
      balanced: Boolean(s.balanced)
    });
    drawPressureTank(ctx, {
      x: L.tankBX,
      y: L.tankY,
      pressure: s.pressureB !== undefined ? s.pressureB : 10,
      label: 'TANK B',
      side: 'right',
      time: s.time || 0,
      balanced: Boolean(s.balanced)
    });
    if (s.showAux) {
      drawAuxChamber(
        ctx,
        L.auxCenterX,
        L.auxCenterY,
        L.auxRadius,
        s.pressureC !== undefined ? s.pressureC : 10,
        s.auxSafeMin !== undefined ? s.auxSafeMin : 6,
        s.auxSafeMax !== undefined ? s.auxSafeMax : 16,
        s.time || 0
      );
    }
  }

  return {
    drawBrassCap,
    drawPressureTank,
    drawAuxChamber,
    render
  };
});
