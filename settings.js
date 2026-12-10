// Extension pages share sync storage. Standalone previews keep their choices
// in the browser for the current origin, or just this tab when storage is blocked.
const highlighterSettings = (() => {
  const defaults = Object.freeze({
    highlightApproved: true, highlightDraft: true, shipMinApprovals: 1,
    animateBoat: true, animateDock: true, animateLoading: true,
  });
  const animationKeys = ['animateBoat', 'animateDock', 'animateLoading'];
  const prefix = 'pr-highlighter.';
  const extension = globalThis.chrome?.storage;
  const values = { ...defaults };
  const listeners = new Set();
  let ready = !extension;
  const notify = () => listeners.forEach(fn => fn({ ...values }));

  function readLocal() {
    try {
      for (const key of Object.keys(defaults)) {
        const saved = localStorage.getItem(prefix + key);
        values[key] = saved === null ? defaults[key] : JSON.parse(saved);
      }
    } catch { /* Retain in-memory preferences when storage is unavailable. */ }
  }

  if (extension) {
    const changedBeforeRead = {};
    extension.onChanged.addListener((changes, area) => {
      if (area !== 'sync') return;
      for (const key of Object.keys(defaults)) {
        if (!(key in changes)) continue;
        values[key] = changes[key].newValue ?? defaults[key];
        if (!ready) changedBeforeRead[key] = values[key];
      }
      if (ready) notify();
    });
    extension.sync.get(defaults, stored => {
      Object.assign(values, stored, changedBeforeRead);
      ready = true;
      notify();
    });
  } else {
    readLocal();
    window.addEventListener('storage', event => {
      if (event.key === null || event.key.startsWith(prefix)) { readLocal(); notify(); }
    });
  }

  function write(key, value) {
    if (extension) {
      if (value === undefined) extension.sync.remove(key);
      else extension.sync.set({ [key]: value });
      return;
    }
    values[key] = value ?? defaults[key];
    try {
      if (value === undefined) localStorage.removeItem(prefix + key);
      else localStorage.setItem(prefix + key, JSON.stringify(value));
    } catch { /* The preference still applies in this tab. */ }
    notify();
  }
  return {
    animationKeys,
    write,
    resetAnimations() {
      if (extension) extension.sync.remove(animationKeys);
      else for (const key of animationKeys) write(key, undefined);
    },
    subscribe(fn) {
      listeners.add(fn);
      if (ready) fn({ ...values });
    },
  };
})();
