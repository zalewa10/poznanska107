/* =========================================================
   Poznańska 107 — zgody na pliki cookies
   Kategorie i teksty: tools/build.py (CONSENT_CATEGORIES).

   Aby element ładował się dopiero po zgodzie, dodaj data-consent="kategoria":
     <iframe data-consent="maps" data-src="…" hidden></iframe>
     <script type="text/plain" data-consent="analytics" data-src="…"></script>
     <script type="text/plain" data-consent="analytics">…kod…</script>
   Placeholder pokazywany bez zgody: data-consent-ph="kategoria".
   Zdarzenie "consent" na document: detail = { kategoria: true/false }.
   ========================================================= */
(() => {
  'use strict';
  const banner = document.getElementById('cc'); if (!banner) return;
  const dlg = document.getElementById('cc-dlg');
  const { cookie: NAME, days, version } = banner.dataset;
  // podkatalog strony (np. GitHub Pages); na podglądzie lokalnym "/"
  const path = location.pathname.startsWith(banner.dataset.path) ? banner.dataset.path : '/';
  const $$ = s => [...document.querySelectorAll(s)];
  const keys = () => [...new Set($$('[data-cc-cat]').map(i => i.dataset.ccCat))];

  const read = () => {
    const m = document.cookie.match(new RegExp('(?:^|; )' + NAME + '=([^;]*)'));
    if (!m) return null;
    try { const v = JSON.parse(decodeURIComponent(m[1])); return v.v === +version ? v : null; } catch (e) { return null; }
  };
  const setCookie = (name, value, maxAge, p = path, domain = '') => {
    document.cookie = `${name}=${value}; Max-Age=${maxAge}; Path=${p}; SameSite=Lax`
      + (domain ? `; Domain=${domain}` : '') + (location.protocol === 'https:' ? '; Secure' : '');
  };

  // usuwa własne cookies kategorii po wycofaniu zgody (np. _ga, także _ga_XXXX)
  const clear = key => {
    const input = document.querySelector(`[data-cc-cat="${key}"]`);
    const prefixes = (input?.dataset.ccClear || '').split(',').filter(Boolean);
    const domains = ['', location.hostname, '.' + location.hostname.split('.').slice(-2).join('.')];
    document.cookie.split('; ').map(c => c.split('=')[0])
      .filter(n => prefixes.some(p => n === p || n.startsWith(p + '_')))
      .forEach(n => domains.forEach(d => setCookie(n, '', 0, '/', d)));
  };

  const activate = choice => {
    $$('[data-consent]').forEach(el => {
      if (!choice[el.dataset.consent] || el.dataset.consentDone) return;
      el.dataset.consentDone = '1';
      if (el.tagName === 'SCRIPT') {
        const s = document.createElement('script');
        if (el.dataset.src) s.src = el.dataset.src; else s.textContent = el.textContent;
        el.after(s);
      } else { el.src = el.dataset.src; el.hidden = false; }
    });
    $$('[data-consent-ph]').forEach(el => { el.hidden = !!choice[el.dataset.consentPh]; });
  };

  const render = state => {
    const choice = state ? state.c : {};
    $$('[data-cc-cat]').forEach(i => { i.checked = !!choice[i.dataset.ccCat]; });
    $$('[data-cc-status]').forEach(el => {
      if (!state) return;
      const on = $$('[data-cc-form] [data-cc-cat]').filter(i => choice[i.dataset.ccCat])
        .map(i => document.querySelector(`label[for="${i.id}"]`).textContent);
      el.textContent = `Twój wybór z ${new Date(state.t).toLocaleDateString('pl-PL')}: niezbędne`
        + (on.length ? ', ' + [...new Set(on)].join(', ') : ' (opcjonalne wyłączone)') + '.';
    });
    activate(choice);
  };

  const save = choice => {
    const before = read()?.c || {};
    const state = { v: +version, t: Date.now(), c: choice };
    setCookie(NAME, encodeURIComponent(JSON.stringify(state)), days * 86400);
    const revoked = Object.keys(before).filter(k => before[k] && !choice[k]);
    revoked.forEach(clear);
    banner.hidden = true;
    if (dlg.open) dlg.close();
    // wyłączone skrypty i ramki przestają działać dopiero po przeładowaniu
    if (revoked.length) { location.reload(); return; }
    render(state);
    document.dispatchEvent(new CustomEvent('consent', { detail: choice }));
  };
  const all = value => Object.fromEntries(keys().map(k => [k, value]));

  document.addEventListener('click', e => {
    const t = e.target.closest('[data-cc-accept],[data-cc-reject],[data-cc-open],[data-cc-close],[data-cc-grant]');
    if (!t) return;
    if (t.hasAttribute('data-cc-accept')) save(all(true));
    else if (t.hasAttribute('data-cc-reject')) save(all(false));
    else if (t.hasAttribute('data-cc-open')) { render(read()); dlg.showModal(); }
    else if (t.hasAttribute('data-cc-close')) dlg.close();
    else save({ ...all(false), ...read()?.c, [t.dataset.ccGrant]: true });
  });
  document.addEventListener('submit', e => {
    const form = e.target.closest('[data-cc-form]'); if (!form) return;
    e.preventDefault();
    save(Object.fromEntries([...form.querySelectorAll('[data-cc-cat]')].map(i => [i.dataset.ccCat, i.checked])));
  });

  const state = read();
  render(state);
  // na stronie polityki cookies ustawienia są w treści, więc baner nie jest potrzebny
  banner.hidden = !!state || !!document.querySelector('[data-cc-status]');
})();
