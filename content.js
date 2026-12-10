// GitHub PR Approval Highlighter
(function () {
  'use strict';

  const DEFAULT_SETTINGS = { highlightApproved: true, highlightDraft: true, shipMinApprovals: 1, animateBoat: true };
  let settings = { ...DEFAULT_SETTINGS };
  let scheduled = false;
  let fullScan = false;
  const dirtyRows = new Set();
  const rowSelector = '[id^="issue_"], li';
  const titleSelector = 'a[data-testid="listitem-title-link"][href*="/pull/"]';
  const highlightClasses = ['gha-approved-row', 'gha-draft-row', 'gha-checks-not-passing', 'gha-ship-failure', 'gha-ship-row'];
  const isMarked = row => highlightClasses.some(name => row.classList.contains(name));
  const isListPage = () => window.location.hostname === 'github.com' && /\/pulls(?:\/|$)/.test(window.location.pathname);
  const isRow = row => row.id.startsWith('issue_') || Boolean(row.querySelector(titleSelector));

  function run() {
    const scanAll = fullScan;
    fullScan = false;
    const rows = scanAll ? null : Array.from(dirtyRows);
    dirtyRows.clear();
    if (!isListPage()) {
      if (scanAll) document.querySelectorAll('.gha-approved-row, .gha-draft-row, .gha-checks-not-passing, .gha-ship-failure, .gha-ship-row').forEach(row => {
        for (const name of highlightClasses) setClass(row, name, false);
      });
      return;
    }
    (rows || document.querySelectorAll(rowSelector)).forEach(row => {
      // GitHub's newer list uses list items with a PR title link.
      if (!isRow(row)) {
        if (isMarked(row)) for (const name of highlightClasses) setClass(row, name, false);
        return;
      }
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
      const approved = settings.highlightApproved && Boolean(approval);
      const draft = badges.some(el =>
        /\bdraft\b/i.test(el.getAttribute('aria-label') || '')
      );
      // Avoid changing attributes when the state is already correct: our observer
      // also watches GitHub's attribute changes.
      setClass(row, 'gha-approved-row', approved);
      setClass(row, 'gha-draft-row', settings.highlightDraft && draft);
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

  function scheduleRun(row) {
    if (row) dirtyRows.add(row);
    else fullScan = true;
    if (scheduled) return;
    scheduled = true;
    setTimeout(() => { scheduled = false; run(); }, 50);
  }

  function containingRow(element) {
    let row = element?.closest?.(rowSelector);
    while (row) {
      if (isRow(row) || isMarked(row)) return row;
      row = row.parentElement?.closest?.(rowSelector);
    }
    return null;
  }

  function containsNewRows(node) {
    if (node.nodeType !== 1) return false;
    if (node.matches(rowSelector) && isRow(node)) return true;
    return Boolean(node.querySelector('[id^="issue_"], li a[data-testid="listitem-title-link"][href*="/pull/"]'));
  }

  chrome.storage.sync.get(DEFAULT_SETTINGS, stored => {
    settings = { ...DEFAULT_SETTINGS, ...stored };
    if (isListPage()) scheduleRun();
  });
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'sync') return;
    for (const key of Object.keys(DEFAULT_SETTINGS)) {
      if (key in changes) settings[key] = changes[key].newValue ?? DEFAULT_SETTINGS[key];
    }
    if (isListPage()) scheduleRun();
  });

  const observer = new MutationObserver(records => {
    if (!isListPage()) return;
    for (const record of records) {
      const target = record.target.nodeType === 1 ? record.target : record.target.parentElement;
      if (!target || target.closest?.('.gha-voyage')) continue;
      if (record.attributeName === 'style' && !target.matches('[data-testid="checks-status-badge-button"]')) continue;
      const row = containingRow(target);
      if (row) {
        scheduleRun(row);
      } else if (target.closest?.('[role="tooltip"]') ||
          (record.type === 'childList' && (
            Array.from(record.addedNodes).some(containsNewRows) ||
            [...record.addedNodes, ...record.removedNodes].some(node => node.nodeType === 1 &&
              (node.matches('[role="tooltip"]') || node.querySelector('[role="tooltip"]')))
          ))) {
        // Tooltips can be mounted outside their row. A replaced list needs one full scan.
        scheduleRun();
      }
    }
  });
  let observing = false;
  function updatePage() {
    if (isListPage()) {
      if (!observing) {
        observer.observe(document.documentElement, {
          childList: true, subtree: true, characterData: true,
          attributes: true, attributeFilter: ['aria-label', 'aria-describedby', 'class', 'style'],
        });
        observing = true;
      }
      scheduleRun();
    } else if (observing) {
      observer.disconnect();
      observing = false;
      // Remove only our classes from nodes GitHub may have retained after navigation.
      scheduleRun();
    }
  }
  window.addEventListener('popstate', updatePage);
  document.addEventListener('turbo:load', updatePage);
  document.addEventListener('pjax:end', updatePage);
  updatePage();
})();
