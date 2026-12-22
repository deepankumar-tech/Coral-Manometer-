/**
 * Coral Manometer — Pressure Node Renderer
 * Renders bioluminescent coral-encased pressure orbs with charge polarity glow,
 * selection/hover focus rings, numeric pressure badges, and repulsion spark arcs.
 */
(function (root, factory) {
  const Config = root.CoralManometer && root.CoralManometer.Config;
  const exported = factory(Config);
  if (typeof module === 'object' && module.exports) {
    module.exports = exported;
  }
  root.CoralManometer = root.CoralManometer || {};
  root.CoralManometer.NodeRenderer = exported;
})(typeof globalThis !== 'undefined' ? globalThis : window, function (Config) {
  const COLORS = Config.COLORS;

  function drawRepulsionArc(ctx, x1, y1, x2, y2, time, charge) {
    const color = charge === '+' ? '#ff9f6e' : '#5ef2ff';
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.4;
    ctx.shadowColor = color;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    const steps = 8;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const bx = x1 + (x2 - x1) * t;
      const by = y1 + (y2 - y1) * t;
      const jitter = i === 0 || i === steps ? 0 : Math.sin(time * 28 + i * 2.1) * 7;
      if (i === 0) ctx.moveTo(bx, by + jitter);
      else ctx.lineTo(bx, by + jitter);
    }
    ctx.stroke();
    ctx.restore();
  }

  function drawNode(ctx, node, opts) {
    const o = opts || {};
    const time = o.time || 0;
    const isSelected = o.selectedId === node.id;
    const isHovered = o.hoveredId === node.id;
    const isPos = node.charge === '+';
    const shakeOffset =
      node.shakeTimer > 0
        ? Math.sin(time * 62) * node.shakeMag * (node.shakeTimer / 0.34)
        : 0;

    const x = node.x + shakeOffset;
    const y = node.y + (node.dragging ? -4 : 0);
    const scale = node.dragging ? 1.12 : isSelected ? 1.07 : isHovered ? 1.04 : 1;
    const r = node.radius * scale;
    const pulse = 0.72 + 0.28 * Math.sin(time * 2.8 + node.pulsePhase);

    ctx.save();

    // Soft underwater glow halo
    const auraR = r * (isSelected || node.dragging ? 1.95 : 1.58);
    const aura = ctx.createRadialGradient(x, y, r * 0.25, x, y, auraR);
    aura.addColorStop(0, isPos ? `rgba(255, 138, 91, ${0.46 * pulse})` : `rgba(53, 230, 255, ${0.46 * pulse})`);
    aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(x, y, auraR, 0, Math.PI * 2);
    ctx.fill();

    // Coral node fins around rim (organic silhouette)
    ctx.fillStyle = isPos ? 'rgba(255, 130, 90, 0.55)' : 'rgba(56, 224, 245, 0.55)';
    const prongs = 6;
    for (let i = 0; i < prongs; i++) {
      const a = (Math.PI * 2 * i) / prongs + Math.sin(time * 1.4 + node.pulsePhase) * 0.08;
      const px = x + Math.cos(a) * (r + 3.5);
      const py = y + Math.sin(a) * (r + 3.5);
      ctx.beginPath();
      ctx.arc(px, py, 3.8 * scale, 0, Math.PI * 2);
      ctx.fill();
    }

    // Selection / focus ring
    if (isSelected || isHovered) {
      ctx.strokeStyle = isSelected ? '#ffffff' : 'rgba(225, 252, 255, 0.7)';
      ctx.lineWidth = isSelected ? 3 : 2;
      ctx.setLineDash(isSelected ? [6, 4] : []);
      ctx.beginPath();
      ctx.arc(x, y, r + 9, time * (isSelected ? 1.2 : 0), time * (isSelected ? 1.2 : 0) + Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Main orb sphere gradient
    const orbGrad = ctx.createRadialGradient(x - r * 0.3, y - r * 0.34, r * 0.14, x, y, r);
    if (isPos) {
      orbGrad.addColorStop(0, '#ffd4b5');
      orbGrad.addColorStop(0.45, '#ff8652');
      orbGrad.addColorStop(1, '#8c2d23');
    } else {
      orbGrad.addColorStop(0, '#d8fbff');
      orbGrad.addColorStop(0.45, '#26cbe8');
      orbGrad.addColorStop(1, '#0c4d6e');
    }
    ctx.fillStyle = orbGrad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    // Rim border
    ctx.strokeStyle = isPos ? '#ffd8be' : '#b8f7ff';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Glass specular glint
    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.beginPath();
    ctx.ellipse(x - r * 0.3, y - r * 0.35, r * 0.28, r * 0.16, -0.58, 0, Math.PI * 2);
    ctx.fill();

    // Value label inside orb
    ctx.fillStyle = '#041a28';
    ctx.font = `800 ${Math.round(17 * scale)}px "Cascadia Code", Consolas, monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const text = node.value > 0 ? `+${node.value}` : `${node.value}`;
    ctx.fillText(text, x, y + 1.5);

    // Small polarity badge crown
    const badgeY = y - r - 2;
    ctx.fillStyle = isPos ? '#ff6a3d' : '#00b4d8';
    ctx.beginPath();
    ctx.arc(x + r * 0.68, badgeY + 5, 8.5 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#041a28';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = `800 ${Math.round(12 * scale)}px "Cascadia Code", Consolas, monospace`;
    ctx.fillText(isPos ? '+' : '−', x + r * 0.68, badgeY + 5.5);

    ctx.restore();
  }

  function render(ctx, nodes, opts) {
    const o = opts || {};
    if (o.repulsionArcs && o.repulsionArcs.length) {
      o.repulsionArcs.forEach(function (arc) {
        drawRepulsionArc(ctx, arc.x1, arc.y1, arc.x2, arc.y2, o.time || 0, arc.charge);
      });
    }

    // Draw non-dragged nodes first so dragged/selected node renders on top
    const dragged = [];
    (nodes || []).forEach(function (n) {
      if (n.dragging || n.id === o.selectedId) {
        dragged.push(n);
      } else {
        drawNode(ctx, n, o);
      }
    });
    dragged.forEach(function (n) {
      drawNode(ctx, n, o);
    });
  }

  return {
    drawNode,
    drawRepulsionArc,
    render
  };
});
