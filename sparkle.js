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
    const companions = [2, 1, 1, 0, 2, 1, 0];
    const lanes = [
      {delay: 0, scale: 1.42, brightness: 1},
      {delay: .31, scale: .89, brightness: .78},
      {delay: .55, scale: .67, brightness: .6}
    ];

    // A meteor follows a shallow parabola. Dust is released at fixed points
    // along the curve, so its trail stays smooth even across dropped frames.
    function meteor(ctx, t, w, h, size, strength, lane, opening) {
      // Each shower has one bright lead star and up to two fainter companions.
      // Give each its own clock so the tail can finish after the next pass begins.
      const clock = t - lanes[lane].delay;
      if (clock < 0) return;
      const pass = Math.floor(clock / 2.34);
      const age = clock - pass * 2.34;
      // Give the last pair of gold willows the sky to themselves.
      if (age > 2.16 || (opening && pass === 3) || lane > companions[pass % companions.length]) return;
      const wide = w >= 1.25 * h;
      const left = pass % 2 === 1;
      const travel = 1.13 + .105 * cos(pass * 2.4 + lane * .8) - .1 * lane;
      const shift = sin(4.2 * pass);
      // The wide greeting sits in the upper left. Start below it on that side.
      const top = (wide ? (left ? .251 : .022) : .155)
        + .021 * (1 - cos(pass * 1.83)) + lane * (wide ? .062 : .042)
        + (lane === 1 ? .028 * cos(2 * pass + .18) : 0);
      const start = wide ? (left ? .377 : .908) - lane * .026 : (left ? .012 : .988);
      const dx = min((wide ? .324 : .31) + .025 * shift, .59 * h / w) * (1 - lane * .14);
      const dy = min(w / h * .48, wide ? .261 : .251) * (1 - .11 * lane) + .019 * shift;
      const x = u => w * (start + (left && !wide ? 1 : -1) * u * dx);
      const y = u => h * (top + dy * u * (.88 + .12 * u));
      const u = min(1, age / travel);
      size *= lanes[lane].scale;
      strength *= lanes[lane].brightness;
      const power = strength * fade(u * 5) * fade((1 - u) * 5.3);

      if (power > 0) {
        const end = max(0, u - .73);
        const mx = x((u + end) * .5);
        const my = 2 * y((u + end) * .5) - .5 * (y(u) + y(end));
        const trail = ctx.createLinearGradient(x(end), y(end), x(u), y(u));
        trail.addColorStop(0, lane === 1 ? '#94deff00' : '#ffbb5c00');
        trail.addColorStop(.56, lane === 1 ? '#acdfffc9' : '#ffbd68c4');
        trail.addColorStop(1, '#fffef2');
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
        const r = size * (14 + 2 * sin(19 * u));
        ctx.globalAlpha = power * .16;
        ctx.drawImage(halo, x(u) - r * 2.6, y(u) - r * 2.6, r * 5.2, r * 5.2);
        ctx.globalAlpha = power;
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

    return function draw(ctx, timeSeconds, w, h, strength, reduced, showing) {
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
      for (let i = 0; i < (reduced ? 1 : lanes.length); i++) {
        meteor(ctx, timeSeconds, w, h, size, strength, i, showing);
      }
      ctx.restore();
    };
  };
})();
