// The same hover renderer runs in the content script and the offline preview.
(() => {
  'use strict';

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const width = 270;
  const shipWidth = 98;
  const shipInset = 38;
  const speed = 85; // CSS pixels per second
  const gridWidth = 180;
  const gridHeight = 54;
  const cellSize = width / gridWidth;
  const stepTime = cellSize / speed;
  let active = null;

  function stopVoyage() {
    if (!active) return;
    cancelAnimationFrame(active.frame);
    active.row.removeEventListener('pointerleave', leaveVoyage);
    active.overlay.remove();
    active.row.style.removeProperty('--gha-swell-a');
    active.row.style.removeProperty('--gha-swell-b');
    active = null;
  }

  function leaveVoyage() {
    if (active && active.leftAt === null) active.leftAt = performance.now();
  }

  // A damped 2D wave equation on a grid travelling with the ship. Passing
  // water moves one cell aft per step. Bow pressure and prop wash excite it.
  function createWater(canvas, breakers) {
    canvas.width = gridWidth;
    canvas.height = gridHeight;
    breakers.width = gridWidth;
    breakers.height = gridHeight;
    const ctx = canvas.getContext('2d');
    const foreground = breakers.getContext('2d');
    if (!ctx || !foreground) return null;
    const count = gridWidth * gridHeight;
    let previous = new Float32Array(count);
    let current = new Float32Array(count);
    let next = new Float32Array(count);
    let foam = new Float32Array(count);
    let nextFoam = new Float32Array(count);
    const coverage = new Float32Array(count);
    const sidewaysFlow = new Float32Array(count);
    const nearSide = new Float32Array(gridWidth);
    const farSide = new Float32Array(gridWidth);
    const texture = ctx.createImageData(gridWidth, gridHeight);
    const pixels = texture.data;
    const spray = foreground.createImageData(gridWidth, gridHeight);
    const center = 31;
    const bow = Math.round((shipInset + 2.5) / cellSize);
    const stern = bow + 61;
    let phase = 0;

    // Sample the projected waterline of the pitched, three-quarter-view hull.
    // The visible side sits lower in the image than its far counterpart.
    const stations = [[0, 0, 0], [.07, 3.5, -2.5], [.17, 7.6, -4.4],
      [.74, 7.1, -3.8], [.91, 6.3, -3.1], [1, 3.1, -1.9]];
    let section = 0;
    for (let x = 0; x < gridWidth; x++) {
      const t = Math.max(0, Math.min(1, (x - bow) / (stern - bow)));
      while (section < stations.length - 2 && t > stations[section + 1][0]) section++;
      const a = stations[section], b = stations[section + 1];
      const blend = (t - a[0]) / (b[0] - a[0]);
      const aft = Math.max(0, x - stern);
      nearSide[x] = center + a[1] + blend * (b[1] - a[1]) + aft * .17;
      farSide[x] = center + a[2] + blend * (b[2] - a[2]) - aft * .15;
      for (let y = 0; y < gridHeight; y++) {
        const i = y * gridWidth + x;
        const across = y - center;
        const behind = x - bow;
        const beam = Math.min(20, 3.8 * Math.sqrt(Math.max(0, behind + 7))) + aft * .08;
        const edge = Math.max(0, 1 - (across / (beam + .1)) ** 2);
        const tail = Math.min(1, (gridWidth - x) / 58);
        const bank = Math.min(1, y / 6, (gridHeight - 1 - y) / 6);
        coverage[i] = edge * tail * tail * bank * Math.max(0, Math.min(1, (behind + 7) / 4));
        if (x > bow) {
          const side = across >= 0 ? nearSide : farSide;
          const slip = Math.exp(-((y - side[x]) ** 2) / 46);
          sidewaysFlow[i] = Math.max(-.8, Math.min(.8, side[x] - side[x - 1])) * slip;
        }
      }
    }

    // Sub-cell injection keeps newly broken foam attached to the waterline.
    function shedFoam(x, y, amount) {
      const lower = Math.floor(y);
      const fraction = y - lower;
      const i = lower * gridWidth + x;
      nextFoam[i] = Math.min(1, nextFoam[i] + amount * (1 - fraction));
      nextFoam[i + gridWidth] = Math.min(1, nextFoam[i + gridWidth] + amount * fraction);
    }

    function step(thrust, immersion) {
      phase += stepTime;
      for (let y = 1; y < gridHeight - 1; y++) {
        for (let x = 2; x < gridWidth - 1; x++) {
          const i = y * gridWidth + x;
          const source = i - 1;
          const h = current[source];
          const laplacian = current[source - 1] + current[source + 1]
            + current[source - gridWidth] + current[source + gridWidth] - 4 * h;
          next[i] = h + .907 * (h - previous[source - 1]) + .25 * laplacian;
          const drift = sidewaysFlow[i];
          const neighbour = source - Math.sign(drift) * gridWidth;
          const transported = foam[source] + Math.abs(drift) * (foam[neighbour] - foam[source]);
          nextFoam[i] = transported * .964
            + .009 * (foam[source - gridWidth] + foam[source + gridWidth]);
        }
      }
      const pitch = 1 + .14 * Math.sin(phase * 5.3);
      // A low crest begins just ahead of the stem and breaks at the shoulders.
      for (let across = -5; across <= 5; across++) {
        const front = bow - 1.8 + .125 * across * across + .25 * Math.sin(phase * 4 + across);
        const ix = Math.floor(front);
        const fraction = front - ix;
        const i = (center + across) * gridWidth + ix;
        const pressure = .29 * (1 - (across / 6) ** 2) * pitch * thrust;
        next[i] += pressure * (1 - fraction);
        next[i + 1] += pressure * fraction;
        next[i + 2] -= pressure * .86;
        nextFoam[i] += pressure * .59 * (1 - fraction);
        nextFoam[i + 1] += pressure * .59 * fraction;
      }
      for (const side of [-1, 1]) {
        const edge = side === 1 ? nearSide : farSide;
        for (const offset of [2, 6, 11, 23, 36]) {
          const x = bow + offset;
          const surge = Math.sin(phase * 5.2 + offset * .28 + side)
            + .55 * Math.sin(phase * 8.4 + offset * .57 - side);
          const strength = (.15 + .63 * Math.max(0, surge)) / (1 + offset * .038);
          const y = edge[x] + side * (.6 + .38 * surge);
          shedFoam(x, y, strength * thrust);
          const i = Math.round(y) * gridWidth + x;
          next[i] += strength * thrust * .22;
          next[i + 2] -= strength * thrust * .17;
        }
        const eddy = Math.sin(phase * 6.4 + side * 1.4);
        const outlet = center + 2 + side * (1.3 + eddy);
        const propeller = Math.round(outlet) * gridWidth + stern;
        next[propeller] += (.27 + .48 * eddy) * thrust;
        next[propeller + side * gridWidth + 2] -= .34 * eddy * thrust;
        shedFoam(stern, outlet, (.27 + .15 * eddy) * thrust);
      }
      // As the bow goes under, the intersection with the surface moves aft.
      if (immersion > 0 && immersion < 1) {
        const x = bow + Math.round((stern - bow) * immersion);
        const displacement = Math.sin(Math.PI * immersion);
        for (const edge of [nearSide, farSide]) {
          shedFoam(x, edge[x], displacement * .72);
          next[Math.round(edge[x]) * gridWidth + x] += displacement * .48;
        }
      }
      const oldFoam = foam;
      foam = nextFoam;
      nextFoam = oldFoam;
      const spare = previous;
      previous = current;
      current = next;
      next = spare;
    }

    function paint() {
      for (let y = 1; y < gridHeight - 1; y++) {
        for (let x = 2; x < gridWidth - 1; x++) {
          const i = y * gridWidth + x;
          const mask = coverage[i];
          if (!mask) continue;
          const normalX = current[i - 1] - current[i + 1];
          const normalY = current[i - gridWidth] - current[i + gridWidth];
          // Advected foam clings to the hull, then loosens into flecks aft.
          // Light follows the slope of the waves underneath the foam.
          const grain = Math.sin(x * .57 - phase * 7.1 + 1.45 * Math.sin(y * .66 + x * .17 + phase * 2.2));
          const slope = Math.abs(normalX) + Math.abs(normalY);
          const illumination = normalY * .78 - normalX * .44;
          const aeration = foam[i] * (.88 + .25 * grain);
          const froth = Math.max(0, Math.min(1, (aeration + slope * .36 - .24) * 2.5));
          const turquoise = Math.max(0, Math.min(1, .34 + illumination * 2 + aeration * .75 + .08 * grain));
          const opacity = Math.min(.91, slope * .88 + aeration * 1.18 + .015);
          const p = i * 4;
          pixels[p] = 18 + turquoise * 42 + froth * 149;
          pixels[p + 1] = 96 + turquoise * 85 + froth * 61;
          pixels[p + 2] = 110 + turquoise * 70 + froth * 49;
          pixels[p + 3] = 255 * mask * opacity;
        }
      }
      // Near-side breakers sometimes lap across the painted steel. Composite
      // only those foam fragments in front of the sprite, in a two-cell band.
      for (let x = bow; x < stern; x++) {
        const surface = nearSide[x];
        const from = Math.floor(surface - 1.8);
        for (let y = from; y <= Math.ceil(surface + 1.2); y++) {
          const i = y * gridWidth + x;
          const p = i * 4;
          const ripple = Math.sin(x * .74 - phase * 7.4 + Math.sin(x * .27 - phase * 3.2));
          const distance = y - surface + .6 + .5 * ripple;
          const fringe = Math.max(0, 1 - Math.abs(distance) / 1.4);
          const broken = Math.max(0, Math.min(1, (foam[i + gridWidth] - .15) * 2.8 + ripple * .38));
          spray.data[p] = 149 + broken * 43;
          spray.data[p + 1] = 201 + broken * 24;
          spray.data[p + 2] = 194 + broken * 19;
          spray.data[p + 3] = 202 * fringe * broken;
        }
      }
      ctx.putImageData(texture, 0, 0);
      foreground.putImageData(spray, 0, 0, bow, center - 2, stern - bow, 15);
    }
    return { step, paint };
  }

  // The passing hull leaves a pair of broad surface crests in row coordinates.
  // Each travels aft from the place it was shed, independent of the ship.
  function createSurfaceSwell(row) {
    const layers = ['--gha-swell-a', '--gha-swell-b'];
    const crests = [null, null];
    const interval = 1.12;
    let lastEmission = -1;
    return function paintSurface(time, bowX, immersion, opacity) {
      const emission = Math.floor(time / interval);
      if (emission !== lastEmission && immersion < .85) {
        crests[emission % 2] = { start: time, x: bowX };
        lastEmission = emission;
      }
      for (let i = 0; i < crests.length; i++) {
        const crest = crests[i];
        if (!crest) continue;
        const age = (time - crest.start) / (2 * interval);
        if (age >= 1) {
          row.style.removeProperty(layers[i]);
          crests[i] = null;
          continue;
        }
        const spread = 38 + 154 * age;
        const left = crest.x - spread;
        const strength = opacity * Math.sin(Math.PI * age) ** 1.6;
        // A wide, soft trough and an off-center lit face suggest displacement.
        // Both horizontal tile edges are transparent, including on tall rows.
        const image = `radial-gradient(ellipse 132% 110% at 132% 52%,
          transparent 60%, rgb(9 53 46 / ${(.070 * strength).toFixed(3)}) 73%,
          rgb(147 198 174 / ${(.094 * strength).toFixed(3)}) 83%,
          transparent 99%)`;
        row.style.setProperty(layers[i], `${image} left ${left.toFixed(1)}px center / ${spread.toFixed(1)}px 100% no-repeat`);
      }
    };
  }

  function startVoyage(row) {
    stopVoyage();
    if (globalThis.chrome?.runtime?.getURL) {
      const art = chrome.runtime.getURL('icons/cargo-ship.svg');
      document.documentElement.style.setProperty('--gha-ship-art', `url("${art}")`);
    }
    const canvas = document.createElement('canvas');
    const breakers = document.createElement('canvas');
    breakers.className = 'gha-ship-breakers';
    const water = createWater(canvas, breakers);
    if (!water) return;
    const vessel = document.createElement('span');
    vessel.className = 'gha-ship-vessel';
    vessel.append(canvas);
    const hullLayer = document.createElement('span');
    hullLayer.className = 'gha-ship-hull-layer';
    const hull = document.createElement('span');
    hull.className = 'gha-ship-hull';
    hullLayer.append(hull);
    vessel.append(hullLayer);
    vessel.append(breakers);
    const overlay = document.createElement('span');
    overlay.className = 'gha-voyage';
    overlay.setAttribute('aria-hidden', 'true');
    overlay.append(vessel);
    row.append(overlay);
    row.addEventListener('pointerleave', leaveVoyage);
    active = { row, overlay, frame: 0, leftAt: null };
    const start = performance.now();
    const berth = 12;
    const startX = berth - (width - shipInset - shipWidth);
    const endX = overlay.clientWidth;
    const failed = row.classList.contains('gha-ship-failure');
    const duration = failed ? 3.4 : (endX - startX) / speed;
    if (failed) hull.style.transformOrigin = '70% 66%';
    const paintSurface = createSurfaceSwell(row);
    let simulatedTime = 0;
    let lastPaint = -1;

    function render(now) {
      if (!overlay.isConnected || !row.classList.contains('gha-ship-row') ||
          failed !== row.classList.contains('gha-ship-failure')) {
        stopVoyage();
        return;
      }
      const time = Math.max(0, (now - start) / 1000);
      const progress = Math.min(1, time / duration);
      const sinkAge = failed ? Math.max(0, time - .5) : 0;
      const immersion = Math.min(1, sinkAge / 2.2);
      let travel = time;
      let thrust = 1;
      if (sinkAge > 0) {
        const coast = Math.min(1, sinkAge / 1.6);
        thrust = 1 - coast;
        travel = .5 + .8 * (1 - thrust * thrust);
        const pitch = Math.min(1, sinkAge / 1.55);
        const degrees = 4 - 62 * pitch * pitch * (3 - 2 * pitch);
        const depth = 8 * immersion + 56 * immersion * immersion;
        if (hullLayer.className === 'gha-ship-hull-layer') hullLayer.className += ' gha-submerging';
        hull.style.transform = `translateY(${depth}px) rotate(${degrees}deg)`;
      }
      const x = startX + speed * travel;
      vessel.style.transform = `translate3d(${x}px, 0, 0) scaleX(-1)`;

      const fade = active.leftAt === null ? 1 : Math.max(0, 1 - (now - active.leftAt) / 900);
      if (progress >= 1 || fade <= 0) {
        stopVoyage();
        return;
      }
      overlay.style.opacity = fade;
      simulatedTime = Math.max(simulatedTime, time - .12);
      while (simulatedTime + stepTime <= time) {
        water.step(thrust, immersion);
        simulatedTime += stepTime;
      }
      if (time - lastPaint >= 1 / 32) {
        water.paint();
        paintSurface(time, x + width - shipInset, immersion, fade * Math.min(1, (duration - time) / .7));
        lastPaint = time;
      }
      const surfaceOpacity = failed ? Math.min(1, (duration - time) / .7) : 1;
      canvas.style.opacity = breakers.style.opacity = Math.min(1, time * 2) * surfaceOpacity;
      active.frame = requestAnimationFrame(render);
    }
    render(start);
  }

  function onPointerOver(event) {
    if (reducedMotion.matches || event.pointerType === 'touch') return;
    const row = event.target.closest?.('.gha-ship-row');
    if (row && !row.contains(event.relatedTarget) && (active?.row !== row || active.leftAt !== null)) startVoyage(row);
  }

  let listening = false;
  function updatePage() {
    // The local and Pages previews use the renderer too. On GitHub itself,
    // install the hover listener only while a pull-request list is open.
    const enabled = window.location.hostname !== 'github.com' || /\/pulls(?:\/|$)/.test(window.location.pathname);
    if (enabled && !listening) {
      document.addEventListener('pointerover', onPointerOver);
      listening = true;
    } else if (!enabled && listening) {
      document.removeEventListener('pointerover', onPointerOver);
      listening = false;
      stopVoyage();
    }
  }
  window.addEventListener('popstate', updatePage);
  document.addEventListener('turbo:load', updatePage);
  document.addEventListener('pjax:end', updatePage);
  updatePage();
  reducedMotion.addEventListener('change', stopVoyage);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopVoyage();
  });
})();
