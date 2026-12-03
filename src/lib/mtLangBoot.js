/* Toolbox-only, until the shared shell (src/shell/prefs.js, vendored and hash-locked) knows more than nl, en
   and de. A machine-translated language (MT_LANGS in src/i18n.ts) in the dmc-lang cookie, or, with no cookie
   and no older choice, first in the browser's list, is pinned as <html lang> with data-lang="fixed": prefs.js
   boot then leaves the language alone and writes no cookie. vite.config.ts inlines this before prefs.js;
   src/shell/preferences.ts setLang does the same at runtime. src/test/locales.test.ts keeps the lists in step. */
(function () {
  var BASE = ['nl', 'en', 'de'];
  var MT = ['fr', 'es', 'it', 'pl', 'pt', 'cs', 'sv', 'da', 'nb', 'fi', 'hu', 'ro', 'el'];
  var root = document.documentElement;
  function short(v) {
    var m = /^([a-z]{2})(?:[-_].*)?$/i.exec(String(v || ''));
    return m ? m[1].toLowerCase() : null;
  }
  var cookie = null;
  (document.cookie || '').split(';').forEach(function (part) {
    var p = part.trim();
    if (p.indexOf('dmc-lang=') === 0) { try { cookie = decodeURIComponent(p.slice(9)); } catch (e) { /* malformed */ } }
  });
  var pick = short(cookie);
  if (!cookie) {
    var older = false;
    try { older = ['meshcore-lang', 'dmc-lang', 'locale'].some(function (k) { return !!localStorage.getItem(k); }); } catch (e) { /* storage blocked */ }
    if (!older) {
      var langs = (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language]) || [];
      for (var i = 0; i < langs.length; i++) {
        var s = short(langs[i]);
        if (s && (BASE.indexOf(s) >= 0 || MT.indexOf(s) >= 0)) { pick = s; break; }
      }
    }
  }
  if (pick && MT.indexOf(pick) >= 0) {
    root.setAttribute('lang', pick);
    root.setAttribute('data-lang', 'fixed');
  }
})();
