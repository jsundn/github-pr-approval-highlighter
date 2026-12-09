// GitHub PR Approval Highlighter
(function () {
  'use strict';

  const DEFAULT_SETTINGS = { highlightApproved: true, highlightDraft: true, shipMinApprovals: 0 };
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
      // GitHub's list labels its check indicator, for example '18/19 checks
      // passing'. Require a positive, complete count; unknown states fail closed.
      const checksPassed = badges.some(el => {
        const label = (el.getAttribute('aria-label') || '').trim();
        const checks = label.match(/^(\d+)\s*\/\s*(\d+)\s+checks? passing$/i);
        return checks && Number(checks[2]) > 0 && Number(checks[1]) === Number(checks[2]);
      });
      setClass(row, 'gha-checks-not-passing', approved && !draft && !checksPassed);
      setClass(row, 'gha-ship-row', approved && !draft && checksPassed && Number.isInteger(threshold) && threshold > 0 && Boolean(match) && Number(match[1]) >= threshold);
    });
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

  const observer = new MutationObserver(scheduleRun);
  observer.observe(document.body, {
    childList: true, subtree: true, characterData: true,
    attributes: true, attributeFilter: ['aria-label', 'aria-describedby', 'class'],
  });
  window.addEventListener('popstate', scheduleRun);
  document.addEventListener('turbo:load', scheduleRun);
  document.addEventListener('pjax:end', scheduleRun);
})();
