(() => {
  'use strict';

  // These three fictional PRs are linked by their declared base, in dependency order.
  const savedViews = [
    { id: 410, base: 'main', title: 'Define the saved-view schema', total: 8 },
    { id: 411, base: '#410', title: 'Expose saved views through the API', total: 12 },
    { id: 412, base: '#411', title: 'Add saved views to the filter menu', total: 10 },
  ];
  // Each pair describes that member's review and checks, in base-chain order.
  const scenarios = {
    ready: [['Approved', 'passed'], ['Approved', 'passed'], ['Approved', 'passed']],
    failed: [['Approved', 'failed'], ['Approved', 'passed'], ['Approved', 'passed']],
    waiting: [['Approved', 'passed'], ['Approved', 'passed'], ['Review requested', 'pending']],
  };
  const auditExport = [
    { id: 417, base: 'main', title: 'Add the audit export job', total: 14 },
    { id: 418, base: '#417', title: 'Stream audit events to CSV', total: 9 },
  ];
  const standalone = [
    { id: 419, base: 'main', title: 'Clarify the workspace invitation email', total: 6, review: 'Review requested', checkState: 'passed' },
    { id: 409, base: 'main', title: 'Keep keyboard focus on the active filter', total: 11, review: 'Approved', checkState: 'passed' },
  ];
  const records = new Map();
  const byId = id => document.getElementById(id);
  const scene = createStackScene();
  let preferences;
  let paused = false;
  const prSymbol = '<svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="4" cy="3" r="1.6"/><circle cx="4" cy="13" r="1.6"/><circle cx="12" cy="13" r="1.6"/><path d="M4 5v6M12 11V7c0-2-1.3-3-3.5-3H8m2-2L8 4l2 2"/></svg>';
  function stackRecords(name, members, states) {
    const list = members.map((pr, index) => {
      const [review, checkState] = states[index];
      return { ...pr, review, checkState, index, name, size: members.length };
    });
    const result = list.some(pr => pr.checkState === 'failed') ? 'failed'
      : list.every(pr => pr.review === 'Approved' && pr.checkState === 'passed') ? 'ready' : 'waiting';
    return list.map(pr => ({ ...pr, outcome: result }));
  }
  function applyPreferences(row, pr) {
    row.classList.toggle('gha-ship-row', !pr.name && preferences.animateBoat &&
      pr.review === 'Approved' && pr.checkState === 'passed');
  }
  function renderRow(pr) {
    const item = document.createElement('li');
    if (pr.name) {
      item.className = 'pr-stack';
      item.append(createStackCards());
    }
    const row = document.createElement('article');
    row.className = 'pr-row';
    row.id = 'pr-' + pr.id;
    row.setAttribute('aria-labelledby', 'title-' + pr.id);
    row.classList.toggle('gha-approved-row', pr.review === 'Approved');
    row.classList.toggle('gha-checks-not-passing', pr.review === 'Approved' && pr.checkState !== 'passed');
    const checks = pr.checkState === 'passed' ? `${pr.total}/${pr.total} checks passing`
      : pr.checkState === 'failed' ? '1 failed check' : '2 checks pending';
    const association = pr.name ? `<span>${pr.name}<span class="visually-hidden">, PR ${pr.index + 1} of ${pr.size}</span></span>` : '';
    row.innerHTML = `<div class="summary">${prSymbol}<h3 id="title-${pr.id}">${pr.title}</h3>
      <p class="meta"><span>#${pr.id}</span>${association}<span>Base ${pr.base}</span><span>${pr.review}</span>
      <span class="status ${pr.checkState}"><i aria-hidden="true"></i>${checks}</span></p></div>`;
    if (pr.name) {
      row.dataset.variant = 'crane';
      scene.bind(row, pr);
    }
    if (preferences) applyPreferences(row, pr);
    item.append(row);
    records.set(row, pr);
    return item;
  }
  function renderList() {
    scene.reset();
    records.clear();
    const rows = [
      ...standalone,
      ...stackRecords('Audit export', auditExport, [['Approved', 'failed'], ['Approved', 'passed']]),
      ...stackRecords('Saved views', savedViews, scenarios[byId('scenario').value]),
    ].sort((a, b) => b.id - a.id);
    byId('pr-list').replaceChildren(...rows.map(renderRow));
    const replay = byId('replay-row');
    const chosen = replay.value || '411';
    replay.replaceChildren(...rows.filter(pr => pr.name).map(pr => new Option(`#${pr.id} · ${pr.title}`, pr.id)));
    replay.value = chosen;
    byId('list-title').textContent = `${rows.length} open pull requests`;
  }
  function pauseButton() {
    byId('pause-crane').textContent = paused ? 'Resume loading' : 'Pause loading';
  }
  byId('pause-crane').addEventListener('click', () => {
    paused = !paused;
    scene.setPaused(paused);
    pauseButton();
  });
  byId('scenario').addEventListener('change', renderList);
  byId('replay').addEventListener('click', () => {
    paused = false;
    scene.setPaused(false);
    pauseButton();
    const row = byId('pr-' + byId('replay-row').value);
    row.scrollIntoView({ block: 'nearest' });
    scene.launch(row);
  });
  for (const key of highlighterSettings.animationKeys) {
    byId(key).addEventListener('change', event => highlighterSettings.write(key, event.target.checked));
  }
  byId('reset-animations').addEventListener('click', highlighterSettings.resetAnimations);
  renderList();
  highlighterSettings.subscribe(next => {
    const changed = highlighterSettings.animationKeys.some(key => next[key] !== preferences?.[key]);
    if (!changed) return;
    preferences = next;
    for (const key of highlighterSettings.animationKeys) byId(key).checked = preferences[key];
    document.querySelector('.animation-settings fieldset').disabled = false;
    for (const [row, pr] of records) applyPreferences(row, pr);
    byId('pause-crane').disabled = !preferences.animateLoading;
  });
})();
