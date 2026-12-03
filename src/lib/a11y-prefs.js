/* Toolbox display preferences for accessibility (2026-12-03): text size, font, text spacing, motion, contrast
   and link underlines. Applied as attributes on <html> (data-text-size, data-font, data-spacing, data-motion,
   data-contrast, data-links);
   src/styles/a11y.css does the rest. Kept in localStorage under one key, toolbox only: the shared shell
   (src/shell/prefs.js) owns the cross-site cookies and has no such options yet.
   Classic script with no module syntax: vite.config.ts inlines it in <head> (marker "toolbox:a11y") so the
   choices are applied before first paint. src/lib/a11yPrefs.ts imports it too (tests, app). Exposes
   globalThis.DMCA11y. Boot is idempotent. */
(function (g) {
  const KEY = 'dmc-toolbox-a11y';
  const EVENT = 'dmc:a11y';
  const OPTIONS = {
    text: ['100', '115', '130', '150'],
    font: ['default', 'opendyslexic', 'atkinson'],
    spacing: ['default', 'wide'],
    motion: ['system', 'reduce'],
    contrast: ['system', 'more'],
    links: ['auto', 'underline'],
  };
  const DEFAULTS = { text: '100', font: 'default', spacing: 'default', motion: 'system', contrast: 'system', links: 'auto' };
  const ATTRS = { text: 'data-text-size', font: 'data-font', spacing: 'data-spacing', motion: 'data-motion', contrast: 'data-contrast', links: 'data-links' };

  /** Keep only known keys with allowed values; everything else falls back to the default. */
  function normalize(raw) {
    const out = Object.assign({}, DEFAULTS);
    if (raw && typeof raw === 'object') {
      for (const k of Object.keys(OPTIONS)) {
        const v = raw[k] == null ? null : String(raw[k]);
        if (v !== null && OPTIONS[k].includes(v)) out[k] = v;
      }
    }
    return out;
  }

  function read(storage) {
    try {
      const s = storage && storage.getItem(KEY);
      return normalize(s ? JSON.parse(s) : null);
    } catch (e) {
      return normalize(null); // storage blocked or bad JSON
    }
  }

  function apply(doc, prefs) {
    const root = doc.documentElement;
    for (const k of Object.keys(ATTRS)) {
      // A default leaves no attribute, so the page without a choice is the plain page.
      if (prefs[k] === DEFAULTS[k]) root.removeAttribute(ATTRS[k]);
      else root.setAttribute(ATTRS[k], prefs[k]);
    }
  }

  function boot(win) {
    const prefs = read(win.localStorage);
    apply(win.document, prefs);
    api.state = prefs;
    return prefs;
  }

  /** Change some preferences, store them (nothing stored when all are default) and tell listeners. */
  function set(win, partial) {
    const prefs = normalize(Object.assign({}, api.state || read(win.localStorage), partial));
    try {
      const isDefault = Object.keys(DEFAULTS).every((k) => prefs[k] === DEFAULTS[k]);
      if (isDefault) win.localStorage.removeItem(KEY);
      else win.localStorage.setItem(KEY, JSON.stringify(prefs));
    } catch (e) { /* storage blocked: the choice lasts for this page only */ }
    apply(win.document, prefs);
    api.state = prefs;
    win.dispatchEvent(new win.Event(EVENT));
    return prefs;
  }

  const api = { KEY, EVENT, OPTIONS, DEFAULTS, ATTRS, normalize, read, apply, boot, set, state: null };
  g.DMCA11y = api;
  if (typeof window !== 'undefined' && typeof document !== 'undefined') boot(window);
})(globalThis);
