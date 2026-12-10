const { test } = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');

function setup(failed = false, location = { hostname: 'example.test', pathname: '/' }) {
  let now = 0, nextFrame, nextId = 0;
  const listeners = {}, rowListeners = {}, windowListeners = {};
  const ctx = { createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }), putImageData() {} };
  function element(tag) {
    return { tag, style: {}, isConnected: true, clientWidth: 1000, children: [],
      append(child) { this.children.push(child); },
      remove() { this.isConnected = false; },
      setAttribute() {}, getContext: () => ctx };
  }
  const properties = new Map();
  const row = { style: { setProperty: (name, value) => properties.set(name, value),
    removeProperty: name => properties.delete(name), getPropertyValue: name => properties.get(name) || '' },
    classList: { contains: name => name === 'gha-ship-row' || (failed && name === 'gha-ship-failure') }, contains: () => false,
    append(el) { this.overlay = el; },
    addEventListener(name, fn) { rowListeners[name] = fn; },
    removeEventListener(name) { delete rowListeners[name]; } };
  const document = { documentElement: { style: { setProperty() {} } },
    createElement: element, addEventListener: (name, fn) => { listeners[name] = fn; },
    removeEventListener: name => { delete listeners[name]; } };
  const context = { document, window: { location, addEventListener: (name, fn) => { windowListeners[name] = fn; }, matchMedia: () => ({ matches: false, addEventListener() {} }) },
    performance: { now: () => now }, requestAnimationFrame: fn => { nextFrame = fn; return ++nextId; },
    cancelAnimationFrame() {}, Float32Array, Uint8ClampedArray, Math };
  vm.runInNewContext(fs.readFileSync('ship.js', 'utf8'), context);
  return { row, listeners, windowListeners, location, enter() { listeners.pointerover({ pointerType: 'mouse', target: { closest: () => row }, relatedTarget: null }); },
    leave() { rowListeners.pointerleave(); }, step(ms) { now = ms; const fn = nextFrame; nextFrame = null; if (fn) fn(ms); } };
}

test('starts only on hover, continues right and fades after leaving', () => {
  const s = setup();
  assert.equal(s.row.overlay, undefined);
  s.enter(); s.step(1000);
  const overlay = s.row.overlay, vessel = overlay.children[0];
  const before = parseFloat(vessel.style.transform.match(/\(([-.\d]+)/)[1]);
  s.leave(); s.step(1450);
  const after = parseFloat(vessel.style.transform.match(/\(([-.\d]+)/)[1]);
  assert.ok(after > before);
  assert.ok(Number(overlay.style.opacity) > 0 && Number(overlay.style.opacity) < 1);
  s.step(1901);
  assert.equal(overlay.isConnected, false);
});

test('finishes and removes the ship after sailing past the right edge', () => {
  const s = setup(); s.enter();
  const overlay = s.row.overlay;
  for (let time = 100; time <= 16000 && overlay.isConnected; time += 100) s.step(time);
  assert.equal(overlay.isConnected, false);
});

test('failed checks sail for half a second, then tip the bow below a fixed surface', () => {
  const s = setup(true); s.enter();
  const overlay = s.row.overlay, vessel = overlay.children[0];
  const layer = vessel.children.find(child => child.className === 'gha-ship-hull-layer');
  const hull = layer.children[0];
  s.step(499); assert.equal(hull.style.transform, undefined);
  s.step(500); assert.equal(hull.style.transform, undefined);
  s.step(1300);
  assert.match(layer.className, /gha-submerging/);
  const mid = /translateY\(([\d.]+)px\) rotate\(([-.\d]+)deg\)/.exec(hull.style.transform);
  assert.ok(Number(mid[1]) > 0 && Number(mid[2]) < 0);
  assert.match(vessel.style.transform, /scaleX\(-1\)/);
  s.step(2700); assert.match(hull.style.transform, /translateY\(64px\)/);
  s.step(3450); assert.equal(overlay.isConnected, false);
});

test('paints the surface behind the ship and clears it when the voyage ends', () => {
  const s = setup();
  assert.equal(s.row.style.getPropertyValue('--gha-swell-a'), '');
  s.enter(); s.step(700);
  const a = s.row.style.getPropertyValue('--gha-swell-a');
  assert.match(a, /radial-gradient/);
  s.step(1400);
  assert.notEqual(s.row.style.getPropertyValue('--gha-swell-a'), a);
  assert.match(s.row.style.getPropertyValue('--gha-swell-b'), /radial-gradient/);
  s.leave(); s.step(2400);
  assert.equal(s.row.style.getPropertyValue('--gha-swell-a'), '');
  assert.equal(s.row.style.getPropertyValue('--gha-swell-b'), '');
});


test('enables ship hover only on GitHub /pulls routes, including SPA navigation', () => {
  const s = setup(false, { hostname: 'github.com', pathname: '/owner/repo/issues' });
  assert.equal(s.listeners.pointerover, undefined);
  s.location.pathname = '/owner/repo/pulls';
  s.listeners['turbo:load']();
  assert.equal(typeof s.listeners.pointerover, 'function');
  s.enter();
  const overlay = s.row.overlay;
  s.location.pathname = '/owner/repo/issues';
  s.listeners['turbo:load']();
  assert.equal(s.listeners.pointerover, undefined);
  assert.equal(overlay.isConnected, false);
});
