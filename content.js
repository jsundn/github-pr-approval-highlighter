// GitHub PR Approval Highlighter
(function () {
  'use strict';

  const DEFAULT_SETTINGS = { highlightApproved: true, highlightDraft: true, shipMinApprovals: 1, animateBoat: true };
  let settings = { ...DEFAULT_SETTINGS };
  let scheduled = false;

  function run() {
    const isList = /^\/[^/]+\/[^/]+\/pulls\/?$/.test(window.location.pathname) || window.location.pathname === '/';
    document.querySelectorAll('[id^="issue_"], li').forEach(row => {
      // GitHub's newer list uses list items with a PR title link.
      if (!row.id.startsWith('issue_') && !row.querySelector('a[data-testid="listitem-title-link"][href*="/pull/"]')) return;
      const badges = Array.from(row.querySelectorAll('.tooltipped, [aria-label]'));
      const approval = badges.find(el => {
        const label = (el.getAttribute('aria-label') || '').toLowerCase();
        const text = (el.textContent || '').toLowerCase();
        return (label.includes('approval') && text.includes('approved')) ||
          (label === 'filter by review: approved' && text.includes('approved'));
      });
      const description = approval && (approval.getAttribute('aria-describedby') || '').split(/\s+/)
        .map(id => document.getElementById(id)?.textContent || '').join(' ');
      const countText = approval && ((approval.getAttribute('aria-label') || '') + ' ' + description);
      const match = countText && countText.match(/\b(\d+)\s+review\s+approvals?/i);
      const approved = isList && settings.highlightApproved && Boolean(approval);
      const draft = badges.some(el =>
        /\bdraft\b/i.test(el.getAttribute('aria-label') || '')
      );
      // Avoid changing attributes when the state is already correct: our observer
      // also watches GitHub's attribute changes.
      setClass(row, 'gha-approved-row', approved);
      setClass(row, 'gha-draft-row', isList && settings.highlightDraft && draft);
      const threshold = Number(settings.shipMinApprovals);
      const checks = checkStatus(badges);
      const eligible = settings.animateBoat && approved && !draft && Number.isInteger(threshold) && threshold > 0
        && Boolean(match) && Number(match[1]) >= threshold;
      setClass(row, 'gha-checks-not-passing', approved && !draft && checks !== 'passed');
      setClass(row, 'gha-ship-failure', eligible && checks === 'failed');
      setClass(row, 'gha-ship-row', eligible && checks !== 'unknown');
    });
  }

  function checkStatus(badges) {
    let passed = false;
    for (const badge of badges) {
      const label = (badge.getAttribute('aria-label') || '').trim();
      const failures = label.match(/^(\d+)(?:\s*(?:\/|of)\s*\d+)?\s+(?:checks? (?:(?:has |have )?failed|failing)|(?:failed|failing) checks?)\b/i);
      if ((failures && Number(failures[1]) > 0) || /^(?:(?:all|some) )?checks? (?:failed|failing|have failed|were not successful)[.!]?$/i.test(label)) {
        return 'failed';
      }

      // GitHub uses the same passing-count label on amber and red badges.
      // Only the check indicator's own semantic color identifies a red tally.
      if (badge.getAttribute('data-testid') === 'checks-status-badge-button') {
        const color = badge.style.getPropertyValue('--checks-icon-color');
        if (/--(?:bgColor-danger-emphasis|color-danger-(?:emphasis|fg)|color-scale-red-\d+)\b/i.test(color)) return 'failed';
        if (/--(?:bgColor-attention-emphasis|color-attention-emphasis|color-scale-yellow-\d+)\b/i.test(color)) continue;
      }
      const tally = label.match(/^(\d+)\s*\/\s*(\d+)\s+checks? passing$/i);
      if (tally && Number(tally[2]) > 0 && Number(tally[1]) === Number(tally[2])) passed = true;
    }
    return passed ? 'passed' : 'unknown';
  }

  function setClass(row, name, enabled) {
    if (row.classList.contains(name) !== enabled) row.classList.toggle(name, enabled);
  }

  function scheduleRun() {
    if (scheduled) return;
    scheduled = true;
    setTimeout(() => { scheduled = false; run(); }, 0);
  }

  chrome.storage.sync.get(DEFAULT_SETTINGS, stored => {
    settings = { ...DEFAULT_SETTINGS, ...stored };
    scheduleRun();
  });
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'sync') return;
    for (const key of Object.keys(DEFAULT_SETTINGS)) {
      if (key in changes) settings[key] = changes[key].newValue ?? DEFAULT_SETTINGS[key];
    }
    scheduleRun();
  });

  const observer = new MutationObserver(records => {
    // Voyage layers update their transforms every frame. Only check badges
    // need reclassification for an inline style change.
    if (records.some(record => record.attributeName !== 'style' ||
      record.target.matches('[data-testid="checks-status-badge-button"]'))) scheduleRun();
  });
  observer.observe(document.body, {
    childList: true, subtree: true, characterData: true,
    attributes: true, attributeFilter: ['aria-label', 'aria-describedby', 'class', 'style'],
  });
  window.addEventListener('popstate', scheduleRun);
  document.addEventListener('turbo:load', scheduleRun);
  document.addEventListener('pjax:end', scheduleRun);
})();
