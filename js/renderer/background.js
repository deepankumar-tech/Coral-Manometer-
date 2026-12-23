/**
 * Coral Manometer — Underwater Reef Background Renderer
 * Full-bleed pelagic gradient, caustic sunbeams, parallax reef ridges, seabed dunes, and swaying kelp.
 */
(function (root, factory) {
  const Config = root.CoralManometer && root.CoralManometer.Config;
  const exported = factory(Config);
  if (typeof module === 'object' && module.exports) {
    module.exports = exported;
  }
  root.CoralManometer = root.CoralManometer || {};
  root.CoralManometer.BackgroundRenderer = exported;
})(typeof globalThis !== 'undefined' ? globalThis : window, function (Config) {
  const COLORS = Config.COLORS;
  const W = Config.LOGICAL_WIDTH;
  const H = Config.LOGICAL_HEIGHT;

  const RAYS = [
    { x: 140, width: 120, speed: 0.25, phase: 0.1, alpha: 0.085 },
    { x: 340, width: 165, speed: 0.18, phase: 1.4, alpha: 0.07 },
    { x: 580, width: 190, speed: 0.22, phase: 2.6, alpha: 0.09 },
    { x: 820, width: 150, speed: 0.16, phase: 3.9, alpha: 0.068 },
    { x: 1030, width: 130, speed: 0.28, phase: 5.1, alpha: 0.08 }
  ];

  const KELP_STRANDS = [
    { x: 42, baseY: 690, height: 225, segs: 8, width: 8, speed: 1.1, phase: 0.3, color: '#0d4f58' },
    { x: 64, baseY: 695, height: 175, segs: 7, width: 6, speed: 1.4, phase: 1.7, color: '#116368' },
    { x: 256, baseY: 685, height: 130, segs: 6, width: 5, speed: 1.2, phase: 2.5, color: '#0f575f' },
    { x: 948, baseY: 685, height: 145, segs: 6, width: 5, speed: 1.3, phase: 0.9, color: '#0f575f' },
    { x: 1128, baseY: 692, height: 210, segs: 8, width: 8, speed: 1.0, phase: 3.4, color: '#0d4f58' },
    { x: 1156, baseY: 696, height: 165, segs: 7, width: 6, speed: 1.5, phase: 4.1, color: '#136b6c' }
  ];

  function drawBackdrop(ctx, cssWidth, cssHeight, time, isLevel2) {
    const safeW = Number.isFinite(cssWidth) && cssWidth > 0 ? cssWidth : W;
    const safeH = Number.isFinite(cssHeight) && cssHeight > 0 ? cssHeight : H;
    const grad = ctx.createLinearGradient(0, 0, 0, safeH);
    if (isLevel2) {
      grad.addColorStop(0, '#041a2b');
      grad.addColorStop(0.45, '#072b47');
      grad.addColorStop(0.82, '#051f35');
      grad.addColorStop(1, '#02101d');
    } else {
      grad.addColorStop(0, COLORS.deepTop);
      grad.addColorStop(0.48, COLORS.deepMid);
      grad.addColorStop(0.85, '#052336');
      grad.addColorStop(1, COLORS.deepBottom);
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, safeW, safeH);

    // Subtle upper sunlit surface halo
    const sunGrad = ctx.createRadialGradient(
      safeW * 0.5,
      -safeH * 0.08,
      20,
      safeW * 0.5,
      safeH * 0.12,
      Math.max(40, safeW * 0.62)
    );
    sunGrad.addColorStop(0, isLevel2 ? 'rgba(98, 224, 255, 0.14)' : 'rgba(116, 245, 240, 0.18)');
    sunGrad.addColorStop(1, 'rgba(6, 48, 70, 0)');
    ctx.fillStyle = sunGrad;
    ctx.fillRect(0, 0, safeW, safeH * 0.65);

    // Soft caustic wave bands near surface
    ctx.save();
    ctx.globalAlpha = 0.08;
    ctx.strokeStyle = isLevel2 ? '#7ad8ff' : '#80f5ea';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      const baseY = safeH * (0.04 + i * 0.035);
      for (let x = 0; x <= safeW; x += 28) {
        const y = baseY + Math.sin(x * 0.01 + time * (0.6 + i * 0.2) + i) * 8;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawSunRays(ctx, time, isLevel2) {
    ctx.save();
    RAYS.forEach(function (ray) {
      const sway = Math.sin(time * ray.speed + ray.phase) * 34;
      const pulse = 0.72 + Math.sin(time * 0.65 + ray.phase) * 0.28;
      const topX = ray.x + sway;
      const bottomSpread = ray.width * 1.95;

      const grad = ctx.createLinearGradient(topX, 0, topX + 90, H * 0.85);
      const tint = isLevel2 ? '110, 200, 255' : '125, 242, 240';
      grad.addColorStop(0, `rgba(${tint}, ${ray.alpha * pulse})`);
      grad.addColorStop(0.55, `rgba(${tint}, ${ray.alpha * pulse * 0.42})`);
      grad.addColorStop(1, `rgba(${tint}, 0)`);

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(topX - ray.width * 0.35, -20);
      ctx.lineTo(topX + ray.width * 0.35, -20);
      ctx.lineTo(topX + bottomSpread * 0.7 + 75, H);
      ctx.lineTo(topX - bottomSpread * 0.25 + 45, H);
      ctx.closePath();
      ctx.fill();
    });
    ctx.restore();
  }

  function drawReefRidge(ctx, points, fillStyle) {
    ctx.beginPath();
    ctx.moveTo(-40, H + 40);
    points.forEach(function (pt, idx) {
      if (idx === 0) {
        ctx.lineTo(pt[0], pt[1]);
      } else {
        const prev = points[idx - 1];
        const midX = (prev[0] + pt[0]) * 0.5;
        const midY = (prev[1] + pt[1]) * 0.5;
        ctx.quadraticCurveTo(prev[0], prev[1], midX, midY);
      }
    });
    const last = points[points.length - 1];
    ctx.lineTo(last[0], last[1]);
    ctx.lineTo(W + 40, H + 40);
    ctx.closePath();
    ctx.fillStyle = fillStyle;
    ctx.fill();
  }

  function drawKelp(ctx, time) {
    ctx.save();
    KELP_STRANDS.forEach(function (k) {
      const segH = k.height / k.segs;
      let px = k.x;
      let py = k.baseY;

      ctx.beginPath();
      ctx.moveTo(px, py);
      for (let i = 1; i <= k.segs; i++) {
        const frac = i / k.segs;
        const nx = k.x + Math.sin(time * k.speed + k.phase + i * 0.55) * (10 + frac * 18);
        const ny = k.baseY - i * segH;
        const cx = (px + nx) * 0.5 + Math.cos(time * k.speed * 0.8 + i) * 3;
        const cy = (py + ny) * 0.5;
        ctx.quadraticCurveTo(cx, cy, nx, ny);
        px = nx;
        py = ny;
      }
      ctx.strokeStyle = k.color;
      ctx.lineWidth = k.width;
      ctx.lineCap = 'round';
      ctx.stroke();

      // Leaves along the kelp stalk
      px = k.x;
      py = k.baseY;
      for (let i = 1; i < k.segs; i++) {
        const frac = i / k.segs;
        const nx = k.x + Math.sin(time * k.speed + k.phase + i * 0.55) * (10 + frac * 18);
        const ny = k.baseY - i * segH;
        const dir = i % 2 === 0 ? 1 : -1;
        ctx.save();
        ctx.translate(nx, ny);
        ctx.rotate(dir * (0.45 + Math.sin(time * k.speed + i) * 0.12));
        ctx.fillStyle = i % 2 === 0 ? 'rgba(22, 118, 118, 0.72)' : 'rgba(18, 98, 108, 0.65)';
        ctx.beginPath();
        ctx.ellipse(dir * 11, 0, 12, 4, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        px = nx;
        py = ny;
      }
    });
    ctx.restore();
  }

  function drawSeabed(ctx, time) {
    // Distant ridge
    drawReefRidge(
      ctx,
      [
        [-30, 560], [90, 510], [220, 540], [340, 488], [485, 535],
        [625, 492], [770, 528], [910, 476], [1065, 518], [1230, 490]
      ],
      'rgba(6, 40, 58, 0.72)'
    );

    // Mid ridge
    drawReefRidge(
      ctx,
      [
        [-30, 610], [115, 572], [250, 598], [390, 558], [520, 588],
        [670, 554], [835, 594], [990, 556], [1120, 584], [1230, 566]
      ],
      'rgba(9, 49, 68, 0.85)'
    );

    // Seabed sand floor
    const sandGrad = ctx.createLinearGradient(0, 608, 0, H + 20);
    sandGrad.addColorStop(0, COLORS.sandLight);
    sandGrad.addColorStop(0.45, '#0f3042');
    sandGrad.addColorStop(1, COLORS.sandDark);
    drawReefRidge(
      ctx,
      [
        [-30, 650], [140, 636], [320, 656], [510, 642], [700, 654],
        [890, 638], [1080, 652], [1230, 642]
      ],
      sandGrad
    );

    // Sand caustic shimmer ripples
    ctx.save();
    ctx.strokeStyle = 'rgba(120, 232, 240, 0.12)';
    ctx.lineWidth = 2;
    for (let r = 0; r < 5; r++) {
      const y = 664 + r * 11;
      const offset = Math.sin(time * 0.8 + r * 1.3) * 16;
      ctx.beginPath();
      ctx.moveTo(60 + r * 40 + offset, y);
      ctx.quadraticCurveTo(340 + offset, y - 4, 620 + offset * 0.5, y + 1);
      ctx.quadraticCurveTo(900 - offset * 0.5, y + 5, 1140 - r * 35, y - 1);
      ctx.stroke();
    }
    ctx.restore();

    drawKelp(ctx, time);

    // Subtle mounting platform silhouettes under the manometer apparatus
    ctx.save();
    const deckGrad = ctx.createLinearGradient(0, 632, 0, 672);
    deckGrad.addColorStop(0, 'rgba(30, 56, 72, 0.92)');
    deckGrad.addColorStop(1, 'rgba(10, 26, 36, 0.98)');
    ctx.fillStyle = deckGrad;
    ctx.beginPath();
    ctx.roundRect(70, 634, 1060, 26, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(122, 200, 214, 0.22)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }

  function render(ctx, vp, time, isLevel2) {
    const cssWidth = (vp && vp.state ? vp.state.cssWidth : vp && vp.cssWidth) || W;
    const cssHeight = (vp && vp.state ? vp.state.cssHeight : vp && vp.cssHeight) || H;
    drawBackdrop(ctx, cssWidth, cssHeight, time, isLevel2);
    vp.enterWorldSpace();
    drawSunRays(ctx, time, isLevel2);
    drawSeabed(ctx, time);
    vp.exitWorldSpace();
  }

  return {
    drawBackdrop,
    drawSunRays,
    drawSeabed,
    render
  };
});
