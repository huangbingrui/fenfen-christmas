(() => {
  'use strict';

  const TAU = Math.PI * 2;
  const colors = ['#ffb955', '#ff7f71', '#ade3d2', '#ffae84', '#ffe9b7'];
  const random = Math.random;

  // One reusable glow per tint, including a small hot white core.
  function glow(color) {
    const stamp = document.createElement('canvas');
    stamp.width = stamp.height = 64;
    const g = stamp.getContext('2d');
    const light = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    light.addColorStop(0, '#ffffff');
    light.addColorStop(.11, '#fff9e6');
    light.addColorStop(.21, color + 'ee');
    light.addColorStop(.38, color + '69');
    light.addColorStop(.68, color + '1c');
    light.addColorStop(1, color + '00');
    g.fillStyle = light;
    g.fillRect(0, 0, 64, 64);
    return stamp;
  }

  function light(ctx, stamp, x, y, size, alpha) {
    ctx.globalAlpha = alpha;
    ctx.drawImage(stamp, x - size / 2, y - size / 2, size, size);
  }

  function makeRays(count, inner, ring) {
    const rays = [];
    const offset = random() * TAU;
    for (let i = 0; i < count; i++) {
      const angle = offset + TAU * (i + random() * .75) / count;
      const v = ring ? .96 + .045 * random() : inner ? .25 + .38 * random() : .79 + .24 * random();
      rays.push({
        x: v * Math.cos(angle), y: v * Math.sin(angle),
        phase: random() * TAU, life: .65 + .35 * random(),
        weight: .65 + .6 * random()
      });
    }
    return rays;
  }

  // All positions are evaluated from age. A late frame still draws the complete
  // curved trail, without using a previous frame buffer or dimming the tree.
  function petals(ctx, rays, color, stamp, t, radius, size, willow) {
    const drag = willow ? 4.8 : 4.1;
    const gravity = radius * (willow ? .77 : .42);
    const distance = age => radius * (1 - Math.exp(-drag * age));
    const head = distance(t);
    const drop = gravity * t * t;
    const trail = willow ? .32 : .17;
    ctx.strokeStyle = color;
    for (let i = 2; i >= 0; i--) {
      const a = Math.max(0, t - trail * i / 3);
      const b = Math.max(0, a - trail / 3);
      if (a === 0) continue;
      const da = distance(a), db = distance(b);
      const ya = gravity * a * a, yb = gravity * b * b;
      ctx.globalAlpha = (.75 - .27 * i) * (1 - t);
      ctx.lineWidth = size * (1.25 - .32 * i);
      ctx.beginPath();
      for (const p of rays) {
        if (p.life < t) continue;
        ctx.moveTo(p.x * da, p.y * da + ya * p.weight);
        ctx.lineTo(p.x * db, p.y * db + yb * p.weight);
      }
      ctx.stroke();
    }

    for (const p of rays) {
      if (p.life < t) continue;
      const fade = Math.min(1, 4 * (p.life - t));
      const shimmer = .74 + .26 * Math.sin(p.phase + t * 41);
      light(ctx, stamp, p.x * head, p.y * head + drop * p.weight,
        size * 11 * p.weight * (1 - .45 * t), fade * shimmer);
      // Embers shed behind each star hang briefly in the air, then fall.
      for (let j = 1; j <= (willow ? 6 : 3); j++) {
        const age = t - (j + .13 * p.phase) * .065;
        if (age <= 0) break;
        const d = distance(age);
        const glint = .5 + .5 * Math.sin(p.phase * j + 53 * t);
        light(ctx, stamp, d * p.x, d * p.y + gravity * p.weight * (age ** 2 + (t - age) ** 2),
          size * (2.3 + glint * 3.2), fade * glint * .85);
      }
    }
  }

  function rocket(ctx, stamp, progress, dx, dy, size) {
    for (let i = 34; i >= 0; i--) {
      const u = progress - i * .007;
      if (u < 0) continue;
      const x = dx * (1 - u);
      const y = dy * (1 - u) * (1 - .64 * u);
      const brightness = 1 - i / 35;
      light(ctx, stamp, x + Math.sin(i * 8.3) * i * .075, y,
        size * (i ? 2 + 6 * brightness : 18), brightness);
    }
  }

  window.createFireworks = function createFireworks() {
    const stamps = colors.map(glow);
    const shells = [];
    let tap = 0, flight = 0;

    function add(x, y, radius, tint, age, willow, width, ring = false) {
      // Schedule the display in viewport fractions, including during a resize.
      const count = Math.round((width < 620 ? 39 : 62) * radius / .14);
      if (shells.length >= 12) shells.shift();
      shells.push({
        x, y, radius, tint, age, willow, duration: willow ? 2.35 : 1.62,
        outer: makeRays(count, false, ring), inner: makeRays(Math.ceil(count * .58), true)
      });
    }

    function clear() { shells.length = 0; }

    function show(width, height) {
      clear();
      const edge = width < height ? .19 : .225;
      const pair = (delay, offset, y, radius, left, right, willow) => {
        // Leave the upper-left greeting clear on landscape displays.
        const leftY = width >= height * 1.25 ? Math.max(y, .23 + radius) : y;
        add(edge + offset, leftY, radius, left, -.74 - delay, willow, width);
        add(1 - edge - offset, y + .018, radius, right, -1.02 - delay, willow, width);
      };
      pair(0, 0, .335, .146, 0, 1, false);
      pair(.91, -.075, .46, .089, 3, 2, false);
      pair(1.58, .064, .27, .105, 1, 4, false);
      pair(2.9, .004, .332, .166, 0, 0, true);
      pair(3.31, -.072, .431, .091, 4, 1, false);
    }

    // Smaller, alternating displays leave the centre open for the moving tree.
    function ambient(width, height) {
      const n = flight++ % 6;
      const left = n % 2 === 1;
      const edge = (width < height ? .174 : .206) + random() * .035;
      const y = (left && width >= height * 1.25 ? .365 : .287) + random() * .07;
      const willow = n === 2 || n === 3;
      add(left ? edge : 1 - edge, y, willow ? .132 : .112,
        [0, 1, 4, 0, 2, 3][n], -.74, willow, width, n === 0 || n === 5);
      if (n % 3 !== 1) {
        const near = edge - .067;
        add(left ? 1 - near : near, .416 + .067 * random(), .085,
          willow ? 0 : 4, -1.27, false, width);
      }
    }

    function burst(x, y, width, height) {
      if (width > 0 && height > 0) {
        add(x / width, y / height, .125, tap++ % colors.length, 0, false, width);
      }
    }

    function draw(ctx, dt, width, height) {
      if (!shells.length) return;
      const unit = Math.min(height, width * 1.06);
      const size = Math.max(.86, Math.min(1.72, unit / 735));
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineCap = 'round';
      for (let i = shells.length - 1; i >= 0; i--) {
        const s = shells[i];
        s.age += dt;
        if (s.age >= s.duration) {
          shells.splice(i, 1);
          continue;
        }
        if (s.age < -.74) continue;
        const x = width * s.x, y = height * s.y;
        const r = unit * s.radius, stamp = stamps[s.tint];
        ctx.save();
        ctx.translate(x, y);
        if (s.age < 0) {
          rocket(ctx, stamps[0], 1 + s.age / .74,
            (s.x < .5 ? 1 : -1) * r * .47, height * .674 - y, size);
        } else {
          const t = s.age / s.duration;
          light(ctx, stamp, 0, 0, r * (1.2 + t), .28 * Math.exp(-6 * t));
          light(ctx, stamps[4], 0, 0, 52 * size, Math.exp(-17 * t));
          petals(ctx, s.outer, colors[s.tint], stamp, t, r, size, s.willow);
          petals(ctx, s.inner, colors[4], stamps[4], t, r, size * .82, false);

        }
        ctx.restore();
      }
      ctx.restore();
    }

    return { show, ambient, burst, draw, clear, get active() { return shells.length > 0; } };
  };
})();
