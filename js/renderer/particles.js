/**
 * Coral Manometer — Underwater Particle & Bubble System
 * Handles ambient rising bubbles, bioluminescent plankton, sparks, crystal shards, and bloom bursts.
 */
(function (root, factory) {
  const Config = root.CoralManometer && root.CoralManometer.Config;
  const exported = factory(Config);
  if (typeof module === 'object' && module.exports) {
    module.exports = exported;
  }
  root.CoralManometer = root.CoralManometer || {};
  root.CoralManometer.ParticleSystem = exported;
})(typeof globalThis !== 'undefined' ? globalThis : window, function (Config) {
  const W = Config ? Config.LOGICAL_WIDTH : 1200;
  const H = Config ? Config.LOGICAL_HEIGHT : 720;

  function rand(min, max) {
    return min + Math.random() * (max - min);
  }

  function createParticleSystem() {
    const bubbles = [];
    const plankton = [];
    const bursts = [];

    for (let i = 0; i < 36; i++) {
      bubbles.push({
        x: rand(24, W - 24),
        y: rand(0, H),
        r: rand(2, 7.2),
        vy: rand(18, 52),
        wobbleAmp: rand(8, 22),
        wobbleSpeed: rand(1.1, 2.5),
        phase: rand(0, Math.PI * 2),
        alpha: rand(0.18, 0.5)
      });
    }

    for (let i = 0; i < 48; i++) {
      plankton.push({
        x: rand(0, W),
        y: rand(0, H - 60),
        r: rand(1.1, 2.6),
        vx: rand(-9, 9),
        vy: rand(-5, 6),
        phase: rand(0, Math.PI * 2),
        hue: Math.random() < 0.7 ? rand(170, 200) : rand(30, 50)
      });
    }

    function emitBubbles(x, y, count) {
      const n = count || 8;
      for (let i = 0; i < n; i++) {
        bursts.push({
          kind: 'bubble',
          x: x + rand(-12, 12),
          y: y + rand(-12, 12),
          vx: rand(-34, 34),
          vy: rand(-95, -35),
          r: rand(2.2, 5.8),
          life: 0,
          maxLife: rand(0.55, 1.15),
          color: '#b8fbff'
        });
      }
    }

    function emitSparks(x, y, color, count) {
      const n = count || 12;
      for (let i = 0; i < n; i++) {
        const angle = rand(0, Math.PI * 2);
        const speed = rand(60, 190);
        bursts.push({
          kind: 'spark',
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          r: rand(2, 4),
          life: 0,
          maxLife: rand(0.28, 0.55),
          color: color || '#ffd166'
        });
      }
    }

    function emitShards(x, y, count) {
      const n = count || 14;
      for (let i = 0; i < n; i++) {
        const angle = rand(0, Math.PI * 2);
        const speed = rand(50, 175);
        bursts.push({
          kind: 'shard',
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 40,
          r: rand(4, 8),
          rot: rand(0, Math.PI * 2),
          vrot: rand(-7, 7),
          life: 0,
          maxLife: rand(0.45, 0.9),
          color: i % 2 === 0 ? '#dff6fc' : '#9cc8d8'
        });
      }
    }

    function emitBloom(x, y, count) {
      const n = count || 28;
      for (let i = 0; i < n; i++) {
        const angle = (Math.PI * 2 * i) / n + rand(-0.15, 0.15);
        const speed = rand(45, 220);
        const hue = i % 3 === 0 ? 168 : i % 3 === 1 ? 46 : 192;
        bursts.push({
          kind: 'bloom',
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 20,
          r: rand(2.5, 6),
          life: 0,
          maxLife: rand(0.85, 1.5),
          color: `hsl(${hue}, 95%, 72%)`
        });
      }
    }

    function update(dt) {
      bubbles.forEach(function (b) {
        b.y -= b.vy * dt;
        b.phase += b.wobbleSpeed * dt;
        if (b.y < -16) {
          b.y = H + rand(8, 36);
          b.x = rand(24, W - 24);
        }
      });

      plankton.forEach(function (p) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.phase += dt * 1.8;
        if (p.x < -10) p.x = W + 10;
        if (p.x > W + 10) p.x = -10;
        if (p.y < -10) p.y = H - 60;
        if (p.y > H - 55) p.y = 10;
      });

      for (let i = bursts.length - 1; i >= 0; i--) {
        const pt = bursts[i];
        pt.life += dt;
        if (pt.life >= pt.maxLife) {
          bursts.splice(i, 1);
          continue;
        }
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        if (pt.kind === 'bubble') {
          pt.vx *= 0.96;
          pt.vy -= 28 * dt;
        } else if (pt.kind === 'shard') {
          pt.vy += 280 * dt;
          pt.rot += pt.vrot * dt;
        } else {
          pt.vx *= 0.94;
          pt.vy *= 0.94;
        }
      }
    }

    function renderAmbient(ctx, time) {
      ctx.save();
      plankton.forEach(function (p) {
        const glow = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(p.phase + time));
        ctx.fillStyle = `hsla(${p.hue}, 95%, 78%, ${glow})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      });

      bubbles.forEach(function (b) {
        const bx = b.x + Math.sin(b.phase) * b.wobbleAmp * 0.45;
        ctx.strokeStyle = `rgba(190, 248, 255, ${b.alpha})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(bx, b.y, b.r, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = `rgba(235, 254, 255, ${b.alpha * 0.9})`;
        ctx.beginPath();
        ctx.arc(bx - b.r * 0.3, b.y - b.r * 0.32, Math.max(0.9, b.r * 0.28), 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();
    }

    function renderBursts(ctx) {
      ctx.save();
      bursts.forEach(function (pt) {
        const t = pt.life / pt.maxLife;
        const alpha = 1 - t;
        if (pt.kind === 'bubble') {
          ctx.strokeStyle = `rgba(195, 252, 255, ${alpha * 0.85})`;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, pt.r * (0.85 + t * 0.35), 0, Math.PI * 2);
          ctx.stroke();
        } else if (pt.kind === 'shard') {
          ctx.save();
          ctx.translate(pt.x, pt.y);
          ctx.rotate(pt.rot);
          ctx.globalAlpha = alpha;
          ctx.fillStyle = pt.color;
          ctx.beginPath();
          ctx.moveTo(0, -pt.r);
          ctx.lineTo(pt.r * 0.65, 0);
          ctx.lineTo(0, pt.r);
          ctx.lineTo(-pt.r * 0.5, -pt.r * 0.15);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        } else {
          ctx.globalAlpha = alpha;
          ctx.fillStyle = pt.color;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, pt.r * (pt.kind === 'bloom' ? 1.15 - t * 0.5 : 1 - t * 0.3), 0, Math.PI * 2);
          ctx.fill();
        }
      });
      ctx.restore();
    }

    return {
      emitBubbles,
      emitSparks,
      emitShards,
      emitBloom,
      update,
      renderAmbient,
      renderBursts,
      _debugCount() {
        return { bubbles: bubbles.length, plankton: plankton.length, bursts: bursts.length };
      }
    };
  }

  return {
    createParticleSystem
  };
});
