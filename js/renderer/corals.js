/**
 * Coral Manometer — Bioluminescent Coral Graphics Renderer
 * Draws staghorn, sea fan, brain coral, and anemone clusters whose glow responds to tank balance.
 */
(function (root, factory) {
  const exported = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = exported;
  }
  root.CoralManometer = root.CoralManometer || {};
  root.CoralManometer.CoralRenderer = exported;
})(typeof globalThis !== 'undefined' ? globalThis : window, function () {
  const CLUSTERS = [
    { type: 'staghorn', x: 56, y: 654, scale: 1.05, hue: 186, phase: 0.4, sway: 0.04 },
    { type: 'brain', x: 118, y: 662, scale: 0.92, hue: 325, phase: 1.8 },
    { type: 'anemone', x: 222, y: 664, scale: 0.95, hue: 170, phase: 2.3 },
    { type: 'seafan', x: 298, y: 656, scale: 0.85, hue: 290, phase: 0.9 },
    { type: 'staghorn', x: 422, y: 664, scale: 0.72, hue: 196, phase: 3.1, sway: 0.03 },
    { type: 'brain', x: 760, y: 666, scale: 0.78, hue: 28, phase: 1.2 },
    { type: 'seafan', x: 892, y: 656, scale: 0.88, hue: 178, phase: 2.7 },
    { type: 'anemone', x: 966, y: 664, scale: 0.92, hue: 318, phase: 0.7 },
    { type: 'brain', x: 1084, y: 662, scale: 0.88, hue: 190, phase: 4.0 },
    { type: 'staghorn', x: 1146, y: 654, scale: 1.08, hue: 34, phase: 1.6, sway: 0.04 }
  ];

  function drawStaghorn(ctx, x, y, scale, hue, time, phase, harmony) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.rotate(Math.sin(time * 0.9 + phase) * 0.035);

    const pulse = 0.65 + 0.35 * Math.sin(time * 2.1 + phase) + harmony * 0.45;
    const baseHue = hue + harmony * 16;

    function branch(bx, by, len, angle, depth, width) {
      if (depth <= 0) return;
      const ex = bx + Math.cos(angle) * len;
      const ey = by + Math.sin(angle) * len;

      ctx.strokeStyle = `hsl(${baseHue}, 72%, ${26 + depth * 6}%)`;
      ctx.lineWidth = width;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(ex, ey);
      ctx.stroke();

      if (depth === 1) {
        const glowR = 9 + harmony * 6;
        const grad = ctx.createRadialGradient(ex, ey, 1, ex, ey, glowR);
        grad.addColorStop(0, `hsla(${baseHue}, 95%, 82%, ${Math.min(1, 0.7 * pulse)})`);
        grad.addColorStop(1, `hsla(${baseHue}, 90%, 60%, 0)`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(ex, ey, glowR, 0, Math.PI * 2);
        ctx.fill();
      }

      branch(ex, ey, len * 0.72, angle - 0.46, depth - 1, width * 0.7);
      branch(ex, ey, len * 0.72, angle + 0.42, depth - 1, width * 0.7);
    }

    branch(0, 0, 32, -Math.PI / 2, 4, 9);
    branch(-12, -2, 22, -Math.PI / 2 - 0.55, 3, 6);
    branch(12, -2, 24, -Math.PI / 2 + 0.5, 3, 6);
    ctx.restore();
  }

  function drawSeaFan(ctx, x, y, scale, hue, time, phase, harmony) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.rotate(Math.sin(time * 1.1 + phase) * 0.05);

    const pulse = 0.6 + 0.4 * Math.sin(time * 2.4 + phase) + harmony * 0.4;
    ctx.strokeStyle = `hsla(${hue}, 82%, 62%, ${Math.min(0.95, 0.52 * pulse)})`;
    ctx.lineWidth = 2;

    const ribs = 9;
    for (let i = 0; i < ribs; i++) {
      const t = i / (ribs - 1);
      const angle = -Math.PI * 0.85 + t * Math.PI * 0.7;
      const len = 46 + Math.sin(t * Math.PI) * 32;
      const ex = Math.cos(angle) * len;
      const ey = Math.sin(angle) * len;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(ex * 0.45, ey * 0.65, ex, ey);
      ctx.stroke();

      ctx.fillStyle = `hsla(${hue}, 100%, 82%, ${Math.min(1, 0.55 * pulse)})`;
      ctx.beginPath();
      ctx.arc(ex, ey, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }

    for (let ring = 1; ring <= 3; ring++) {
      const r = ring * 18;
      ctx.strokeStyle = `hsla(${hue}, 80%, 72%, ${Math.min(0.6, 0.25 * pulse)})`;
      ctx.beginPath();
      ctx.arc(0, 0, r, -Math.PI * 0.84, -Math.PI * 0.16);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawBrainCoral(ctx, x, y, scale, hue, time, phase, harmony) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    const pulse = 0.62 + 0.38 * Math.sin(time * 1.7 + phase) + harmony * 0.42;

    // Ambient bioluminescent dome aura
    const aura = ctx.createRadialGradient(0, -14, 6, 0, -14, 52);
    aura.addColorStop(0, `hsla(${hue}, 92%, 68%, ${Math.min(0.45, 0.18 * pulse)})`);
    aura.addColorStop(1, `hsla(${hue}, 90%, 55%, 0)`);
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, -14, 52, 0, Math.PI * 2);
    ctx.fill();

    // Dome body
    const domeGrad = ctx.createRadialGradient(-8, -24, 4, 0, -8, 36);
    domeGrad.addColorStop(0, `hsl(${hue}, 66%, 44%)`);
    domeGrad.addColorStop(1, `hsl(${hue}, 58%, 18%)`);
    ctx.fillStyle = domeGrad;
    ctx.beginPath();
    ctx.ellipse(0, 0, 34, 24, 0, Math.PI, 0, false);
    ctx.closePath();
    ctx.fill();

    // Glowing labyrinth ridges
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(0, 0, 32, 22, 0, Math.PI, 0, false);
    ctx.clip();
    ctx.strokeStyle = `hsla(${hue + 14}, 96%, 78%, ${Math.min(0.95, 0.46 * pulse)})`;
    ctx.lineWidth = 2.1;
    for (let row = 0; row < 4; row++) {
      ctx.beginPath();
      const ry = -5 - row * 5.2;
      for (let rx = -32; rx <= 32; rx += 5) {
        const wy = ry + Math.sin(rx * 0.25 + row * 1.6) * 2.2;
        if (rx === -32) ctx.moveTo(rx, wy);
        else ctx.lineTo(rx, wy);
      }
      ctx.stroke();
    }
    ctx.restore();
    ctx.restore();
  }

  function drawAnemone(ctx, x, y, scale, hue, time, phase, harmony) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    const pulse = 0.65 + 0.35 * Math.sin(time * 2.6 + phase) + harmony * 0.4;

    // Base mound
    ctx.fillStyle = `hsl(${hue}, 45%, 18%)`;
    ctx.beginPath();
    ctx.ellipse(0, 2, 22, 10, 0, Math.PI, 0);
    ctx.fill();

    const count = 11;
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1);
      const bx = -18 + t * 36;
      const sway = Math.sin(time * 2.0 + phase + i * 0.7) * 9;
      const h = 24 + Math.sin(t * Math.PI) * 18;
      const tx = bx + sway + (t - 0.5) * 14;
      const ty = -h;

      ctx.strokeStyle = `hsla(${hue}, 78%, ${44 + (i % 2) * 10}%, 0.85)`;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(bx, -2);
      ctx.quadraticCurveTo(bx + sway * 0.4, ty * 0.5, tx, ty);
      ctx.stroke();

      ctx.fillStyle = `hsla(${hue + 22}, 100%, 84%, ${Math.min(1, 0.7 * pulse)})`;
      ctx.beginPath();
      ctx.arc(tx, ty, 3.2 + harmony * 1.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function render(ctx, time, harmony) {
    const h = Math.max(0, Math.min(1, harmony || 0));
    CLUSTERS.forEach(function (c) {
      if (c.type === 'staghorn') {
        drawStaghorn(ctx, c.x, c.y, c.scale, c.hue, time, c.phase, h);
      } else if (c.type === 'seafan') {
        drawSeaFan(ctx, c.x, c.y, c.scale, c.hue, time, c.phase, h);
      } else if (c.type === 'brain') {
        drawBrainCoral(ctx, c.x, c.y, c.scale, c.hue, time, c.phase, h);
      } else if (c.type === 'anemone') {
        drawAnemone(ctx, c.x, c.y, c.scale, c.hue, time, c.phase, h);
      }
    });
  }

  return {
    CLUSTERS,
    render
  };
});
