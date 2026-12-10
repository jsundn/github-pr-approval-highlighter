const { test } = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');

function setup(location = { hostname: 'github.com', pathname: '/owner/repo/pulls' }) {
  const classes = new Set();
  let rowScans = 0, documentScans = 0;
  const row = {
    nodeType: 1, id: "issue_1", badges: [],
    closest: selector => selector === '[id^="issue_"], li' ? row : null,
    querySelector: () => null,
    querySelectorAll: () => { rowScans++; return row.badges; },
    classList: {
      contains: name => classes.has(name),
      toggle: (name, enabled) => enabled ? classes.add(name) : classes.delete(name),
    },
  };
  const descriptions = {};
  const listeners = {};
  const queue = [];
  let observeOptions, observedTarget, changed, observerCallback, observeCount = 0, disconnectCount = 0;
  const document = {
    body: {}, documentElement: {}, querySelectorAll: () => { documentScans++; return [row]; }, getElementById: id => descriptions[id] || null,
    addEventListener: (event, fn) => { listeners[event] = fn; },
  };
  const window = { location, addEventListener: (event, fn) => { listeners[event] = fn; } };
  const chrome = { storage: { sync: { get: (defaults, cb) => cb(defaults) }, onChanged: { addListener: fn => { changed = fn; } } } };
  class MutationObserver {
    constructor(fn) { observerCallback = fn; }
    observe(target, options) { observedTarget = target; observeOptions = options; observeCount++; }
    disconnect() { disconnectCount++; }
  }
  vm.runInNewContext(fs.readFileSync('content.js', 'utf8'), { document, window, chrome, MutationObserver, setTimeout: fn => queue.push(fn) });
  const flush = () => { while (queue.length) queue.shift()(); };
  const badge = (label, text) => ({ nodeType: 1, closest: selector => selector === '[id^="issue_"], li' ? row : null, getAttribute: name => name === 'aria-label' ? label : null, textContent: text });
  return { row, classes, window, listeners, flush, badge, descriptions, mutate: (records = [{ type: 'childList', target: row, addedNodes: [], removedNodes: [] }]) => observerCallback(records), change: (...args) => changed(...args), scans: () => ({ row: rowScans, document: documentScans }), observerCounts: () => ({ observe: observeCount, disconnect: disconnectCount }), observedTarget: () => observedTarget, document, observeOptions };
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
  s.mutate(); s.flush();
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
  for (const label of ['18/19 checks passing', 'Checks pending', '0/0 checks passing', '']) {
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

test('uses the check badge color to distinguish a red tally from an amber one', () => {
  const s = setup();
  const approved = s.badge('2 review approvals', 'Approved');
  let color = 'var(--bgColor-attention-emphasis, var(--color-scale-yellow-4))';
  const check = {
    nodeType: 1, closest: selector => selector === '[id^="issue_"], li' ? s.row : null,
    getAttribute: name => ({ 'aria-label': '11/12 checks passing', 'data-testid': 'checks-status-badge-button' })[name],
    style: { getPropertyValue: name => name === '--checks-icon-color' ? color : '' },
    matches: selector => selector === '[data-testid="checks-status-badge-button"]',
  };
  s.row.badges = [approved, check]; s.flush();
  assert.equal(s.classes.has('gha-ship-row'), false);
  assert.ok(s.observeOptions.attributeFilter.includes('style'));
  color = 'var(--bgColor-danger-emphasis, var(--color-scale-red-5))';
  s.mutate([{ attributeName: 'style', target: check }]); s.flush();
  assert.deepEqual([...s.classes].sort(), ['gha-approved-row', 'gha-checks-not-passing', 'gha-ship-failure', 'gha-ship-row']);
  color = '';
  s.mutate([{ attributeName: 'style', target: check }]); s.flush();
  assert.equal(s.classes.has('gha-ship-row'), false);
  assert.equal(s.classes.has('gha-ship-failure'), false);
});

test('explicit failures sink only approved non-draft rows meeting the threshold', () => {
  const s = setup();
  const approved = s.badge('2 review approvals', 'Approved');
  const failure = s.badge('1/12 checks failing', '');
  s.row.badges = [failure]; s.flush();
  assert.equal(s.classes.has('gha-ship-row'), false);
  s.row.badges.unshift(approved); s.mutate(); s.flush();
  assert.ok(s.classes.has('gha-ship-failure'));
  s.change({ shipMinApprovals: { newValue: 3 } }, 'sync'); s.flush();
  assert.equal(s.classes.has('gha-ship-row'), false);
  s.change({ shipMinApprovals: { newValue: 0 } }, 'sync'); s.flush();
  assert.equal(s.classes.has('gha-ship-failure'), false);
  s.change({ shipMinApprovals: { newValue: 2 } }, 'sync'); s.flush();
  s.row.badges.push(s.badge('Draft pull request', '')); s.mutate(); s.flush();
  assert.equal(s.classes.has('gha-ship-failure'), false);
  s.row.badges = [approved, s.badge('0/12 checks failing', '')]; s.mutate(); s.flush();
  assert.equal(s.classes.has('gha-ship-row'), false);
  s.row.badges = [approved, s.badge('12/12 checks passing', '')]; s.mutate(); s.flush();
  assert.ok(s.classes.has('gha-ship-row'));
  assert.equal(s.classes.has('gha-ship-failure'), false);
});

test('boat preferences preserve approvals, failure stripes and the saved minimum', () => {
  const s = setup();
  const approvals = s.badge('2 review approvals', 'Approved');
  s.row.badges = [approvals, s.badge('1 failed check', '')];
  s.change({ shipMinApprovals: { newValue: 2 }, animateBoat: { newValue: false } }, 'sync');
  s.flush();
  assert.deepEqual([...s.classes].sort(), ['gha-approved-row', 'gha-checks-not-passing']);
  s.change({ animateDock: { newValue: false }, animateLoading: { newValue: false } }, 'sync');
  s.change({ animateBoat: {} }, 'sync'); s.flush();
  assert.ok(s.classes.has('gha-ship-row'));
  assert.ok(s.classes.has('gha-ship-failure'));
  s.row.badges = [s.badge('1 review approval', 'Approved'), s.badge('1/1 checks passing', '')];
  s.mutate(); s.flush();
  assert.equal(s.classes.has('gha-ship-row'), false);
});


test('ignores unrelated DOM changes and only scans the changed PR row', () => {
  const s = setup(); s.row.badges = [s.badge('1 review approval', 'Approved')]; s.flush();
  const baseline = s.scans();
  const unrelated = { nodeType: 1, closest: () => null };
  for (let i = 0; i < 30; i++) s.mutate([{ type: 'attributes', attributeName: 'class', target: unrelated }]);
  s.flush();
  assert.deepEqual(s.scans(), baseline);
  s.mutate([{ type: 'attributes', attributeName: 'aria-label', target: s.row.badges[0] }]);
  s.flush();
  assert.equal(s.scans().document, baseline.document);
  assert.equal(s.scans().row, baseline.row + 1);
});

test('does no mutation work on other GitHub routes', () => {
  const s = setup(); s.flush();
  s.window.location.pathname = '/owner/repo/issues';
  s.listeners['turbo:load'](); s.flush();
  const baseline = s.scans();
  for (let i = 0; i < 30; i++) s.mutate([{ type: 'childList', target: s.row, addedNodes: [] }]);
  s.flush();
  assert.deepEqual(s.scans(), baseline);
});

test('scans when GitHub inserts or replaces a list after navigation', () => {
  const s = setup(); s.flush();
  const baseline = s.scans();
  const container = { nodeType: 1, closest: () => null };
  const newList = { nodeType: 1, matches: () => false, querySelector: () => ({}) };
  s.mutate([{ type: 'childList', target: container, addedNodes: [newList] }]); s.flush();
  assert.equal(s.scans().document, baseline.document + 1);
});

test('refreshes when an approval tooltip outside the PR row changes', () => {
  const s = setup(); s.flush();
  const baseline = s.scans();
  const tooltip = { nodeType: 1, closest: selector => selector === '[role="tooltip"]' ? tooltip : null };
  s.mutate([{ type: 'childList', target: tooltip, addedNodes: [] }]); s.flush();
  assert.equal(s.scans().document, baseline.document + 1);
});


test('disconnects off /pulls and reconnects on GitHub PR navigation', () => {
  const s = setup(); s.flush();
  assert.deepEqual(s.observerCounts(), { observe: 1, disconnect: 0 });
  s.window.location.pathname = '/owner/repo/issues';
  s.listeners['turbo:load'](); s.flush();
  assert.deepEqual(s.observerCounts(), { observe: 1, disconnect: 1 });
  const baseline = s.scans();
  s.change({ highlightDraft: { newValue: false } }, 'sync'); s.flush();
  assert.deepEqual(s.scans(), baseline);
  s.window.location.pathname = '/owner/repo/pulls';
  s.listeners['turbo:load'](); s.flush();
  assert.deepEqual(s.observerCounts(), { observe: 2, disconnect: 1 });
  assert.equal(s.scans().document, baseline.document + 1);
});

test('refreshes for external tooltips mounted or removed by a portal', () => {
  const s = setup(); s.flush();
  const baseline = s.scans();
  const portal = { nodeType: 1, closest: () => null };
  const tooltip = { nodeType: 1, matches: selector => selector === '[role="tooltip"]', querySelector: () => null };
  s.mutate([{ type: 'childList', target: portal, addedNodes: [tooltip], removedNodes: [] }]); s.flush();
  assert.equal(s.scans().document, baseline.document + 1);
  s.mutate([{ type: 'childList', target: portal, addedNodes: [], removedNodes: [tooltip] }]); s.flush();
  assert.equal(s.scans().document, baseline.document + 2);
});


test('does not observe or scan GitHub pages outside /pulls on initial load', () => {
  const s = setup({ hostname: 'github.com', pathname: '/owner/repo/issues' }); s.flush();
  assert.deepEqual(s.observerCounts(), { observe: 0, disconnect: 0 });
  assert.deepEqual(s.scans(), { row: 0, document: 0 });
  s.window.location.pathname = '/'; s.listeners['turbo:load'](); s.flush();
  assert.deepEqual(s.observerCounts(), { observe: 0, disconnect: 0 });
  assert.deepEqual(s.scans(), { row: 0, document: 0 });
});


test('keeps observing after GitHub replaces the body on list navigation', () => {
  const s = setup(); s.flush();
  assert.equal(s.observedTarget(), s.document.documentElement);
  s.document.body = {};
  s.listeners['turbo:load'](); s.flush();
  assert.deepEqual(s.observerCounts(), { observe: 1, disconnect: 0 });
  const baseline = s.scans();
  s.mutate(); s.flush();
  assert.equal(s.scans().row, baseline.row + 1);
});
