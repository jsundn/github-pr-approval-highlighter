const { test } = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const source = fs.readFileSync('settings.js', 'utf8') + '\nhighlighterSettings';

test('extension reads preserve newer sync events and reset only animation keys', () => {
  let load, change, written, removed, state;
  const sync = {
    get: (_, callback) => { load = callback; },
    set: values => { written = values; },
    remove: keys => { removed = keys; },
  };
  const chrome = { storage: { sync, onChanged: { addListener: fn => { change = fn; } } } };
  const settings = vm.runInNewContext(source, { chrome });
  settings.subscribe(value => { state = value; });
  change({ animateBoat: { newValue: false } }, 'sync');
  load({ animateBoat: true, shipMinApprovals: 3 });
  assert.equal(state.animateBoat, false);
  assert.equal(state.animateDock, true);
  settings.write('animateLoading', false);
  assert.equal(written.animateLoading, false);
  change({ animateLoading: { newValue: false } }, 'sync');
  assert.equal(state.animateLoading, false);
  settings.resetAnimations();
  assert.deepEqual(Array.from(removed), ['animateBoat', 'animateDock', 'animateLoading']);
  change({ animateBoat: {}, animateLoading: {} }, 'sync');
  assert.equal(state.animateBoat, true);
  assert.equal(state.animateLoading, true);
  assert.equal(state.shipMinApprovals, 3);
});

test('standalone settings survive reload and react to storage changes and clear', () => {
  const entries = new Map();
  let onStorage, state;
  const env = {
    localStorage: {
      getItem: key => entries.get(key) ?? null,
      setItem: (key, value) => entries.set(key, value),
      removeItem: key => entries.delete(key),
    },
    window: { addEventListener: (_, fn) => { onStorage = fn; } },
  };
  const first = vm.runInNewContext(source, env);
  first.write('animateDock', false);
  const reopened = vm.runInNewContext(source, { ...env });
  reopened.subscribe(value => { state = value; });
  assert.equal(state.animateDock, false);
  assert.equal(state.animateLoading, true);
  entries.set('pr-highlighter.animateBoat', 'false');
  onStorage({ key: 'pr-highlighter.animateBoat' });
  assert.equal(state.animateBoat, false);
  entries.clear(); onStorage({ key: null });
  assert.equal(state.animateBoat, true);
  assert.equal(state.animateDock, true);
});
