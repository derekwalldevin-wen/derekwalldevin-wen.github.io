/* A short, interruptible voxel sculpture for the five navigation destinations. */
(() => {
  'use strict';

  const duration = 1120;
  const halfTurn = Math.PI;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let models;
  let flights;
  let stage;
  let brush;
  let animation;
  let frameId = 0;
  let paused = false;
  const clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
  const smooth = v => v * v * (3 - 2 * v);
  const mix = (a, b, f) => a + (b - a) * f;

  // Each mask returns a material band (1 platinum, 2 warm paper, 3 vermilion).
  // The Z axis faces the visitor. Raised buttons and folded pages have real depth.
  const masks = {
    home(x, y, z) {
      const outer = (x >= -9 && x <= -1 && Math.abs(y) <= 8)
        || (x >= -1 && ((x + 1) / 9) ** 2 + (y / 8.4) ** 2 <= 1);
      const hole = x >= -5 && Math.abs(y) < 5
        && (x < -1 || ((x + 1) / 5) ** 2 + (y / 5) ** 2 < 1);
      return outer && !hole && Math.abs(z) <= 1 ? (y < -4 ? 2 : 1) : 0;
    },
    works(x, y, z) {
      const depth = Math.abs(z);
      const reelX = Math.min(Math.abs(x + 5), Math.abs(x - 3));
      const reelRadiusSq = reelX ** 2 + (y + 6) ** 2;
      if (reelRadiusSq >= 4 && reelRadiusSq <= 13 && depth <= 1) return 2;
      if (x >= -9 && x <= 5 && y >= -2 && y <= 6) {
        if (z === 3 && x >= -7 && x <= -6 && y >= 0 && y <= 1) return 3;
        if (depth <= 2) return y === -2 || y === 6 ? 2 : 1;
      }
      if (x >= 6 && x <= 11 && depth <= 2) {
        const lensHalfHeight = x <= 7 ? 1 : x <= 9 ? 2 : 3;
        if (Math.abs(y - 2) <= lensHalfHeight) return x >= 10 ? 2 : 1;
      }
      return 0;
    },
    journal(x, y, z) {
      const spread = Math.abs(x);
      const curl = Math.round(1.6 * Math.sin(spread / 12 * halfTurn));
      if (spread > 10 || y < -6 - curl || y > 7 - curl) return 0;
      const page = Math.round(1.8 * Math.sin(spread / 13 * halfTurn));
      if (z === page - 2) return 1;
      if (z !== page - 1 && z !== page) return 0;
      if (spread === 0 || (spread >= 3 && spread <= 8 && (y === -3 || y === 0 || y === 3))) return 1;
      return 2;
    },
    press(x, y, z) {
      const capsule = (x / 3.8) ** 2 + (Math.max(Math.abs(y + 4) - 2.5, 0) / 3.6) ** 2 < 1;
      if (capsule && Math.abs(z) <= 2) {
        if (z === 2 && x === 0 && y === 1) return 3;
        return y < 0 && y % 2 === 0 && z === 2 ? 1 : 2;
      }
      const radius = Math.hypot(x, y);
      const cradle = (y >= 0 && radius >= 5 && radius <= 6.8)
        || (y < 0 && y >= -3 && Math.abs(x) === 6);
      const base = (y >= 5 && y <= 8 && Math.abs(x) <= 1)
        || (y === 9 && Math.abs(x) <= 5);
      return (cradle || base) && Math.abs(z) <= 1 ? 1 : 0;
    },
    about(x, y, z) {
      if ((x / 4.5) ** 2 + ((y + 4.5) / 4.6) ** 2 + (z / 3.2) ** 2 < 1) return 2;
      const shoulder = (x / 8.4) ** 2 + ((y - 7.8) / 6.2) ** 2 + (z / 3.4) ** 2 < 1;
      return shoulder && y <= 8 ? (Math.abs(x) < 2 ? 2 : 1) : 0;
    }
  };

  function buildModels() {
    const all = {};
    for (const [key, mask] of Object.entries(masks)) {
      const points = [];
      for (let y = -11; y <= 11; y++) {
        for (let x = -12; x <= 12; x++) {
          for (let z = -3; z <= 3; z++) {
            const band = mask(x, y, z);
            if (band) points.push({x, y, z: z * .54, band, size: 1});
          }
        }
      }
      all[key] = points;
    }
    const budget = Math.max(...Object.values(all).map(points => points.length));
    for (const key of Object.keys(all)) {
      const cells = all[key];
      // Smaller forms park the surplus cubes inside their neighbours, at zero scale.
      all[key] = Array.from({length: budget}, (_, index) => {
        const pick = Math.floor(index * cells.length / budget);
        const prev = Math.floor((index - 1) * cells.length / budget);
        return {...cells[pick], size: pick === prev ? 0 : 1};
      });
    }
    return all;
  }

  function createStage() {
    stage = document.createElement('canvas');
    stage.setAttribute('aria-hidden', 'true');
    stage.dataset.derekMotion = 'voxel';
    stage.style.cssText = 'position:fixed;z-index:45;right:clamp(4px,2.8vw,52px);top:clamp(62px,11vh,140px);width:min(clamp(176px,33vw,400px),50vw,65vh);height:auto;aspect-ratio:1.32;pointer-events:none;filter:drop-shadow(0 2px 2px rgba(22,18,14,.20));display:none;';
    brush = stage.getContext('2d');
    document.body.appendChild(stage);
  }

  // Project the three visible, orthogonal faces of a rotated cube. All cubes
  // share a light direction, and painter sorting resolves the inter-cube depth.
  function projection(yaw, pitch) {
    const cy = Math.cos(yaw), sy = Math.sin(yaw);
    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    const project = (x, y, z) => {
      const depth = z * cy - x * sy;
      return [x * cy + z * sy, y * cp - depth * sp, y * sp + depth * cp];
    };
    const corner = (x, y, z) => project(x * .50, y * .47, z * .22);
    const nnn = corner(-1, -1, -1), pnn = corner(1, -1, -1);
    const nnp = corner(-1, -1, 1), pnp = corner(1, -1, 1);
    const npp = corner(-1, 1, 1), ppp = corner(1, 1, 1);
    const npn = corner(-1, 1, -1);
    const top = pitch < 0 ? [nnn, pnn, pnp, nnp] : [npn, corner(1, 1, -1), ppp, npp];
    const faces = [[nnn, nnp, npp, npn], top, [nnp, pnp, ppp, npp]];
    // Share nine bank angles across the airborne sheets. A tilted front face
    // narrows to a sliver, then unfolds before reaching its destination.
    const poses = Array.from({length: 9}, (_, index) => {
      const banking = (index - 4) / 4;
      const ca = Math.cos(banking * .68), sa = Math.sin(banking * .68);
      const height = 1 - .72 * Math.abs(banking);
      return faces.map(face => face.map(([x,y]) => [x * ca - y * height * sa, x * sa + y * height * ca]));
    });
    return {project, poses};
  }

  const metal = [
    [],
    [[103, 98, 89], [222, 215, 201], [168, 163, 151]],
    [[165, 153, 133], [255, 249, 234], [237, 229, 210]],
    [[126, 40, 27], [255, 139, 105], [223, 76, 48]]
  ];
  const shades = metal.map(faces => faces.map(rgb => Array.from({length: 12}, (_, i) => {
    const gain = 0.78 + i * 0.033;
    return 'rgb(' + rgb.map(v => Math.min(255, Math.round(v * gain))).join(',') + ')';
  })));

  function planFlights(count) {
    return Array.from({length: count}, (_, i) => {
      const along = ((i + .5) * .618033989 % 1) * 2 - 1;
      const strand = i % 3;
      return {
        along,
        angle: along * 2.65 + strand * 2 * Math.PI / 3,
        radius: 3.3 + .95 * Math.cos(i * 4.14),
        thickness: Math.sin(i * 2.4),
        ember: i % 47 === 0,
        trail: i % 43 === 0 || i % 47 === 0
      };
    });
  }

  function flyCube(p, src, dst, flight, phase, deltaSeconds) {
    const delay = .035 + clamp((src.x - src.y + 20) / 40) * .13;
    const t = clamp((phase - delay) / .55);
    const blend = smooth(t);
    const open = Math.sin(Math.PI * t) ** 2;
    const angle = flight.angle + 3.85 * blend;
    // The layers peel along a single oblique crease. Their curl in depth
    // leaves a little daylight between the strips at full extension.
    const release = 1 - (1 - open) ** 1.5;
    const spiralX = flight.along * 16.8 + flight.thickness * .72 + 2.6 * Math.sin(t * Math.PI * 2);
    const spiralY = -flight.along * 8.1 + Math.cos(angle) * flight.radius;
    const spiralZ = Math.sin(angle) * flight.radius * 1.2;
    const settle = clamp((phase - delay - .55) / .1);
    const rebound = Math.sin(2 * Math.PI * settle) * (1 - settle);
    // A retarget carries some of the last rendered velocity into the new path.
    const carry = phase * duration / 1000 * (1 - smooth(clamp(phase / .13)));
    const x = mix(mix(src.x, dst.x, blend), spiralX, release) + carry * (src.vx || 0);
    const y = mix(mix(src.y, dst.y, blend), spiralY, release) + carry * (src.vy || 0) + rebound * .44;
    const z = mix(mix(src.z, dst.z, blend), spiralZ, release) + carry * (src.vz || 0) + rebound * .62;
    if (deltaSeconds > 0) {
      p.vx = clamp((x - p.x) / deltaSeconds, -64, 64);
      p.vy = clamp((y - p.y) / deltaSeconds, -64, 64);
      p.vz = clamp((z - p.z) / deltaSeconds, -64, 64);
    }
    p.x = x;
    p.y = y;
    p.z = z;
    p.size = mix(src.size, dst.size, blend) * (1 - .22 * open);
    p.bank = (src.bank || 0) * (1 - blend) + open * Math.sin(angle + flight.thickness);
    p.band = flight.ember && open > .20 ? 3 : t < .5 ? src.band : dst.band;
    return open;
  }

  function stop() {
    cancelAnimationFrame(frameId);
    frameId = 0;
    animation = null;
    if (stage) stage.style.display = 'none';
  }

  function draw(now) {
    const run = animation;
    const phase = clamp((now - run.started) / duration);
    if (phase >= 1 || reducedMotion.matches || document.hidden) {
      stop();
      return;
    }
    const fadeIn = mix(run.initialOpacity, 1, smooth(clamp(phase / .075)));
    const fade = Math.min(fadeIn, smooth(clamp((1 - phase) / .19)));
    stage.style.opacity = String(fade);
    const turn = Math.sin(Math.PI * clamp(phase / .83)) ** 2;
    const enter = smooth(clamp(phase / .83));
    run.yaw = mix(run.initialYaw, .24, enter) + .32 * turn;
    run.pitch = mix(run.initialPitch, -.17, enter) - .13 * turn;
    const camera = projection(run.yaw, run.pitch);
    const deltaSeconds = Math.max(0, now - run.previousTime) / 1000;
    run.previousTime = now;
    brush.resetTransform();
    brush.clearRect(0, 0, stage.width, stage.height);
    const unit = stage.width / 41;
    brush.setTransform(unit, 0, 0, unit, stage.width / 2, stage.height / 2);

    const layer = [];
    const sweep = clamp((phase - .67) / .20);
    for (let i = 0; i < run.current.length; i++) {
      const src = run.start[i], dst = run.end[i], p = run.current[i];
      const flight = flights[i];
      const open = flyCube(p, src, dst, flight, phase, deltaSeconds);
      if (p.size < .03) continue;
      const [x, y, depth] = camera.project(p.x, p.y, p.z);
      const perspective = 80 / (80 - depth);
      const cut = clamp(1 - Math.abs(x + y * .36 - mix(-17, 17, sweep)) / 2.4);
      const shine = clamp(Math.round(4 + flight.thickness * 1.8 + depth * .3 + cut * 7 + 2 * open), 0, 11);
      if (flight.trail && open > .16 && deltaSeconds > 0) {
        const tail = camera.project(p.x - p.vx * .037, p.y - p.vy * .037, p.z - p.vz * .037);
        const tailScale = 80 / (80 - tail[2]);
        brush.globalAlpha = open * (flight.ember ? .78 : .35);
        brush.strokeStyle = flight.ember ? '#e5684b' : '#d6cbb7';
        brush.lineWidth = flight.ember ? .12 : .075;
        brush.beginPath();
        brush.moveTo(tail[0] * tailScale, tail[1] * tailScale);
        brush.lineTo(x * perspective, y * perspective);
        brush.stroke();
        brush.globalAlpha = 1;
      }
      const pose = clamp(Math.round(p.bank * 4) + 4, 0, 8);
      layer.push({x: x * perspective, y: y * perspective, z: depth, scale: p.size * perspective, shine, band: p.band, pose});
    }
    layer.sort((a, b) => a.z - b.z);
    for (const p of layer) {
      camera.poses[p.pose].forEach((face, index) => {
        brush.fillStyle = shades[p.band][index][p.shine];
        brush.beginPath();
        brush.moveTo(p.x + face[0][0] * p.scale, p.y + face[0][1] * p.scale);
        for (let k = 1; k < 4; k++) brush.lineTo(p.x + face[k][0] * p.scale, p.y + face[k][1] * p.scale);
        brush.closePath();
        brush.fill();
      });
    }
    frameId = requestAnimationFrame(draw);
  }

  function transition(from, to) {
    if (paused || from === to || !Object.hasOwn(masks, to) || reducedMotion.matches || document.hidden) return;
    if (!stage) createStage();
    if (!brush) return;
    models ||= buildModels();
    flights ||= planFlights(models.home.length);
    const start = animation ? animation.current : (models[from] || models.home);
    cancelAnimationFrame(frameId);
    stage.style.display = 'block';
    stage.style.opacity = animation ? stage.style.opacity : '0';
    const rect = stage.getBoundingClientRect();
    const dpr = Math.min(devicePixelRatio || 1, 1.6);
    stage.width = Math.max(2, Math.round(rect.width * dpr));
    stage.height = Math.max(2, Math.round(rect.height * dpr));
    const now = performance.now();
    const initialOpacity = Number(stage.style.opacity);
    animation = {
      start, end: models[to], current: start.map(p => ({...p})), started: now, previousTime: now,
      initialOpacity, initialYaw: animation?.yaw ?? .24, initialPitch: animation?.pitch ?? -.17
    };
    draw(now);
  }

  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
  reducedMotion.addEventListener('change', () => { if (reducedMotion.matches) stop(); });
  window.DerekMotion = {transition, setPaused(value) { paused = value; if (paused) stop(); }};
})();
