/* =========================================================
   Poznańska 107 — skrypty strony
   Każdy moduł uruchamia się tylko wtedy, gdy jego elementy są na stronie.
   ========================================================= */
(() => {
  'use strict';
  /* ADRES SKLEPU — gdy powstanie strona Mylna25, wpisz go tutaj (np. 'https://mylna25.pl').
     Dopóki pole jest puste, kliknięcie pokazuje komunikat „sklep w przygotowaniu”. */
  const SHOP_URL = '';

  const U = (id, w = 1400, q = 72) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=${q}`;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canHover = matchMedia('(hover:hover)').matches;

  /* --- polskie „sierotki” (pojedyncze litery na końcu wiersza) --- */
  (function orphans() {
    const main = $('#main'); if (!main) return;
    const w = document.createTreeWalker(main, NodeFilter.SHOW_TEXT);
    const re = /(^|[\s(„"])([aiouwzAIOUWZ]|na|do|po|za|od|we|ze|ku|że|bo|lub|czy)\s+(?=\S)/g;
    const nodes = []; while (w.nextNode()) nodes.push(w.currentNode);
    nodes.forEach(n => { if (n.parentElement.closest('script,style,svg')) return; const t = n.nodeValue.replace(re, '$1$2 ').replace(re, '$1$2 '); if (t !== n.nodeValue) n.nodeValue = t; });
  })();

  /* --- link do sklepu + komunikat --- */
  const toast = $('#toast'); let tt;
  const say = msg => { if (!toast) return; toast.textContent = msg; toast.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => toast.classList.remove('show'), 4200); };
  $$('[data-shop]').forEach(a => {
    if (SHOP_URL) { a.href = SHOP_URL; return; }
    a.addEventListener('click', e => { e.preventDefault(); say('Tu będzie przejście do sklepu Mylna25.pl — strona sklepu jest w przygotowaniu.'); });
  });

  /* --- nagłówek: tło po przewinięciu --- */
  const header = $('#header');
  const onScroll = () => header && header.classList.toggle('is-solid', scrollY > 40);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* --- megamenu „Usługi” --- */
  const mega = $('#mega'), megaBtn = $('#mega-btn');
  let closeMega = () => {};
  if (header && mega && megaBtn) {
    let closeT;
    const openMega = () => { clearTimeout(closeT); mega.classList.add('is-open'); megaBtn.setAttribute('aria-expanded', 'true'); header.classList.add('is-solid'); };
    closeMega = () => { mega.classList.remove('is-open'); megaBtn.setAttribute('aria-expanded', 'false'); onScroll(); };
    megaBtn.addEventListener('click', e => { if (canHover && e.detail > 0) return openMega(); mega.classList.contains('is-open') ? closeMega() : openMega(); });
    megaBtn.parentElement.addEventListener('mouseenter', () => { if (canHover) openMega(); });
    header.addEventListener('mouseleave', () => { closeT = setTimeout(closeMega, 160); });
    header.addEventListener('mouseenter', () => clearTimeout(closeT));
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && mega.classList.contains('is-open')) { closeMega(); megaBtn.focus(); } });
    document.addEventListener('click', e => { if (!header.contains(e.target)) closeMega(); });
    mega.addEventListener('focusout', e => { if (!mega.contains(e.relatedTarget) && e.relatedTarget !== megaBtn) closeMega(); });
    const mImg = $('#mega-img'), mCap = $('#mega-cap');
    $$('[data-prev]', mega).forEach(a => {
      const show = () => { if (!mImg) return; const src = U(a.dataset.prev, 700, 70); if (mImg.src !== src) { mImg.style.opacity = 0; const im = new Image(); im.onload = () => { mImg.src = src; mImg.style.opacity = 1; }; im.src = src; } if (mCap) mCap.textContent = a.dataset.cap; };
      a.addEventListener('mouseenter', show); a.addEventListener('focus', show);
    });
  }

  /* --- menu mobilne --- */
  const drawer = $('#drawer'), burger = $('#burger');
  if (drawer && burger) {
    const setDrawer = on => { drawer.classList.toggle('is-open', on); drawer.setAttribute('aria-hidden', String(!on)); document.body.style.overflow = on ? 'hidden' : ''; };
    burger.addEventListener('click', () => setDrawer(true));
    $$('[data-close]', drawer).forEach(el => el.addEventListener('click', () => setDrawer(false)));
    $$('a', drawer).forEach(a => a.addEventListener('click', () => { if (!a.hasAttribute('data-shop')) setDrawer(false); }));
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && drawer.classList.contains('is-open')) setDrawer(false); });
  }

  /* --- zakładki usług (strona główna) --- */
  const tabs = $$('.tab[role="tab"]'), panels = $$('.panel[role="tabpanel"]');
  if (tabs.length && panels.length) {
    const selectTab = name => {
      tabs.forEach(t => { const on = t.dataset.tab === name; t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1; });
      panels.forEach(p => { p.hidden = p.dataset.panel !== name; });
    };
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => selectTab(t.dataset.tab));
      t.addEventListener('keydown', e => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!d) return; const n = tabs[(i + d + tabs.length) % tabs.length]; n.focus(); selectTab(n.dataset.tab); });
    });
  }

  /* --- filtry galerii (podstrona Realizacje) --- */
  const filters = $$('[data-filter]');
  if (filters.length) {
    filters.forEach(f => f.addEventListener('click', () => {
      filters.forEach(x => x.setAttribute('aria-pressed', String(x === f)));
      const v = f.dataset.filter;
      $$('.gal-item').forEach(it => { it.hidden = !(v === 'all' || it.dataset.cat === v); });
    }));
  }

  /* --- hero ze slajdami (strona główna) --- */
  (function hero() {
    const root = $('[data-hero]'); if (!root) return;
    const slides = $$('.slide', root), chap = $$('.chap > button:not([data-pp])', root);
    const cnt = $('[data-count]', root), pp = $('[data-pp]', root);
    if (!slides.length) return;
    const DUR = 7000; let i = 0, timer, paused = reduce;
    root.style.setProperty('--dur', DUR + 'ms');
    const paint = () => {
      slides.forEach((s, k) => s.classList.toggle('is-on', k === i));
      chap.forEach(b => b.classList.remove('is-on'));
      void root.offsetWidth; if (chap[i]) chap[i].classList.add('is-on');
      if (cnt) cnt.textContent = String(i + 1).padStart(2, '0') + ' / ' + String(slides.length).padStart(2, '0');
    };
    const arm = () => { clearTimeout(timer); if (!paused) timer = setTimeout(() => go(i + 1), DUR); };
    const go = n => { i = (n + slides.length) % slides.length; paint(); arm(); };
    chap.forEach((b, k) => b.addEventListener('click', () => go(k)));
    const setPaused = p => { paused = p; root.classList.toggle('is-paused', p); if (pp) { pp.innerHTML = `<svg class="i"><use href="#${p ? 'i-play' : 'i-pause'}"/></svg>`; pp.setAttribute('aria-label', p ? 'Wznów pokaz slajdów' : 'Zatrzymaj pokaz slajdów'); } if (p) clearTimeout(timer); else go(i); };
    if (pp) pp.addEventListener('click', () => setPaused(!paused));
    if (reduce) setPaused(true); else { paint(); arm(); }
    document.addEventListener('visibilitychange', () => { if (document.hidden) clearTimeout(timer); else if (!paused) arm(); });
    if (canHover && !reduce) {
      let raf; root.addEventListener('pointermove', e => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { const r = root.getBoundingClientRect(); root.style.setProperty('--mx', (e.clientX - r.left) + 'px'); root.style.setProperty('--my', (e.clientY - r.top) + 'px'); }); });
    }
  })();

  /* --- manifest: słowa rozjaśniają się podczas przewijania --- */
  (function manifest() {
    const el = $('[data-manifest]'); if (!el) return;
    const words = [];
    (function split(node) {
      [...node.childNodes].forEach(n => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.nodeValue.split(/(\s+)/).forEach(tok => { if (!tok) return; if (/^\s+$/.test(tok)) frag.append(tok); else { const s = document.createElement('span'); s.className = 'w'; s.textContent = tok; words.push(s); frag.append(s); } });
          n.replaceWith(frag);
        } else if (n.nodeType === 1) split(n);
      });
    })(el);
    const lit = p => words.forEach((w, k) => w.classList.toggle('on', k / words.length < p));
    if (reduce) { lit(1.1); return; }
    let raf;
    const upd = () => { const r = el.getBoundingClientRect(), vh = innerHeight; const p = (vh * .82 - r.top) / (r.height + vh * .3); lit(Math.max(0, Math.min(1.1, p * 1.12))); };
    addEventListener('scroll', () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(upd); }, { passive: true }); upd();
  })();

  /* --- suwak przed / po --- */
  $$('[data-ba]').forEach(el => {
    const r = $('input', el); if (!r) return; let touched = false;
    const set = v => el.style.setProperty('--pos', v + '%');
    r.addEventListener('input', () => { touched = true; set(r.value); });
    set(50);
    if (reduce) return;
    new IntersectionObserver((en, ob) => { if (!en[0].isIntersecting) return; ob.disconnect();
      const t0 = performance.now(), D = 2200;
      (function tick(t) { if (touched) return; const p = Math.min((t - t0) / D, 1); const v = 50 + Math.sin(p * Math.PI * 2) * 26 * (1 - p * .2); set(v); r.value = v; if (p < 1) requestAnimationFrame(tick); else { set(50); r.value = 50; } })(t0);
    }, { threshold: .55 }).observe(el);
  });

  /* --- pas zdjęć (strona główna): przeciąganie, strzałki, pasek postępu --- */
  let dragMoved = 0;
  (function strip() {
    const strip = $('#strip'); if (!strip) return;
    const prog = $('#prog'), prev = $('[data-s-prev]'), next = $('[data-s-next]');
    const upd = () => { const max = strip.scrollWidth - strip.clientWidth; const p = max > 0 ? strip.scrollLeft / max : 0; const w = Math.max(12, strip.clientWidth / strip.scrollWidth * 100); if (prog) { prog.style.width = w + '%'; prog.style.left = (p * (100 - w)) + '%'; } if (prev) prev.disabled = strip.scrollLeft < 8; if (next) next.disabled = strip.scrollLeft > max - 8; };
    strip.addEventListener('scroll', upd, { passive: true }); addEventListener('resize', upd); upd();
    const step = () => Math.max(300, strip.clientWidth * .6);
    if (prev) prev.addEventListener('click', () => strip.scrollBy({ left: -step(), behavior: 'smooth' }));
    if (next) next.addEventListener('click', () => strip.scrollBy({ left: step(), behavior: 'smooth' }));
    strip.addEventListener('keydown', e => { if (e.key === 'ArrowRight') { e.preventDefault(); strip.scrollBy({ left: step(), behavior: 'smooth' }); } if (e.key === 'ArrowLeft') { e.preventDefault(); strip.scrollBy({ left: -step(), behavior: 'smooth' }); } });
    let down = false, sx = 0, sl = 0;
    strip.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return; down = true; dragMoved = 0; sx = e.clientX; sl = strip.scrollLeft; });
    addEventListener('pointermove', e => { if (!down) return; const dx = e.clientX - sx; dragMoved = Math.max(dragMoved, Math.abs(dx)); if (dragMoved > 5) { strip.classList.add('drag'); strip.scrollLeft = sl - dx; } });
    addEventListener('pointerup', () => { if (!down) return; down = false; setTimeout(() => strip.classList.remove('drag'), 0); });
  })();

  /* --- lightbox (każdy element z data-full) --- */
  (function lightbox() {
    const lb = $('#lb'); if (!lb) return;
    const lbImg = $('#lb-img'), lbCap = $('#lb-cap'), lbN = $('#lb-n');
    const all = () => $$('[data-full]').filter(el => !el.hidden && el.offsetParent !== null);
    let list = [], idx = 0;
    const show = n => { idx = (n + list.length) % list.length; const s = list[idx]; lbImg.src = U(s.dataset.full, 1800, 80); lbImg.alt = s.dataset.t || ''; lbCap.textContent = s.dataset.t || ''; lbN.textContent = String(idx + 1).padStart(2, '0') + ' / ' + String(list.length).padStart(2, '0'); };
    $$('[data-full]').forEach(el => el.addEventListener('click', () => { if (dragMoved > 5) { dragMoved = 0; return; } list = all(); show(list.indexOf(el)); lb.showModal(); }));
    $('[data-lb-close]', lb).addEventListener('click', () => lb.close());
    $('[data-lb-prev]', lb).addEventListener('click', () => show(idx - 1));
    $('[data-lb-next]', lb).addEventListener('click', () => show(idx + 1));
    lb.addEventListener('click', e => { if (e.target === lb || e.target.classList.contains('lb__in')) lb.close(); });
    lb.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') show(idx - 1); if (e.key === 'ArrowRight') show(idx + 1); });
  })();

  /* --- pojawianie się sekcji --- */
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(en => en.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .1, rootMargin: '0px 0px -5% 0px' });
    $$('.reveal').forEach(el => io.observe(el));
  } else $$('.reveal').forEach(el => el.classList.add('in'));

  /* --- plakietka sklepu: komunikat zależny od sekcji, ukrycie przy kaflu w stopce, „peek” raz na sesję --- */
  (function fab() {
    const f = $('#fab'); if (!f) return;
    const tip = $('[data-fab-tip]'), roof = $('#pod-jednym-dachem');
    if (roof) new IntersectionObserver(en => f.classList.toggle('is-hidden', en[0].isIntersecting), { threshold: .3 }).observe(roof);
    if (tip) {
      let cur = '';
      const tipIO = new IntersectionObserver(en => en.forEach(e => {
        if (!e.isIntersecting || e.target.dataset.tip === cur) return;
        cur = e.target.dataset.tip; tip.style.opacity = 0;
        setTimeout(() => { tip.textContent = cur; tip.style.opacity = 1; }, 220);
      }), { rootMargin: '-45% 0px -50% 0px' });
      $$('[data-tip]').forEach(s => tipIO.observe(s));
    }
    let seen = false; try { seen = sessionStorage.getItem('p107-peek') === '1'; } catch (e) {}
    if (!seen && !reduce && matchMedia('(min-width:981px)').matches) {
      setTimeout(() => { f.classList.add('is-open'); setTimeout(() => f.classList.remove('is-open'), 3400); try { sessionStorage.setItem('p107-peek', '1'); } catch (e) {} }, 4200);
    }
  })();
})();
