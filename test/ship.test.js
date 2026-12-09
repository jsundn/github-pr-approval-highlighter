const { test } = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');

function setup() {
  let now = 0, nextFrame, nextId = 0;
  const listeners = {}, rowListeners = {};
  const ctx = { createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }), putImageData() {} };
  function element(tag) {
    return { tag, style: {}, isConnected: true, clientWidth: 1000, children: [],
      append(child) { this.children.push(child); },
      remove() { this.isConnected = false; },
      setAttribute() {}, getContext: () => ctx };
  }
  const row = { classList: { contains: () => true }, contains: () => false,
    append(el) { this.overlay = el; },
    addEventListener(name, fn) { rowListeners[name] = fn; },
    removeEventListener(name) { delete rowListeners[name]; } };
  const document = { documentElement: { style: { setProperty() {} } },
    createElement: element, addEventListener: (name, fn) => { listeners[name] = fn; } };
  const context = { document, window: { matchMedia: () => ({ matches: false, addEventListener() {} }) },
    performance: { now: () => now }, requestAnimationFrame: fn => { nextFrame = fn; return ++nextId; },
    cancelAnimationFrame() {}, Float32Array, Uint8ClampedArray, Math };
  vm.runInNewContext(fs.readFileSync('ship.js', 'utf8'), context);
  return { row, enter() { listeners.pointerover({ pointerType: 'mouse', target: { closest: () => row }, relatedTarget: null }); },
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
