// Popup script — loads and saves highlight settings via chrome.storage.sync

const DEFAULT_SETTINGS = {
  highlightApproved: true,
  highlightDraft: true,
  shipMinApprovals: 0,
};

document.addEventListener('DOMContentLoaded', () => {
  const approvedCheckbox = document.getElementById('highlightApproved');
  const draftCheckbox    = document.getElementById('highlightDraft');

  const shipInput = document.getElementById('shipMinApprovals');
  if (!approvedCheckbox || !draftCheckbox || !shipInput) return;

  // Populate checkboxes from stored settings
  chrome.storage.sync.get(DEFAULT_SETTINGS, settings => {
    approvedCheckbox.checked = settings.highlightApproved;
    draftCheckbox.checked    = settings.highlightDraft;
    shipInput.value = settings.shipMinApprovals > 0 ? settings.shipMinApprovals : '';
  });

  // Persist changes immediately on toggle
  approvedCheckbox.addEventListener('change', () => {
    chrome.storage.sync.set({ highlightApproved: approvedCheckbox.checked });
  });

  shipInput.addEventListener('change', () => {
    const value = Number(shipInput.value);
    const valid = Number.isInteger(value) && value >= 1 && value <= 100;
    chrome.storage.sync.set({ shipMinApprovals: valid ? value : 0 });
    if (!valid) shipInput.value = '';
  });

  draftCheckbox.addEventListener('change', () => {
    chrome.storage.sync.set({ highlightDraft: draftCheckbox.checked });
  });
});
