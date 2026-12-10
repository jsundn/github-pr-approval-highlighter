// Shared by the two local previews. The extension's ship renderer owns the voyage.
function createStackScene() {
  const template = document.createElement('template');
  template.innerHTML = `<div id="scene-standby" hidden>
        <div class="stack-scene" aria-hidden="true">
          <svg id="harbor" viewBox="0 0 310 114">
            <defs>
              <clipPath id="waterline"><rect x="88" y="0" width="195" height="100.2"/></clipPath>
              <clipPath id="hold-mouth"><path id="hold-edge"/></clipPath>
              <clipPath id="dock-gate"><rect x="41" y="58" width="44" height="28"/></clipPath>
              <g id="freight"><path d="M0 1 3-1.6l18-1.5v9.2l-3.1 2.4L0 10Z" fill="currentColor" stroke="#394a4c" stroke-width=".75"/><path d="m.6 1 2.7-2 16.4-1.4-2.6 2Z" fill="#ffefce" opacity=".65"/><path d="m18 .1 2.6-2v7.4l-2.6 2Z" fill="#1e343f" opacity=".36"/><path d="M2.2 2.4V8m13.5-6.7v5.6" stroke="#382d23" opacity=".45"/></g>
            </defs>
            <!-- The harbor is mirrored to match the ordinary right-facing ship.
                 Counter-mirror the landside equipment so the boom reaches right. -->
            <g id="shore">
            <g id="quay">
            <path id="quay-top" d="M5 84.5h91l-4 6.5H5Z" fill="#87918a"/>
            <path d="M5 91h87v11l-8 2H10Z" fill="#49595a"/>
            <path d="M9 94h20m10 0h15m17 0h17m-62 6h12m18 0h11" stroke="#657471" stroke-width="1.6"/>
            </g>
            <g id="crane-structure">
            <g fill="none" stroke-linejoin="round">
              <path d="M22 84 39 27h11l15 57m-34-22h24m-20-16h16M35 44l19 18-25 16" stroke="#574b3e" stroke-width="5"/>
              <path id="crane-base" d="M21 83 38 26h11l15 57m-33-22h24m-20-17h16" stroke="#ae8952" stroke-width="3.1"/>
              <g id="crane-arm">
              <path d="M37 27 42 7l5 20M43 8l177 17M42 8 21 24" stroke="#aa8d64" stroke-width="1.5"/>
              <path d="M15 22h245v7H15Z" fill="#6f6850" stroke="#af9569" stroke-width="1"/>
              <path d="m17 28 8-5 8 5 8-5 8 5 8-5 8 5 8-5 8 5 8-5 8 5 8-5 8 5 8-5 8 5 8-5 8 5 8-5 8 5 8-5 8 5 8-5 8 5 8-5 8 5 8-5 8 5 8-5 8 5 8-5" stroke="#c6a575" stroke-width="1"/>
              <path id="crane-jib" d="M13 21h248" stroke="#e1bd82" stroke-width="2"/>
              </g>
            </g>
            <path d="M18 18h16v12H17Z" fill="#bb9767"/><path d="M20 20h10v4H20Z" fill="#435a61"/>
            <g clip-path="url(#dock-gate)"><g id="queued-cargo"></g></g>
            </g>
            <g id="worker-call" transform="translate(6 -7)">
              <path id="bubble-outline" d="M7 0h54q6 0 6 6v27.5l8.4 18.8-17.5-12.5H7q-6 0-6-6V6q0-6 6-6Z" fill="#f3e8cd" stroke="#504d40" stroke-width="1.2"/>
              <text id="worker-greeting" x="34" y="16" text-anchor="middle"><tspan>Stack</tspan> <tspan x="34" y="34">em'!</tspan></text>
              <text id="worker-reaction" x="34" y="26" text-anchor="middle">!@#</text>
            </g>
            </g>
            <g id="worker-layer">
            <g id="dock-worker" transform="translate(82 85)" stroke-linecap="round" stroke-linejoin="round">
              <path id="worker-legs" d="m-2.7-9-.5 8.5m4-8.5 1.2 8.5" fill="none" stroke="#718491" stroke-width="3.1"/>
              <path id="worker-boots" d="M-5-.3h2.6m3.7 0h2.8" stroke="#263b46" stroke-width="2.1"/>
              <path d="m-4.3-17.5 3.2-1.6 4.1 1.5.7 8.3-8 .2Z" fill="#df9956" stroke="#3b5055" stroke-width="1"/>
              <path d="m-2.7-16.5.8 4.1 2.2-.1.9-4m-5.3 5.7 6.7-.2" fill="none" stroke="#f4e3a9" stroke-width="1.2"/>
              <path d="m-3.8-16.1-1.6 4.2.3 2" fill="none" stroke="#738e93" stroke-width="2.2"/>
              <path d="m-1.8-22.8 4.5-.1.7 2.9 1 .6-.9.5-.4 1.4-3.4.1-1.5-2Z" fill="#bd8568"/>
              <path d="M-2.8-23.4q.6-4.3 3.3-4.2 2.6.1 3.2 4.1l1.2.7-8 .4Z" fill="#efc566" stroke="#605745" stroke-width=".8"/>
              <g id="worker-arm">
                <path d="m2.8-16.5 2.4 3.2 3.1-2.4" fill="none" stroke="#69868a" stroke-width="2.4"/>
                <path d="m8-15.4 1.3-1.9" fill="none" stroke="#d8a383" stroke-width="1.9"/>
              </g>
            </g>
            </g>
            <g clip-path="url(#waterline)">
              <g id="floating-ship">
                <image id="berthed-hull" href="icons/cargo-ship.svg" x="100" y="46" width="171" height="76.77551"/>
                <g id="deck-load">
                <g id="loaded-cargo"></g>
                <path id="hatch" fill="#20343b" stroke="#92a29a" stroke-width="1.1"/>
                <g clip-path="url(#hold-mouth)">
                  <g id="bottom-cargo"></g>
                  <g id="landed-cargo"></g>
                </g>
                <path id="hatch-lip" fill="none" stroke="#b3b8a2" stroke-width="1.1"/>
                </g>
              </g>
            </g>
            <path id="landing-ripple" d="M112 100.5q14 1.5 31 0m66 .6q25 .8 49-1" fill="none" stroke="#92b3a8" stroke-linecap="round" opacity="0"/>
            <g id="dock-rigging">
            <g id="trolley" fill="#caa36c" stroke="#485258" stroke-width="1"><path d="M-6 27h12v5H-6Z"/><circle cx="-4" cy="27.5" r="1.3"/><circle cx="4" cy="27.5" r="1.3"/></g>
            <path id="cables" fill="none" stroke="#9eaa9b" stroke-width="1"/>
            <g id="spreader"><path d="m-7 0 7-4 7 4" fill="none" stroke="#bbc2a9" stroke-width="1.1"/><path d="M-9 .7 9-.7" stroke="#e6c27b" stroke-width="2"/></g>
            <g id="live-cargo"></g>
            </g>
          </svg>
        </div>
    </div>`;
  const standby = template.content.firstElementChild;
  document.body.append(standby);
  const records = new WeakMap();
  let outcome = 'waiting';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const ns = 'http://www.w3.org/2000/svg';
  const byId = id => document.getElementById(id);
  const loadingDuration = 5100;
  let loadingStartedAt = null;
  let selected = 1;
  let frame = 0;
  let craneElapsed = 0;
  let cranePaused = false;
  let walkStartedAt = 0;
  let craneRow = null;
  const sceneLayer = standby.querySelector('.stack-scene');
  let preferences;
  let boatEnabled = true;
  let phase = 'idle';
  let leftAt = null;
  let voyageHost = null;
  let voyageWatch = null;
  let shoreFadeAt = 0;
  const deckLoad = byId('deck-load');
  let shoreOrigin = 394;
  let dockScale = 1;
  const normalBubble = byId('bubble-outline').getAttribute('d');
  function fitShore(row) {
    // The main list has a 20px gutter on phones. Narrow the land and mast
    // while keeping the hull, hook and worker at their ordinary size.
    dockScale = Math.min(1, Math.max(.25, (row.getBoundingClientRect().left - 2) / 52));
    shoreOrigin = 394 - (1 - dockScale) * 96;
    for (const id of ['shore', 'dock-rigging', 'worker-layer']) {
      byId(id).setAttribute('transform', `translate(${shoreOrigin} 0) scale(-1 1)`);
    }
    for (const id of ['quay', 'crane-structure']) byId(id).setAttribute('transform', `scale(${dockScale} 1)`);
    const armScale = (shoreOrigin - 133) / (261 * dockScale);
    byId('crane-arm').setAttribute('transform', `scale(${armScale} 1)`);
    position(byId('dock-worker'), 82 * dockScale, 85);
    position(byId('worker-call'), 6 * dockScale, -7);
    byId('bubble-outline').setAttribute('d', dockScale > .8 ? normalBubble :
      'M7 0h54q6 0 6 6v27.5q0 6-6 6H29l-5 11 0-11H7q-6 0-6-6V6q0-6 6-6Z');
  }

  function svg(name, attributes, parent) {
    const node = document.createElementNS(ns, name);
    for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
    parent.append(node);
    return node;
  }
  function position(node, x, y) {
    node.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)})`);
  }
  function range(t, from, to) {
    const p = Math.min(1, Math.max(0, (t - from) / (to - from)));
    return p * p * (3 - 2 * p);
  }
  function cargo(parent, index, active) {
    const g = svg('g', { color: active ? '#e5ac65' : '#89a4a0' }, parent);
    const artwork = svg('g', { transform: 'skewY(5)' }, g);
    svg('use', { href: '#freight' }, artwork);
    svg('text', { x: 8.8, y: 6.7, 'text-anchor': 'middle', transform: 'translate(17.6 0) scale(-1 1)' }, artwork).textContent = String(index + 1).padStart(2, '0');
    return g;
  }
  // Landing points on the level deck, measured at the top corner of each load.
  const slots = [{ x: 135, y: 62.5 }, { x: 155, y: 55.8 }, { x: 177, y: 60 }];
  function prepareCargo() {
    const pivot = outcome === 'failed' ? '219.7 96.67184' : '185.5 84.387755';
    byId('berthed-hull').setAttribute('transform', `rotate(4 ${pivot})`);
    const loaded = byId('loaded-cargo');
    loaded.replaceChildren();
    for (let i = 0; i < selected; i++) position(cargo(loaded, i, false), slots[i].x, slots[i].y);
    for (const id of ['live-cargo', 'bottom-cargo', 'landed-cargo', 'queued-cargo']) {
      const holder = byId(id);
      holder.replaceChildren();
      const freight = cargo(holder, selected, true);
      if (id === 'live-cargo' || id === 'queued-cargo') freight.setAttribute('transform', 'translate(18 0) scale(-1 1)');
    }
    const x = slots[selected].x;
    byId('hatch').setAttribute('d', `M${x-3} 84.2l4-3.6h23l-4 3.6Z`);
    byId('hold-edge').setAttribute('d', `M${x-3} 0h27v80.6l-4 3.6h-23Z`);
    byId('hatch-lip').setAttribute('d', `M${x-3} 84.2h23l4-3.6`);

  }

  function paintCrane(t, cycle = 0) {
    const call = cycle === 0 ? range(t, .003, .028) * (1 - range(t, .208, .245)) : 0;
    byId('worker-arm').setAttribute('transform', `rotate(${(-71 * call).toFixed(2)} 2.8 -16.5)`);
    const berth = slots[selected].x;
    const pickupX = 68 * dockScale, pickupY = 74, clearance = 40;
    const bottomY = 74, tier = outcome === 'waiting' ? 12.5 : 0, contact = .54;
    const deckTravel = range(t, .16, .37);
    const returnTravel = range(t, .69, .88);
    // Convert the ship's mirrored hold coordinate into the shore crane's
    // rightward travel coordinate. The hook remains over the center of the load.
    const landingX = shoreOrigin - (berth + 9);
    const carryX = pickupX + (landingX - pickupX) * deckTravel;
    const trolleyX = carryX - (landingX - pickupX) * returnTravel;
    const dip = 3.6 * range(t, contact, .595) - 3.9 * range(t, .595, .69)
      + .3 * range(t, .69, .77);
    const toDeck = range(t, .38, contact);
    const arrival = bottomY - tier + dip - 1;
    const lift = pickupY + (clearance - pickupY) * range(t, .018, .15);
    const carryY = lift + (arrival - clearance) * toDeck;
    const retract = range(t, .56, .68);
    const hook = carryY + (clearance - carryY) * retract
      + (pickupY - clearance) * range(t, .88, .985);
    const intoHold = tier * range(t, .635, .85);

    // Hand the load from the aerial layer to the moving deck at the same pose.
    // The hatch clips the lowest box as the two tiers descend together.
    const bottom = byId('bottom-cargo'), landed = byId('landed-cargo');
    const carried = byId('live-cargo'), queued = byId('queued-cargo');
    const paint = cycle % 2 ? '#cf946a' : '#e5ac65';
    const previous = cycle % 2 ? '#e5ac65' : '#cf946a';
    for (const holder of [carried, landed]) holder.firstElementChild.setAttribute('color', paint);
    for (const holder of [bottom, queued]) holder.firstElementChild.setAttribute('color', previous);
    bottom.style.visibility = queued.style.visibility = outcome === 'waiting' ? 'visible' : 'hidden';
    carried.style.visibility = t < contact ? 'visible' : 'hidden';
    landed.style.visibility = t < contact ? 'hidden' : 'visible';
    position(bottom, berth, bottomY + intoHold + 3 * range(t, .85, .9));
    position(landed, berth, bottomY - tier + intoHold);
    position(carried, carryX - 9, carryY + 1);
    position(queued, 18 + 41 * range(t, .31, .54), pickupY + 1);

    position(byId('floating-ship'), 0, boatEnabled ? dip : 0);
    const ripple = Math.sin(Math.PI * range(t, contact, .78));
    byId('landing-ripple').setAttribute('opacity', (.42 * ripple).toFixed(3));
    position(byId('trolley'), trolleyX, 0);
    position(byId('spreader'), trolleyX, hook);
    byId('cables').setAttribute('d', `M${trolleyX-3.4} 31V${hook-3} M${trolleyX+3.4} 31V${hook-3}`);
  }
  function schedule() {
    if (phase !== 'idle' && !frame) frame = requestAnimationFrame(render);
  }
  function releaseVoyage() {
    voyageWatch?.disconnect();
    voyageWatch = null;
    // Restore the deck before discarding the voyage that carried it.
    if (voyageHost) {
      byId('floating-ship').append(deckLoad);
      voyageHost.classList.remove('gha-ship-row');
      voyageHost.remove();
      voyageHost = null;
    }
  }
  function clearShore() {
    phase = 'idle';
    loadingStartedAt = null;
    leftAt = null;
    byId('harbor').style.removeProperty('opacity');
    craneRow?.classList.remove('crane-active', 'crane-departed', 'worker-leaving', 'worker-gone', 'worker-reacts');
    position(byId('dock-worker'), 82, 85);
    byId('dock-worker').removeAttribute('opacity');
    byId('worker-legs').setAttribute('d', 'm-2.7-9-.5 8.5m4-8.5 1.2 8.5');
    byId('worker-boots').setAttribute('d', 'M-5-.3h2.6m3.7 0h2.8');
  }
  function stopScene() {
    releaseVoyage();
    clearShore();
  }
  function sendWorkerHome() {
    if (phase !== 'sailing' || !preferences.animateDock || reduced.matches || document.hidden) return;
    phase = craneRow.classList.contains('worker-reacts') ? 'running' : 'walking';
    walkStartedAt = performance.now();
    craneRow.classList.add('worker-leaving');
    schedule();
  }
  function depart() {
    // This local-only host delegates departure, including water, sinking,
    // fade and cleanup, to the unmodified ordinary voyage renderer.
    const host = document.createElement('span');
    host.className = 'stack-voyage-host gha-ship-row';
    host.classList.toggle('gha-ship-failure', outcome === 'failed');
    host.setAttribute('aria-hidden', 'true');
    sceneLayer.append(host);
    voyageHost = host;
    host.dispatchEvent(new PointerEvent('pointerover', { bubbles: true, pointerType: 'mouse' }));
    const hull = host.querySelector('.gha-ship-hull');
    if (!hull) { stopScene(); return; }
    const deck = svg('svg', { viewBox: '100 46 171 76.77551', class: 'stack-deck-at-sea' }, hull);
    const pivot = outcome === 'failed' ? '219.7 96.67184' : '185.5 84.387755';
    const mount = svg('g', { transform: `rotate(-4 ${pivot})` }, deck);
    mount.append(deckLoad);
    phase = 'sailing';
    loadingStartedAt = null;
    craneRow.classList.add('crane-departed');
    voyageWatch = new MutationObserver(() => {
      if (host.querySelector(':scope > .gha-voyage')) {
        if (host.querySelector('.gha-submerging')) craneRow.classList.add('worker-reacts');
        return;
      }
      if (outcome === 'failed') sendWorkerHome();
      releaseVoyage();
      if (phase === 'sailing') clearShore();
    });
    if (outcome === 'ready') sendWorkerHome();
    voyageWatch.observe(host, { childList: true });
    if (outcome === 'failed' && preferences.animateDock) {
      voyageWatch.observe(hull.parentElement, { attributes: true, attributeFilter: ['class'] });
    }
  }
  function launch(row) {
    if (document.hidden || reduced.matches || !preferences) return;
    stopScene();
    if (!row) return;
    const pr = records.get(row);
    if (!pr?.name) return;
    craneRow = row;
    applyRowOptions(row, pr);
    boatEnabled = !row.classList.contains('boat-off');
    if (!boatEnabled && !preferences.animateDock && !preferences.animateLoading) return;
    fitShore(row);
    selected = pr.index;
    outcome = pr.outcome;
    craneRow.append(sceneLayer);
    prepareCargo();
    craneElapsed = 0;
    phase = 'loading';
    craneRow.classList.add('crane-active');
    paintCrane(0);
    if (!preferences.animateLoading) {
      phase = 'moored';
      if (boatEnabled && outcome !== 'waiting') depart();
      return;
    }
    if (!cranePaused) loadingStartedAt = performance.now();
    schedule();
  }
  function leaveScene() {
    if (voyageHost) {
      voyageHost.dispatchEvent(new PointerEvent('pointerleave', { pointerType: 'mouse' }));
    }
    if (phase === 'loading' || phase === 'moored') { leftAt = performance.now(); schedule(); }
  }
  function render(now) {
    frame = 0;
    if (reduced.matches || document.hidden) { suspend(); return; }
    if ((phase === 'loading' || phase === 'moored') && leftAt !== null) {
      const fade = Math.max(0, 1 - (now - leftAt) / 900);
      byId('harbor').style.opacity = fade;
      if (!fade) stopScene();
    }
    if (phase === 'walking' || phase === 'running') {
      const running = phase === 'running';
      const t = Math.min(1, (now - walkStartedAt) / (running ? 620 : 1450));
      const stride = Math.sin(t * Math.PI * (running ? 10 : 12));
      const foot = (running ? 4.5 : 2.8) * stride;
      const worker = byId('dock-worker');
      const lift = (running ? 2 : .7) * Math.abs(stride);
      const lean = running ? ' rotate(12)' : '';
      worker.setAttribute('transform', `translate(${82 * dockScale - (87 * dockScale + 5) * t} ${85 - lift}) scale(-1 1)${lean}`);
      if (running) byId('worker-arm').setAttribute('transform', `rotate(${-25 + 32 * stride} 2.8 -16.5)`);
      byId('worker-legs').setAttribute('d', `M-2.7 -9l${foot-.5} 8.5M1.3 -9l${1.2-foot} 8.5`);
      byId('worker-boots').setAttribute('d', `M${foot-5} -.3h2.6M${1.3-foot} -.3h2.8`);
      worker.setAttribute('opacity', (1 - range(t, .8, 1)).toFixed(3));
      if (t === 1) {
        phase = 'shore-fading';
        shoreFadeAt = now;
        craneRow.classList.add('worker-gone');
      }
    }
    if (phase === 'shore-fading') {
      const fade = 1 - range(now - shoreFadeAt, 0, 320);
      byId('harbor').style.opacity = fade;
      if (fade === 0) clearShore();
    }
    if (phase === 'loading' && loadingStartedAt !== null) {
      craneElapsed = Math.max(0, now - loadingStartedAt);
      const cycles = craneElapsed / loadingDuration;
      if (outcome !== 'waiting' && cycles >= .77 && leftAt === null) {
        paintCrane(.77);
        if (boatEnabled) depart();
        else {
          loadingStartedAt = null;
          phase = 'moored';
        }
      } else {
        paintCrane(cycles % 1, Math.floor(cycles));
      }
    }
    if (loadingStartedAt !== null || phase === 'walking' || phase === 'running' || phase === 'shore-fading' || (phase !== 'idle' && leftAt !== null)) schedule();
  }
  function suspend() {
    cancelAnimationFrame(frame);
    frame = 0;
    stopScene();
  }

  function applyRowOptions(row, pr) {
    const min = preferences.shipMinApprovals;
    const eligible = pr.approvals === undefined || (min > 0 && pr.approvals >= min);
    row.classList.toggle('boat-off', !eligible || !preferences.animateBoat);
    row.classList.toggle('dock-off', !preferences.animateDock);
    row.classList.toggle('loading-off', !preferences.animateLoading);
  }
  function bind(row, pr) {
    records.set(row, pr);
    if (preferences) applyRowOptions(row, pr);
    row.addEventListener('pointerenter', event => { if (event.pointerType !== 'touch') launch(row); });
    row.addEventListener('pointerleave', () => { if (craneRow === row) leaveScene(); });
  }
  function reset() {
    suspend();
    standby.append(sceneLayer);
    craneRow = null;
  }
  function setPaused(paused) {
    cranePaused = paused;
    if (paused) loadingStartedAt = null;
    else if (phase === 'loading') { loadingStartedAt = performance.now() - craneElapsed; schedule(); }
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) suspend(); });
  reduced.addEventListener('change', suspend);
  highlighterSettings.subscribe(next => {
    const keys = [...highlighterSettings.animationKeys, 'shipMinApprovals'];
    if (keys.every(key => next[key] === preferences?.[key])) return;
    preferences = next;
    suspend();
    const hovered = [...document.querySelectorAll(':hover')].find(row => records.has(row));
    if (hovered) launch(hovered);
  });
  return { bind, launch, reset, setPaused };
}
