(() => {
  'use strict';

  function mount() {
    const canvas = document.getElementById('hero-particles');
    const toggle = document.getElementById('particle-toggle');
    const label = toggle?.querySelector('.particle-label');
    const ctx = canvas?.getContext('2d');
    if (!ctx || !label) return;

    const fullTurn = 2 * Math.PI;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    // Radius and height are proportions of the same base radius. Angles are
    // in radians, speed in radians per second. Phases give a composed still.
    const orbits = [
      {width: 1.02, height: .37, tilt: -.32, speed: .13, alpha: .68, phases: [.18, 1.24, 2.88, 3.65, 4.84, 5.81], red: 2},
      {width: .81, height: .47, tilt: -.51, speed: -.105, alpha: .52, phases: [.65, 2.18, 3.14, 4.38, 5.4], red: -1},
      {width: 1.16, height: .28, tilt: -.22, speed: .078, alpha: .43, phases: [1.03, 2.54, 3.78, 5.88], red: 3}
    ];
    let width = 0, height = 0, pixelRatio = 1;
    let elapsed = 0, previousTime = 0, frame = 0;
    let visible = false;
    let playing = !reducedMotion.matches;
    let hasManualChoice = false;

    function draw() {
      const narrow = width <= 700;
      const cx = width * (narrow ? .57 : .69);
      const cy = height * (narrow ? .35 : .47);
      const radius = narrow ? Math.min(width * .49, height * .70) : Math.min(width * .255, height * .78);
      ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      ctx.clearRect(0, 0, width, height);
      if (!radius) return;

      for (const orbit of orbits) {
        const rx = radius * orbit.width;
        const ry = radius * orbit.height;
        const cosine = Math.cos(orbit.tilt), sine = Math.sin(orbit.tilt);
        // The far arc recedes while the near edge catches the light.
        const metal = ctx.createLinearGradient(cx - .8 * rx, cy - ry, cx + .7 * rx, cy + ry);
        metal.addColorStop(0, 'rgba(163,186,202,.50)');
        metal.addColorStop(.42, 'rgba(212,228,237,.89)');
        metal.addColorStop(.76, 'rgba(205,221,232,.69)');
        metal.addColorStop(1, 'rgba(157,184,210,.35)');
        ctx.strokeStyle = metal;
        for (let side = 0; side < 2; side++) {
          ctx.globalAlpha = orbit.alpha * (side === 0 ? 1 : .74);
          ctx.lineWidth = side === 0 ? 1.05 : .8;
          ctx.beginPath();
          ctx.ellipse(cx, cy, rx, ry, orbit.tilt, side * Math.PI, (side + 1) * Math.PI);
          ctx.stroke();
        }

        for (let i = 0; i < orbit.phases.length; i++) {
          const angle = orbit.phases[i] + elapsed * orbit.speed;
          const ex = rx * Math.cos(angle), ey = ry * Math.sin(angle);
          const x = cx + ex * cosine - ey * sine, y = cy + ex * sine + ey * cosine;
          const depth = (Math.sin(angle) + 1) / 2;
          const red = i === orbit.red;
          const bead = (red ? 2.1 : 1.1 + (i % 3) * .45) + depth * 1.1;
          const glow = bead * 3.45;
          const halo = ctx.createRadialGradient(x, y, 0, x, y, glow);
          halo.addColorStop(0, red ? 'rgba(255,116,83,.80)' : 'rgba(223,239,252,.70)');
          halo.addColorStop(.4, red ? 'rgba(244,80,48,.28)' : 'rgba(192,223,246,.20)');
          halo.addColorStop(1, red ? 'rgba(244,80,48,0)' : 'rgba(192,223,246,0)');
          ctx.globalAlpha = .76 + depth * .24;
          ctx.fillStyle = halo;
          ctx.fillRect(x - glow, y - glow, 2 * glow, 2 * glow);
          ctx.fillStyle = red ? '#ed6045' : '#c7d9e6';
          ctx.beginPath();
          ctx.arc(x, y, bead, 0, fullTurn);
          ctx.fill();
          ctx.fillStyle = red ? '#ffe3ce' : '#fbfdff';
          ctx.beginPath();
          ctx.arc(x - .22 * bead, y - .30 * bead, .45 * bead, 0, fullTurn);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
    }

    function resize() {
      const rect = canvas.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      pixelRatio = Math.min(1.75, window.devicePixelRatio || 1);
      canvas.width = Math.max(1, Math.round(width * pixelRatio));
      canvas.height = Math.max(1, Math.round(height * pixelRatio));
      if (visible && !document.hidden) draw();
    }

    function tick(now) {
      if (!previousTime || now - previousTime >= 1000 / 30) {
        if (previousTime) elapsed += Math.min(now - previousTime, 100) / 1000;
        previousTime = now;
        draw();
      }
      frame = requestAnimationFrame(tick);
    }

    function sync() {
      cancelAnimationFrame(frame);
      previousTime = 0;
      toggle.dataset.playing = String(playing);
      label.textContent = playing ? '暂停粒子' : '播放粒子';
      if (!visible || document.hidden) return;
      draw();
      if (playing) frame = requestAnimationFrame(tick);
    }

    function setVisible(show) {
      if (visible === show) return;
      visible = show;
      sync();
    }

    resize();
    if ('ResizeObserver' in window) new ResizeObserver(resize).observe(canvas);
    else window.addEventListener('resize', resize);
    function checkViewport() {
      const rect = canvas.getBoundingClientRect();
      setVisible(rect.height > 0 && rect.bottom > 0 && rect.top < window.innerHeight);
    }
    window.addEventListener('scroll', checkViewport, {passive: true});
    window.addEventListener('hashchange', checkViewport);
    window.addEventListener('resize', checkViewport);
    checkViewport();
    document.addEventListener('visibilitychange', sync);
    reducedMotion.addEventListener('change', () => {
      if (!hasManualChoice) { playing = !reducedMotion.matches; sync(); }
    });
    toggle.addEventListener('click', () => {
      hasManualChoice = true;
      playing = !playing;
      sync();
    });
    sync();
    toggle.hidden = false;
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount, {once: true});
  else mount();
})();
