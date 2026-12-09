const { test } = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');

function setup() {
  const classes = new Set();
  const row = {
    id: "issue_1", badges: [],
    querySelector: () => null,
    querySelectorAll: () => row.badges,
    classList: {
      contains: name => classes.has(name),
      toggle: (name, enabled) => enabled ? classes.add(name) : classes.delete(name),
    },
  };
  const descriptions = {};
  const listeners = {};
  const queue = [];
  let observeOptions, changed, observerCallback;
  const document = {
    body: {}, querySelectorAll: () => [row], getElementById: id => descriptions[id] || null,
    addEventListener: (event, fn) => { listeners[event] = fn; },
  };
  const window = { location: { pathname: '/owner/repo/pulls' }, addEventListener: (event, fn) => { listeners[event] = fn; } };
  const chrome = { storage: { sync: { get: (defaults, cb) => cb(defaults) }, onChanged: { addListener: fn => { changed = fn; } } } };
  class MutationObserver {
    constructor(fn) { observerCallback = fn; }
    observe(_, options) { observeOptions = options; }
  }
  vm.runInNewContext(fs.readFileSync('content.js', 'utf8'), { document, window, chrome, MutationObserver, setTimeout: fn => queue.push(fn) });
  const flush = () => { while (queue.length) queue.shift()(); };
  const badge = (label, text) => ({ getAttribute: name => name === 'aria-label' ? label : null, textContent: text });
  return { row, classes, window, listeners, flush, badge, descriptions, mutate: () => observerCallback(), change: (...args) => changed(...args), observeOptions };
}

test('reconciles approval and draft state as GitHub changes rows', () => {
  const s = setup();
  s.row.badges = [s.badge('2 review approvals', 'Approved'), s.badge('Draft', '')];
  s.flush();
  assert.deepEqual([...s.classes].sort(), ['gha-approved-row', 'gha-draft-row']);
  s.row.badges = [s.badge('1 review approval', 'Approved')];
  s.mutate(); s.flush();
  assert.deepEqual([...s.classes].sort(), ['gha-approved-row', 'gha-checks-not-passing']);
  s.row.badges = []; s.mutate(); s.flush();
  assert.equal(s.classes.size, 0);
  assert.equal(s.observeOptions.characterData, true);
  assert.ok(s.observeOptions.attributeFilter.includes('aria-label'));
});

test('settings, reset and navigation remove and restore highlights', () => {
  const s = setup();
  s.row.badges = [s.badge('1 review approval', 'Approved')]; s.flush();
  s.change({ highlightApproved: { newValue: false } }, 'sync'); s.flush();
  assert.equal(s.classes.size, 0);
  s.change({ highlightApproved: { newValue: undefined } }, 'sync'); s.flush();
  assert.ok(s.classes.has('gha-approved-row'));
  s.window.location.pathname = '/owner/repo/issues'; s.listeners['turbo:load'](); s.flush();
  assert.equal(s.classes.size, 0);
});

test('recognizes draft icons in the newer PR list', () => {
  const s = setup();
  s.row.id = '_list-view-node_1';
  s.row.querySelector = () => ({ href: '/owner/repo/pull/42' });
  s.row.badges = [s.badge('Draft pull request', '')];
  s.flush();
  assert.ok(s.classes.has('gha-draft-row'));
  s.row.querySelector = () => null;
  s.classes.clear(); s.mutate(); s.flush();
  assert.equal(s.classes.size, 0);
});


test('reads GitHub’s modern review badge and described approval count', () => {
  const s = setup();
  s.row.id = '_list-view-node_1';
  s.row.querySelector = () => ({ href: '/owner/repo/pull/42' });
  s.descriptions.review = { textContent: '2 review approvals' };
  s.row.badges = [{ textContent: 'Approved', getAttribute: name => ({ 'aria-label': 'Filter by review: Approved', 'aria-describedby': 'review' })[name] || null }];
  s.flush();
  assert.ok(s.classes.has('gha-approved-row'));
});

test('shows the boat only when the configured approval count is met', () => {
  const s = setup();
  s.row.badges = [s.badge('1 review approval', 'Approved')];
  s.flush();
  assert.equal(s.classes.has('gha-ship-row'), false);
  s.change({ shipMinApprovals: { newValue: 2 } }, 'sync'); s.flush();
  assert.equal(s.classes.has('gha-ship-row'), false);
  s.row.badges = [s.badge('2 review approvals', 'Approved'), s.badge('19/19 checks passing', '19/19')]; s.mutate(); s.flush();
  assert.ok(s.classes.has('gha-ship-row'));
  s.row.badges.push(s.badge('Draft pull request', '')); s.mutate(); s.flush();
  assert.equal(s.classes.has('gha-ship-row'), false);
  s.change({ highlightDraft: { newValue: false } }, 'sync'); s.flush();
  assert.equal(s.classes.has('gha-ship-row'), false);
  s.row.badges = [s.badge('approval', 'Approved')]; s.mutate(); s.flush();
  assert.equal(s.classes.has('gha-ship-row'), false);
});


test('requires all checks to be passing and responds to check state changes', () => {
  const s = setup();
  const approved = s.badge('2 review approvals', 'Approved');
  s.change({ shipMinApprovals: { newValue: 2 } }, 'sync');
  for (const label of ['18/19 checks passing', '1/19 checks failing', 'Checks pending', '0/0 checks passing', '']) {
    s.row.badges = [approved, s.badge(label, '')]; s.mutate(); s.flush();
    assert.equal(s.classes.has('gha-ship-row'), false, label);
    assert.equal(s.classes.has('gha-checks-not-passing'), true, label);
  }
  s.row.badges = [approved, s.badge('19/19 checks passing', '')]; s.mutate(); s.flush();
  assert.equal(s.classes.has('gha-ship-row'), true);
  assert.equal(s.classes.has('gha-checks-not-passing'), false);
  s.row.badges = [approved, s.badge('18/19 checks passing', '')]; s.mutate(); s.flush();
  assert.equal(s.classes.has('gha-ship-row'), false);
});


test('enables the boat by default with one approval and respects an explicit off setting', () => {
  const s = setup();
  s.row.badges = [s.badge('1 review approval', 'Approved'), s.badge('19/19 checks passing', '19/19')];
  s.flush();
  assert.equal(s.classes.has('gha-ship-row'), true);
  s.change({ shipMinApprovals: { newValue: 0 } }, 'sync'); s.flush();
  assert.equal(s.classes.has('gha-ship-row'), false);
  s.change({ shipMinApprovals: { newValue: undefined } }, 'sync'); s.flush();
  assert.equal(s.classes.has('gha-ship-row'), true);
});
