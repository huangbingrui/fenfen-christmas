(() => {
  'use strict';
  const { min, max, sin, cos, random, PI } = Math;
  const fade = x => min(1, max(0, x));

  window.createComets = function createComets() {
    const halo = document.createElement('canvas');
    halo.width = halo.height = 64;
    const brush = halo.getContext('2d');
    const g = brush.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, '#fffdf4');
    g.addColorStop(.11, '#fff5ca');
    g.addColorStop(.23, '#ffbc5fbd');
    g.addColorStop(.5, '#ff8a273d');
    g.addColorStop(1, '#ff960000');
    brush.fillStyle = g;
    brush.fillRect(0, 0, 64, 64);

    const motes = Array.from({length: 74}, (_, i) => ({
      side: i % 2 ? 1 : -1, offset: random(), y: random(),
      z: random() ** 2, phase: random() * PI * 2
    }));
    const dust = Array.from({length: 108}, (_, i) => ({
      at: (i + random()) / 108, width: random() - .5, drift: random() - .5,
      sparkle: random() * PI * 2, life: .34 + random() * .57
    }));

    // A meteor follows a shallow parabola. Dust is released at fixed points
    // along the curve, so its trail stays smooth even across dropped frames.
    function meteor(ctx, t, w, h, size, strength) {
      const pass = Math.floor(t / 3.05);
      const age = t - pass * 3.05;
      if (age > 1.92) return;
      const narrow = w < h;
      const side = pass % 2 ? 1 : -1;
      const travel = .89 + .08 * cos(pass * 2.4);
      const start = (narrow ? .132 : .092) + .015 * sin(pass * 4);
      const dx = narrow ? .31 : .24;
      const dy = (narrow ? .14 : .21) + .021 * sin(pass * 3.8);
      const top = .163 + .024 * (1 - cos(pass * 1.83));
      const x = u => w * (.5 + side * (start + u * dx));
      const y = u => h * (top + dy * u * (.63 + .37 * u));
      const u = min(1, age / travel);
      const power = strength * fade(u * 6) * fade((1 - u) * 4.3);

      if (power > 0) {
        const end = max(0, u - .48);
        const mx = x((u + end) * .5);
        const my = 2 * y((u + end) * .5) - .5 * (y(u) + y(end));
        const trail = ctx.createLinearGradient(x(end), y(end), x(u), y(u));
        trail.addColorStop(0, '#ffbb5c00');
        trail.addColorStop(.58, '#ffbc69a3');
        trail.addColorStop(1, '#fffde5');
        ctx.fillStyle = trail;
        for (const breadth of [4.8, 2.4, 1]) {
          ctx.globalAlpha = power / (breadth * breadth);
          const half = breadth * size;
          ctx.beginPath();
          ctx.moveTo(x(end), y(end));
          ctx.quadraticCurveTo(mx, my - .35 * half, x(u), y(u) - half);
          ctx.lineTo(x(u), y(u) + half);
          ctx.quadraticCurveTo(mx, my + .35 * half, x(end), y(end));
          ctx.fill();
        }
        ctx.globalAlpha = power;
        const r = size * (13 + 2 * sin(19 * u));
        ctx.drawImage(halo, x(u) - r, y(u) - r, r * 2, r * 2);
        ctx.drawImage(halo, x(u) - r, y(u) - size, r * 2, size * 2);
        ctx.drawImage(halo, x(u) - size, y(u) - r, size * 2, r * 2);
      }
      for (const p of dust) {
        const elapsed = (age - p.at * travel) / p.life;
        if (elapsed < 0 || elapsed >= 1) continue;
        const twinkle = .5 + .5 * sin(p.sparkle + elapsed * 17);
        const r = size * (1.35 + 2.6 * twinkle);
        const px = x(p.at) + p.drift * (3 + elapsed * 18) * size;
        const py = y(p.at) + size * (p.width * (6 + elapsed * 36) + 12 * elapsed ** 2);
        ctx.globalAlpha = strength * (.3 + .7 * twinkle) * (1 - elapsed) * sin(PI * p.at);
        ctx.drawImage(halo, px - r, py - r, r * 2, r * 2);
      }
    }

    return function draw(ctx, timeSeconds, w, h, strength = 1) {
      if (strength <= 0 || !w || !h) return;
      const size = max(.72, min(1.7, min(h, w * 1.55) / 820));
      const count = min(motes.length, max(22, Math.round(w * h / 18300)));
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < count; i++) {
        const p = motes[i];
        const rise = (p.y + timeSeconds * (.018 + .025 * p.z)) % 1;
        const phase = p.phase + timeSeconds * (.8 + .41 * p.z);
        const room = (w < h ? .42 : .21) * (1 - .69 * rise);
        const x = w * (.5 + p.side * (room + (.49 - room) * p.offset)) + size * 12 * cos(phase);
        const y = (.84 - .68 * rise) * h + size * 6 * sin(phase * .67);
        const pulse = .5 + .5 * sin(phase * 2.45 + i);
        const r = (2.9 + 7.6 * p.z + 1.6 * pulse) * size;
        ctx.globalAlpha = strength * sin(PI * rise) * (.14 + .67 * pulse ** 2);
        ctx.drawImage(halo, x - r, y - r, r * 2, r * 2);
      }
      meteor(ctx, timeSeconds, w, h, size, strength);
      ctx.restore();
    };
  };
})();
