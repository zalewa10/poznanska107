// Poznańska 107 — dobudowa makiet w Figmie
// 1) dokańcza wersję mobilną B, 2) dodaje rozwinięte menu „Usługi” dla B,
// 3) buduje wersję A (desktop + mobile + menu) na nowej stronie.
// Uruchomienie: Plugins → Development → Import plugin from manifest… → wybierz manifest.json → uruchom.
// Plugin można uruchomić ponownie — usuwa swoje wcześniejsze ramki i buduje je od nowa.

const LOG = [];
const say = (m) => { LOG.push(m); try { figma.notify(m, { timeout: 2500 }); } catch (e) {} };

// ---------- wspólne helpery ----------
const hex = (h) => { h = h.replace('#', ''); return { r: parseInt(h.slice(0, 2), 16) / 255, g: parseInt(h.slice(2, 4), 16) / 255, b: parseInt(h.slice(4, 6), 16) / 255 }; };
function AL(dir, props) {
  const f = figma.createFrame();
  f.layoutMode = dir; f.primaryAxisSizingMode = 'AUTO'; f.counterAxisSizingMode = 'AUTO'; f.fills = [];
  if (props) for (const k of Object.keys(props)) f[k] = props[k];
  return f;
}
function fixedSize(f, w, h) { f.resize(w, h); f.primaryAxisSizingMode = 'FIXED'; f.counterAxisSizingMode = 'FIXED'; }
function gap(parent, h) { const g = figma.createFrame(); g.name = 'odstęp'; g.resize(10, h); g.fills = []; parent.appendChild(g); return g; }
function border(n, paint, sides) { n.strokes = [paint]; n.strokeTopWeight = sides.t || 0; n.strokeBottomWeight = sides.b || 0; n.strokeLeftWeight = sides.l || 0; n.strokeRightWeight = sides.r || 0; }
function fillW(parent, node) { parent.appendChild(node); node.layoutSizingHorizontal = 'FILL'; if (node.type === 'TEXT') node.textAutoResize = 'HEIGHT'; return node; }
const IMG_CACHE = {};
async function imgHash(id, w) {
  const key = id + '@' + w; if (IMG_CACHE[key]) return IMG_CACHE[key];
  try { const im = await figma.createImageAsync(`https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=72&fm=jpg`); IMG_CACHE[key] = im.hash; return im.hash; }
  catch (e) { LOG.push('Nie pobrano zdjęcia ' + id); return null; }
}
const imgPaint = (hash) => ({ type: 'IMAGE', imageHash: hash, scaleMode: 'FILL' });
function imageFrom(node) { if (!node || !('fills' in node) || !Array.isArray(node.fills)) return null; const f = node.fills.find(p => p.type === 'IMAGE'); return f ? f.imageHash : null; }
const roadPath = 'M128 0h30l-47 299H0zM188 0h30l128 299H235z';
const roadSvg = (c, w = 46, h = 40) => `<svg width="${w}" height="${h}" viewBox="0 0 346 299"><path d="${roadPath}" fill="${c}"/></svg>`;
function polyVector(name, w, h, pts) {
  const v = figma.createVector(); v.name = name;
  v.vectorPaths = [{ windingRule: 'NONZERO', data: 'M ' + pts.map(p => p.join(' ')).join(' L ') + ' Z' }];
  v.resize(w, h); return v;
}
async function loadFonts(list) { for (const [family, style] of list) { try { await figma.loadFontAsync({ family, style }); } catch (e) { LOG.push('Brak kroju ' + family + ' ' + style); } } }

// ============================================================
// CZĘŚĆ B — dokończenie mobile + rozwinięte menu
// ============================================================
async function partB() {
  const page = figma.root.children.find(p => p.name.startsWith('Strona główna — wersja B'));
  if (!page) { say('Nie znalazłem strony wersji B — pomijam część B.'); return; }
  await figma.setCurrentPageAsync(page);
  const D = page.findOne(n => n.type === 'FRAME' && n.name === 'Strona główna — wersja B (1440)');
  const M = page.findOne(n => n.type === 'FRAME' && n.name === 'Strona główna — wersja B (mobile 390)');
  const btnSet = page.findOne(n => n.type === 'COMPONENT_SET' && n.name === 'Przycisk');
  if (!D || !M || !btnSet) { say('Brak desktopu, mobile albo komponentu przycisku w wersji B.'); return; }
  const b1 = btnSet.children.find(c => c.name === 'Typ=Pomarańczowy'), b2 = btnSet.children.find(c => c.name === 'Typ=Obrys');
  const labelKey = Object.keys(btnSet.componentPropertyDefinitions).find(k => k.startsWith('Etykieta'));
  const btn = (c, l) => { const i = c.createInstance(); i.setProperties({ [labelKey]: l }); return i; };

  await loadFonts([['Fraunces','Light'],['Fraunces','Light Italic'],['Fraunces','Regular'],['Geist','Regular'],['Geist','Medium'],['Geist','SemiBold'],['Geist Mono','Regular'],['Geist Mono','Medium'],['Archivo','Black'],['Archivo','ExtraBold']]);
  const vars = await figma.variables.getLocalVariablesAsync('COLOR');
  const V = Object.fromEntries(vars.filter(v => !v.name.includes('Droga')).map(v => [v.name, v]));
  if (!V['tekst/główny']) { say('Brak zmiennych kolorów wersji B.'); return; }
  const col = await figma.variables.getVariableCollectionByIdAsync(V['tekst/główny'].variableCollectionId); const mode = col.modes[0].modeId;
  const P = (name, op = 1) => { const c = V[name].valuesByMode[mode]; return figma.variables.setBoundVariableForPaint({ type: 'SOLID', color: { r: c.r, g: c.g, b: c.b }, opacity: op }, 'color', V[name]); };
  const OR = 'akcent/pomarańcz (Lava Orange)';
  const T = (str, o = {}) => { const t = figma.createText(); t.fontName = { family: o.f || 'Geist', style: o.s || 'Regular' }; t.characters = str; t.fontSize = o.size || 16; t.fills = [P(o.c || 'tekst/główny', o.op || 1)]; if (o.lh) t.lineHeight = { unit: 'PERCENT', value: o.lh }; if (o.ls !== undefined) t.letterSpacing = { unit: 'PERCENT', value: o.ls }; if (o.upper) t.textCase = 'UPPER'; if (o.align) t.textAlignHorizontal = o.align; if (o.name) t.name = o.name; return t; };
  const accent = (t, ph) => { const i = t.characters.indexOf(ph); if (i < 0) return; t.setRangeFills(i, i + ph.length, [P(OR)]); t.setRangeFontName(i, i + ph.length, { family: 'Fraunces', style: 'Light Italic' }); };
  const kicker = (txt, after) => { const k = AL('HORIZONTAL', { itemSpacing: 12, counterAxisAlignItems: 'CENTER', name: 'kicker' }); const l = figma.createRectangle(); l.resize(26, 1); l.fills = [P(OR)]; const tt = T(txt, { f: 'Geist Mono', s: 'Medium', size: 11, ls: 14, upper: true, c: 'tekst/drugi' }); if (after) { k.appendChild(tt); k.appendChild(l); } else { k.appendChild(l); k.appendChild(tt); } return k; };
  const logo = (top, num, s = 1) => { const l = AL('HORIZONTAL', { itemSpacing: 12 * s, counterAxisAlignItems: 'CENTER', name: 'Logo — ' + top + ' ' + num }); const m = figma.createNodeFromSvg(roadSvg('#F4F1EC')); m.resize(42 * s, 36 * s); l.appendChild(m); const t = AL('VERTICAL', { itemSpacing: 3 }); t.appendChild(T(top, { f: 'Archivo', s: 'ExtraBold', size: 11 * s, ls: 12 })); t.appendChild(T(num, { f: 'Archivo', s: 'Black', size: 26 * s, lh: 85, ls: -1 })); l.appendChild(t); return l; };
  const sec = (name, pt = 88, pb = 88) => { const s = AL('VERTICAL', { name, paddingLeft: 18, paddingRight: 18, paddingTop: pt, paddingBottom: pb }); M.appendChild(s); s.layoutSizingHorizontal = 'FILL'; return s; };
  const findImg = (re) => imageFrom(D.findOne(n => n.type === 'FRAME' && re.test(n.name) && imageFrom(n)));
  const imgF = (h) => h ? [imgPaint(h)] : [P('tło/karta-2')];

  // --- usuń poprzednie dobudowy i wszystko po sekcji „Usługi” ---
  const keep = ['Pasek górny — przełącznik firm', 'Hero (zdjęcie: wypełnienie)', 'Dlaczego Poznańska 107', 'Wyróżniona usługa — renowacja skóry', 'Usługi'];
  for (const c of [...M.children]) if (!keep.includes(c.name)) c.remove();

  // --- naprawa hero mobile: treść zwinięta do 10 px → automatyczna wysokość, przyklejona do dołu zdjęcia ---
  const mHero = M.children.find(c => c.name === 'Hero (zdjęcie: wypełnienie)');
  const mHc = mHero && mHero.findOne(n => n.type === 'FRAME' && n.name === 'Treść hero');
  if (mHero && mHc) {
    mHc.primaryAxisSizingMode = 'AUTO';
    for (const n of mHc.findAll(x => x.type === 'FRAME' && x.layoutMode !== 'NONE' && x.height <= 12 && x.children.length)) n.primaryAxisSizingMode = 'AUTO';
    if (mHc.y + mHc.height > mHero.height - 30 || mHc.y < 90) mHero.resize(mHero.width, Math.max(mHero.height, mHc.height + 90 + 36));
    mHc.y = mHero.height - 36 - mHc.height;
    say('Wersja B: naprawiono treść hero na mobile.');
  }
  say('Wersja B: dokańczam mobile…');

  // Realizacje
  const s4 = sec('Realizacje', 24, 88);
  s4.appendChild(kicker('Realizacje')); gap(s4, 20);
  const rh = fillW(s4, T('Efekty widać. Zobacz sam.', { f: 'Fraunces', s: 'Light', size: 37, lh: 100, ls: -3 })); accent(rh, 'Zobacz sam.');
  gap(s4, 20);
  const arr = AL('HORIZONTAL', { itemSpacing: 10, name: 'strzałki' }); for (const a of ['←', '→']) { const c = AL('HORIZONTAL', { primaryAxisAlignItems: 'CENTER', counterAxisAlignItems: 'CENTER', cornerRadius: 999 }); fixedSize(c, 56, 56); c.strokes = [P('linia', 0.2)]; c.appendChild(T(a, { size: 20 })); arr.appendChild(c); } s4.appendChild(arr);
  gap(s4, 30);
  const strip = AL('HORIZONTAL', { itemSpacing: 14, name: 'Pas zdjęć (przewijany w bok)' }); strip.clipsContent = false; s4.appendChild(strip);
  for (const [re, t, wd] of [[/^Realizacja — Polerowanie/, 'Polerowanie lakieru', 287], [/^Realizacja — Zmiana koloru/, 'Zmiana koloru folią', 522]]) {
    const f = AL('VERTICAL', { primaryAxisAlignItems: 'MAX', paddingLeft: 18, paddingRight: 18, paddingBottom: 18, cornerRadius: 20, name: 'Realizacja — ' + t, clipsContent: true }); fixedSize(f, wd, 359); f.fills = imgF(findImg(re));
    const o = figma.createRectangle(); f.appendChild(o); o.layoutPositioning = 'ABSOLUTE'; o.resize(wd, 359); o.constraints = { horizontal: 'STRETCH', vertical: 'STRETCH' }; o.fills = [{ type: 'GRADIENT_LINEAR', gradientTransform: [[0, 1, 0], [-1, 0, 1]], gradientStops: [{ position: 0.55, color: { r: 0, g: 0, b: 0, a: 0 } }, { position: 1, color: { r: 0, g: 0, b: 0, a: 0.8 } }] }];
    f.appendChild(T(t, { f: 'Fraunces', size: 20, ls: -1 })); strip.appendChild(f);
  }
  gap(s4, 24);
  const bar = figma.createFrame(); bar.name = 'postęp'; bar.resize(354, 2); bar.fills = [P('linia', 0.2)]; s4.appendChild(bar); bar.layoutSizingHorizontal = 'FILL'; const bi = figma.createRectangle(); bi.resize(90, 2); bi.fills = [P(OR)]; bar.appendChild(bi);

  // Polecenia
  const s5 = sec('Polecenia', 88, 88); s5.counterAxisAlignItems = 'CENTER';
  s5.fills = [{ type: 'GRADIENT_RADIAL', gradientTransform: [[0.7, 0, 0.15], [0, 0.6, 0.1]], gradientStops: [{ position: 0, color: { r: 1, g: 0.51, b: 0, a: 0.12 } }, { position: 1, color: { r: 1, g: 0.51, b: 0, a: 0 } }] }];
  s5.appendChild(kicker('Polecenia', true)); gap(s5, 20);
  const gi = fillW(s5, T('Zaufaj doświadeczniu', { f: 'Fraunces', s: 'Light', size: 64, lh: 88, ls: -5, align: 'CENTER' })); accent(gi, 'doświadeczniu');
  gap(s5, 10);
  const st = figma.createLine(); st.name = 'szew'; st.resize(300, 0); st.strokes = [P(OR)]; st.strokeWeight = 2.5; st.dashPattern = [12, 9]; st.strokeCap = 'ROUND'; s5.appendChild(st);
  gap(s5, 30);
  fillW(s5, T('Lorem ipsum dolor sit amet consectetur adipisicing elit. Nihil accusantium in dolore pariatur! Reprehenderit, magni voluptatibus laborum sequi molestiae quidem provident modi, nulla alias unde, asperiores adipisci totam ad. Nam!', { size: 16.5, lh: 160, c: 'tekst/drugi', align: 'CENTER' }));
  gap(s5, 30); s5.appendChild(btn(b1, 'Zadzwoń i porozmawiajmy'));

  // O nas + proces
  const s6 = sec('O nas + Jak pracujemy', 88, 88);
  const ai = AL('VERTICAL', { primaryAxisAlignItems: 'MAX', paddingLeft: 18, paddingBottom: 14, cornerRadius: 20, name: 'Zdjęcie studia', clipsContent: true }); fixedSize(ai, 354, 319); ai.fills = imgF(findImg(/^Zdjęcie pracowni/)); s6.appendChild(ai); ai.layoutSizingHorizontal = 'FILL';
  ai.appendChild(T('Studio · Komorniki', { f: 'Geist Mono', size: 11, ls: 12, upper: true, c: 'tekst/drugi' }));
  gap(s6, 30); s6.appendChild(kicker('O nas')); gap(s6, 20);
  const ah = fillW(s6, T('Małe studio, duża uwaga.', { f: 'Fraunces', s: 'Light', size: 37, lh: 100, ls: -3 })); accent(ah, 'duża uwaga.');
  gap(s6, 20);
  fillW(s6, T('Od 2014 roku zajmujemy się detailingiem w Komornikach. Każdemu autu poświęcamy tyle uwagi, ile potrzebuje — bez pośpiechu i bez gotowych szablonów.', { size: 16.5, lh: 160, c: 'tekst/drugi' }));
  gap(s6, 24);
  const pr = AL('VERTICAL', { paddingLeft: 20, paddingRight: 20, paddingTop: 18, paddingBottom: 18, cornerRadius: 18, name: 'Mylna25.pl — podświetlony link' }); pr.fills = [P('sklep/cobalt', 0.14)]; pr.strokes = [P('sklep/cobalt-tekst', 0.22)]; s6.appendChild(pr); pr.layoutSizingHorizontal = 'FILL';
  const prt = fillW(pr, T('Pracujemy wyłącznie na renomowanych produktach. Zaopatrujemy się w nie w sklepie Mylna25.pl ↗ — naszej drugiej firmie.', { size: 16, lh: 155, c: 'tekst/drugi' }));
  prt.setRangeFontName(0, 48, { family: 'Geist', style: 'SemiBold' }); prt.setRangeFills(0, 48, [P('tekst/główny')]); const mi = prt.characters.indexOf('Mylna25.pl ↗'); prt.setRangeFills(mi, mi + 12, [P('sklep/cobalt-tekst')]); prt.setRangeFontName(mi, mi + 12, { family: 'Geist', style: 'SemiBold' });
  gap(s6, 20); s6.appendChild(T('Poznaj naszą historię →', { s: 'Medium', size: 16 }));
  gap(s6, 80); s6.appendChild(kicker('Jak pracujemy')); gap(s6, 20);
  const ph = fillW(s6, T('Od telefonu do odbioru.', { f: 'Fraunces', s: 'Light', size: 37, lh: 100, ls: -3 })); accent(ph, 'do odbioru.');
  gap(s6, 34);
  const steps = [['1', 'Rozmowa i poznanie potrzeb', 'Spokojna rozmowa bez narzucania własnej opinii. Dopytujemy i słuchamy, czego potrzebujesz — zamiast gotowych pakietów wspólnie analizujemy potrzeby. To podstawa usługi szytej na miarę.'], ['2', 'Propozycja rozwiązania', 'Proponujemy kompleksowe rozwiązanie dopasowane do Ciebie i wspólnie szukamy złotego środka.'], ['3', 'Wycena', 'Ustalamy kwotę za każdą usługę lub jej część — wiesz, za co płacisz.'], ['4', 'Termin', 'Ustalamy termin dogodny dla obu stron.'], ['5', 'Realizacja i odbiór', 'Wykonujemy prace, a przy odbiorze razem oglądamy efekt.']];
  steps.forEach(([n, h, p], i) => { const s = AL('HORIZONTAL', { itemSpacing: 18, paddingBottom: i < 4 ? 34 : 0, name: 'Krok ' + n }); s6.appendChild(s); s.layoutSizingHorizontal = 'FILL'; const c = AL('HORIZONTAL', { primaryAxisAlignItems: 'CENTER', counterAxisAlignItems: 'CENTER', cornerRadius: 999 }); fixedSize(c, 52, 52); c.strokes = [P(OR)]; c.strokeWeight = 1.5; c.appendChild(T(n, { f: 'Fraunces', s: 'Light Italic', size: 26, c: OR })); s.appendChild(c); const tx = AL('VERTICAL', { itemSpacing: 8, paddingTop: 4 }); s.appendChild(tx); tx.layoutSizingHorizontal = 'FILL'; fillW(tx, T(h, { f: 'Fraunces', size: 22, lh: 110, ls: -2 })); fillW(tx, T(p, { size: 15.5, lh: 160, c: 'tekst/drugi' })); });

  // Kontakt
  const s7 = sec('Kontakt', 0, 88);
  s7.appendChild(kicker('Kontakt')); gap(s7, 20);
  const kh = fillW(s7, T('Tu mógłby być formularz kontaktowy. Ale my wolimy rozmawiać.', { f: 'Fraunces', s: 'Light', size: 37, lh: 100, ls: -3 })); accent(kh, 'wolimy rozmawiać.');
  gap(s7, 20); fillW(s7, T('Wierzymy, że najlepsze pomysły zaczynają się od rozmowy, a nie od wypełniania kolejnych rubryk.', { size: 16.5, lh: 160, c: 'tekst/drugi' }));
  gap(s7, 24); s7.appendChild(T('+48 733 222 954', { f: 'Fraunces', s: 'Light', size: 38, ls: -4, name: 'telefon' }));
  gap(s7, 28);
  const dl = AL('VERTICAL', { name: 'adres i godziny' }); s7.appendChild(dl); dl.layoutSizingHorizontal = 'FILL'; border(dl, P('linia', 0.2), { t: 1 });
  for (const [a, b] of [['Adres', 'ul. Poznańska 107\nKomorniki'], ['Godziny otwarcia', '8:00–16:00']]) { const d = AL('VERTICAL', { itemSpacing: 8, paddingTop: 18, paddingBottom: 18 }); border(d, P('linia', 0.1), { b: 1 }); d.appendChild(T(a, { f: 'Geist Mono', size: 11, ls: 14, upper: true, c: 'tekst/trzeci' })); d.appendChild(T(b, { size: 17, lh: 145 })); dl.appendChild(d); d.layoutSizingHorizontal = 'FILL'; }
  gap(s7, 26);
  const kb = AL('HORIZONTAL', { itemSpacing: 10 }); kb.layoutWrap = 'WRAP'; kb.counterAxisSpacing = 10; kb.appendChild(btn(b1, 'Zadzwoń teraz')); kb.appendChild(btn(b2, 'Wyznacz trasę')); s7.appendChild(kb); kb.layoutSizingHorizontal = 'FILL';
  gap(s7, 30);
  const map = AL('VERTICAL', { primaryAxisAlignItems: 'MAX', paddingLeft: 16, paddingBottom: 16, cornerRadius: 20, name: 'Mapa Google' }); fixedSize(map, 354, 340); map.fills = [P('tło/karta-2')]; map.strokes = [P('linia', 0.1)]; s7.appendChild(map); map.layoutSizingHorizontal = 'FILL';
  const mt = T('Tu jest interaktywna mapa Google', { f: 'Geist Mono', size: 11, c: 'tekst/trzeci' }); map.appendChild(mt); mt.layoutPositioning = 'ABSOLUTE'; mt.x = 177 - mt.width / 2; mt.y = 160;
  const pin = AL('HORIZONTAL', { paddingLeft: 14, paddingRight: 14, paddingTop: 9, paddingBottom: 9, cornerRadius: 999 }); pin.fills = [P(OR)]; pin.appendChild(T('Poznańska 107', { f: 'Geist Mono', s: 'Medium', size: 11, ls: 8, upper: true, c: 'tło/strona' })); map.appendChild(pin);

  // Stopka
  const s8 = sec('Stopka — Dwie firmy. Jeden dach.', 64, 110); border(s8, P('linia', 0.1), { t: 1 });
  s8.appendChild(kicker('Pod jednym dachem')); gap(s8, 18);
  const f2 = fillW(s8, T('Dwie firmy. Jeden dach.', { f: 'Fraunces', s: 'Light', size: 37, lh: 100, ls: -3 })); accent(f2, 'Jeden dach.');
  gap(s8, 16); fillW(s8, T('Usługi detailingowe i sklep z artykułami detailingowymi — prowadzimy oba. Przechodź między nimi jednym kliknięciem.', { size: 16, lh: 160, c: 'tekst/drugi' }));
  gap(s8, 30);
  for (const isShop of [false, true]) {
    const p = AL('VERTICAL', { itemSpacing: 44, paddingLeft: 26, paddingRight: 26, paddingTop: 26, paddingBottom: 26, cornerRadius: 26, name: isShop ? 'Kafel — Sklep Mylna25' : 'Kafel — Usługi (jesteś tutaj)' });
    if (isShop) p.fills = [{ type: 'GRADIENT_LINEAR', gradientTransform: [[1, 0.6, -0.2], [-0.6, 1, 0.3]], gradientStops: [{ position: 0, color: { r: 0.04, g: 0.24, b: 0.48, a: 1 } }, { position: 0.6, color: { r: 0, g: 0.357, b: 0.733, a: 1 } }, { position: 1, color: { r: 0.12, g: 0.47, b: 0.88, a: 1 } }] }];
    else { p.fills = [P('tło/karta')]; p.strokes = [P('linia', 0.2)]; }
    s8.appendChild(p); p.layoutSizingHorizontal = 'FILL';
    const top = AL('HORIZONTAL', { primaryAxisAlignItems: 'SPACE_BETWEEN', counterAxisAlignItems: 'MIN' }); p.appendChild(top); top.layoutSizingHorizontal = 'FILL'; top.appendChild(logo(isShop ? 'MYLNA' : 'POZNAŃSKA', isShop ? '25' : '107', 1.15));
    const chip = AL('HORIZONTAL', { itemSpacing: 7, counterAxisAlignItems: 'CENTER', paddingLeft: 12, paddingRight: 12, paddingTop: 7, paddingBottom: 7, cornerRadius: 999 }); chip.strokes = [isShop ? { type: 'SOLID', color: { r: 1, g: 1, b: 1 }, opacity: 0.45 } : P('linia', 0.2)]; const d = figma.createEllipse(); d.resize(6, 6); d.fills = [isShop ? { type: 'SOLID', color: { r: 1, g: 1, b: 1 } } : P(OR)]; chip.appendChild(d); chip.appendChild(T(isShop ? 'Sklep' : 'Jesteś tutaj', { f: 'Geist Mono', size: 10, ls: 10, upper: true })); top.appendChild(chip);
    const b = AL('VERTICAL', { itemSpacing: 10 }); p.appendChild(b); b.layoutSizingHorizontal = 'FILL';
    fillW(b, T(isShop ? 'Sklep z artykułami detailingowymi' : 'Usługi detailingowe', { f: 'Fraunces', s: 'Light', size: 28, lh: 105, ls: -3 }));
    fillW(b, T(isShop ? 'Renomowana chemia i akcesoria — te same, na których pracujemy w pracowni.' : 'Polerowanie, folie, renowacja skóry, wygłuszanie. Od 2014 roku w Komornikach.', { size: 15, lh: 155, c: isShop ? 'tekst/główny' : 'tekst/drugi', op: isShop ? 0.82 : 1 }));
    b.appendChild(T(isShop ? 'Przejdź do Mylna25.pl ↗' : 'Wróć na górę →', { s: 'SemiBold', size: 15 }));
    gap(s8, 14);
  }
  gap(s8, 30);
  const fc0 = AL('VERTICAL', { itemSpacing: 16, paddingTop: 36, name: 'Linki' }); border(fc0, P('linia', 0.1), { t: 1 }); s8.appendChild(fc0); fc0.layoutSizingHorizontal = 'FILL';
  fc0.appendChild(logo('POZNAŃSKA', '107', 1)); fc0.appendChild(T('Studio detailingu w Komornikach.\nOd 2014 roku.', { size: 15, lh: 150, c: 'tekst/trzeci' }));
  for (const [h, items] of [['Nawigacja', ['Usługi', 'Realizacje', 'O nas', 'Kontakt']], ['Usługi', ['Wnętrze', 'Zewnątrz', 'Wygłuszanie', 'Sklep Mylna25.pl ↗']], ['Kontakt', ['+48 733 222 954', 'ul. Poznańska 107, Komorniki', '8:00–16:00']]]) { const c = AL('VERTICAL', { itemSpacing: 10, paddingTop: 22 }); c.appendChild(T(h, { f: 'Geist Mono', s: 'Medium', size: 11, ls: 14, upper: true, c: 'tekst/trzeci' })); for (const it of items) c.appendChild(T(it, { size: 15.5, c: 'tekst/drugi' })); fc0.appendChild(c); }
  gap(s8, 30);
  const lg = AL('VERTICAL', { itemSpacing: 6, paddingTop: 20, name: 'Prawa' }); border(lg, P('linia', 0.1), { t: 1 }); s8.appendChild(lg); lg.layoutSizingHorizontal = 'FILL';
  lg.appendChild(T('© 2026 Poznańska 107. Wszelkie prawa zastrzeżone.', { size: 12.5, c: 'tekst/trzeci' })); lg.appendChild(T('Krzysztof Zalewski · Koncept B', { size: 12.5, c: 'tekst/trzeci' }));

  // elementy przypięte do ekranu (pierwszy ekran 390×844)
  const cb = AL('HORIZONTAL', { itemSpacing: 10, name: 'Pasek „Zadzwoń” (przypięty do dołu ekranu)' }); M.appendChild(cb); cb.layoutPositioning = 'ABSOLUTE';
  const cbb = btn(b1, 'Zadzwoń  ·  733 222 954'); cb.appendChild(cbb); cbb.resize(296, cbb.height); cbb.primaryAxisAlignItems = 'CENTER';
  const pinb = AL('HORIZONTAL', { primaryAxisAlignItems: 'CENTER', counterAxisAlignItems: 'CENTER', cornerRadius: 999, name: 'mapa' }); fixedSize(pinb, 58, 58); pinb.fills = [{ type: 'SOLID', color: { r: 0.08, g: 0.08, b: 0.09 }, opacity: 0.92 }]; pinb.strokes = [P('linia', 0.2)]; pinb.appendChild(T('⌖', { size: 20 })); cb.appendChild(pinb);
  cb.x = 12; cb.y = 844 - 12 - cb.height;
  const fab = AL('HORIZONTAL', { itemSpacing: 10, counterAxisAlignItems: 'CENTER', paddingLeft: 5, paddingRight: 14, paddingTop: 5, paddingBottom: 5, cornerRadius: 999, name: 'Plakietka sklepu (przypięta)' }); fab.fills = [{ type: 'SOLID', color: { r: 0.07, g: 0.07, b: 0.08 }, opacity: 0.9 }]; fab.strokes = [{ type: 'SOLID', color: { r: 1, g: 1, b: 1 }, opacity: 0.14 }];
  const num = AL('HORIZONTAL', { primaryAxisAlignItems: 'CENTER', counterAxisAlignItems: 'CENTER', cornerRadius: 999 }); fixedSize(num, 36, 36); num.fills = [P('sklep/cobalt')]; num.appendChild(T('25', { f: 'Archivo', s: 'Black', size: 15 })); fab.appendChild(num);
  fab.appendChild(T('SKLEP', { f: 'Geist Mono', size: 11, ls: 16, c: 'tekst/drugi' })); fab.appendChild(T('↗', { size: 14, c: 'sklep/cobalt-tekst' }));
  M.appendChild(fab); fab.layoutPositioning = 'ABSOLUTE'; fab.x = 390 - 10 - fab.width; fab.y = 844 - 96 - fab.height;
  say('Wersja B: mobile gotowe.');

  // --- rozwinięte menu „Usługi” ---
  const oldDd = page.findOne(n => n.type === 'FRAME' && n.name === 'Desktop — menu Usługi rozwinięte (wersja B)'); if (oldDd) oldDd.remove();
  const DD = AL('VERTICAL', { name: 'Desktop — menu Usługi rozwinięte (wersja B)', clipsContent: true }); DD.resize(1440, 100); DD.counterAxisSizingMode = 'FIXED'; DD.primaryAxisSizingMode = 'AUTO'; DD.fills = [P('tło/strona')];
  page.appendChild(DD); DD.x = M.x + 390 + 160; DD.y = 0;
  const tbC = D.children[0].clone(); DD.appendChild(tbC); tbC.layoutSizingHorizontal = 'FILL';
  const heroC = D.children[1].clone(); DD.appendChild(heroC); heroC.layoutSizingHorizontal = 'FILL';
  const navItem = heroC.findOne(n => n.type === 'TEXT' && n.characters.startsWith('Usługi')); if (navItem) { navItem.characters = 'Usługi ⌃'; navItem.fills = [P('tekst/główny')]; if (navItem.parent) navItem.parent.fills = [P('linia', 0.12)]; }
  const mega = AL('VERTICAL', { name: 'Megamenu — Usługi', itemSpacing: 0, paddingLeft: 64, paddingRight: 64, paddingTop: 44, paddingBottom: 30 }); mega.fills = [{ type: 'SOLID', color: hex('0C0C0D') }]; border(mega, P('linia', 0.1), { t: 1, b: 1 });
  mega.effects = [{ type: 'DROP_SHADOW', color: { r: 0, g: 0, b: 0, a: 0.8 }, offset: { x: 0, y: 50 }, radius: 80, spread: -30, visible: true, blendMode: 'NORMAL' }];
  DD.appendChild(mega); mega.layoutPositioning = 'ABSOLUTE'; mega.resize(1440, 10); mega.counterAxisSizingMode = 'FIXED'; mega.primaryAxisSizingMode = 'AUTO'; mega.x = 0; mega.y = tbC.height + 84;
  const grid = AL('HORIZONTAL', { itemSpacing: 52, name: 'kolumny' }); mega.appendChild(grid); grid.layoutSizingHorizontal = 'FILL';
  const groups = [['Wnętrze', '02', ['Kompleksowa pielęgnacja wnętrza', 'Renowacja tapicerki skórzanej']], ['Zewnątrz', '06', ['Zabezpieczenie lakieru', 'Zmiana koloru folią', 'Polerowanie lakieru', 'Korekta reflektorów', 'Usuwanie wgnieceń', 'Przyciemnianie szyb']], ['Wygłuszanie', '01', ['Wygłuszanie / wyciszanie pojazdu']]];
  for (const [g, n, items] of groups) {
    const c = AL('VERTICAL', { name: g }); grid.appendChild(c); c.layoutSizingHorizontal = 'FILL';
    const h = AL('HORIZONTAL', { itemSpacing: 12, counterAxisAlignItems: 'BASELINE', paddingBottom: 18 }); border(h, P('linia', 0.1), { b: 1 }); h.appendChild(T(g, { f: 'Fraunces', s: 'Light Italic', size: 32, ls: -2 })); h.appendChild(T(n, { f: 'Geist Mono', size: 11, ls: 14, c: OR })); c.appendChild(h); h.layoutSizingHorizontal = 'FILL'; gap(c, 8);
    for (const it of items) {
      const hot = it === 'Renowacja tapicerki skórzanej';
      const r = AL('HORIZONTAL', { itemSpacing: 12, counterAxisAlignItems: 'CENTER', paddingTop: 10, paddingBottom: 10, name: hot ? it + ' (najechane)' : it });
      if (hot) { const dsh = figma.createRectangle(); dsh.resize(18, 1); dsh.fills = [P(OR)]; r.appendChild(dsh); }
      r.appendChild(T(it, { size: 16, c: hot ? 'tekst/główny' : 'tekst/drugi' }));
      if (hot) { const bd = AL('HORIZONTAL', { paddingLeft: 9, paddingRight: 9, paddingTop: 3, paddingBottom: 3, cornerRadius: 999 }); bd.fills = [P(OR)]; bd.appendChild(T('Specjalność', { f: 'Geist Mono', s: 'Medium', size: 10, ls: 8, upper: true, c: 'tło/strona' })); r.appendChild(bd); }
      c.appendChild(r);
    }
  }
  const prev = AL('VERTICAL', { primaryAxisAlignItems: 'MAX', paddingLeft: 18, paddingRight: 18, paddingBottom: 16, cornerRadius: 22, name: 'Podgląd usługi (zdjęcie)', clipsContent: true }); fixedSize(prev, 320, 330); prev.fills = imgF(imageFrom(D.findOne(n => n.type === 'FRAME' && n.name.startsWith('Przed / po'))));
  const po = figma.createRectangle(); prev.appendChild(po); po.layoutPositioning = 'ABSOLUTE'; po.resize(320, 330); po.constraints = { horizontal: 'STRETCH', vertical: 'STRETCH' }; po.fills = [{ type: 'GRADIENT_LINEAR', gradientTransform: [[0, 1, 0], [-1, 0, 1]], gradientStops: [{ position: 0.5, color: { r: 0, g: 0, b: 0, a: 0 } }, { position: 1, color: { r: 0, g: 0, b: 0, a: 0.75 } }] }];
  prev.appendChild(T('Renowacja tapicerki skórzanej', { f: 'Fraunces', size: 22, ls: -1 })); grid.appendChild(prev);
  gap(mega, 30);
  const shop = AL('HORIZONTAL', { primaryAxisAlignItems: 'SPACE_BETWEEN', counterAxisAlignItems: 'CENTER', paddingLeft: 22, paddingRight: 22, paddingTop: 16, paddingBottom: 16, cornerRadius: 999, name: 'Pasek — druga firma' });
  shop.fills = [{ type: 'GRADIENT_LINEAR', gradientTransform: [[1, 0, 0], [0, 1, 0]], gradientStops: [{ position: 0, color: { r: 0, g: 0.357, b: 0.733, a: 0.28 } }, { position: 1, color: { r: 0, g: 0.357, b: 0.733, a: 0.06 } }] }]; shop.strokes = [P('sklep/cobalt-tekst', 0.25)];
  mega.appendChild(shop); shop.layoutSizingHorizontal = 'FILL';
  const sht = T('DRUGA FIRMA   Szukasz chemii i akcesoriów do własnego auta? Zajrzyj do sklepu Mylna25.pl ↗', { size: 15, c: 'tekst/drugi' }); sht.setRangeFills(0, 11, [P('sklep/cobalt-tekst')]); sht.setRangeFontName(0, 11, { family: 'Geist Mono', style: 'Medium' }); const si = sht.characters.indexOf('Mylna25.pl'); sht.setRangeFills(si, sht.characters.length, [P('sklep/cobalt-tekst')]); sht.setRangeFontName(si, sht.characters.length, { family: 'Geist', style: 'SemiBold' }); shop.appendChild(sht);
  shop.appendChild(T('Umów rozmowę →', { s: 'Medium', size: 15 }));
  say('Wersja B: menu rozwinięte gotowe.');
}

// ============================================================
// CZĘŚĆ A — nowa strona: desktop, mobile, menu
// ============================================================
async function partA() {
  say('Wersja A: buduję…');
  let page = figma.root.children.find(p => p.name === 'Strona główna — wersja A');
  if (!page) { page = figma.createPage(); page.name = 'Strona główna — wersja A'; }
  await figma.setCurrentPageAsync(page);
  for (const c of [...page.children]) c.remove();

  // kroje
  const avail = await figma.listAvailableFontsAsync();
  const has = (fam, st) => avail.some(f => f.fontName.family === fam && f.fontName.style === st);
  const BODY = has('Instrument Sans', 'Regular') ? 'Instrument Sans' : 'Inter';
  const bodyStyle = (w) => BODY === 'Inter' ? ({ 400: 'Regular', 500: 'Medium', 600: 'Semi Bold' })[w] : ({ 400: 'Regular', 500: 'Medium', 600: 'SemiBold' })[w];
  await loadFonts([[BODY, bodyStyle(400)], [BODY, bodyStyle(500)], [BODY, bodyStyle(600)], ['Archivo', 'Black'], ['Archivo', 'ExtraBold'], ['Archivo', 'Bold'], ['Archivo', 'SemiBold'], ['Geist Mono', 'Regular'], ['Geist Mono', 'Medium']]);
  if (BODY === 'Inter') LOG.push('Brak kroju Instrument Sans w Figmie — tekst podstawowy w Inter.');

  // zmienne kolorów wersji A
  const cols = await figma.variables.getLocalVariableCollectionsAsync();
  let colA = cols.find(c => c.name === 'Kolory — Droga');
  const defs = [['tło/strona', '#FFFFFF', ['FRAME_FILL', 'SHAPE_FILL']], ['tło/kość', '#F2F1EE', ['FRAME_FILL', 'SHAPE_FILL']], ['tekst/czerń', '#0A0A0A', ['TEXT_FILL', 'FRAME_FILL', 'SHAPE_FILL', 'STROKE_COLOR']], ['tekst/drugi', '#4F4D49', ['TEXT_FILL']], ['tekst/trzeci', '#85827C', ['TEXT_FILL']], ['linia', '#DCDAD5', ['STROKE_COLOR', 'FRAME_FILL', 'SHAPE_FILL']], ['akcent/czerwień (Guards Red)', '#C8102E', ['FRAME_FILL', 'SHAPE_FILL', 'TEXT_FILL', 'STROKE_COLOR']], ['sklep/cobalt', '#005BBB', ['FRAME_FILL', 'SHAPE_FILL', 'TEXT_FILL', 'STROKE_COLOR']], ['sklep/cobalt-jasny', '#E3EDF9', ['FRAME_FILL', 'SHAPE_FILL']]];
  if (!colA) { colA = figma.variables.createVariableCollection('Kolory — Droga'); colA.renameMode(colA.modes[0].modeId, 'Jasny'); }
  const modeA = colA.modes[0].modeId;
  const all = await figma.variables.getLocalVariablesAsync('COLOR');
  const VA = {};
  for (const [n, h, s] of defs) { let v = all.find(x => x.variableCollectionId === colA.id && x.name === n); if (!v) { v = figma.variables.createVariable(n, colA, 'COLOR'); v.scopes = s; } v.setValueForMode(modeA, hex(h)); VA[n] = v; }
  const P = (name, op = 1) => { const c = VA[name].valuesByMode[modeA]; return figma.variables.setBoundVariableForPaint({ type: 'SOLID', color: { r: c.r, g: c.g, b: c.b }, opacity: op }, 'color', VA[name]); };
  const RED = 'akcent/czerwień (Guards Red)', INK = 'tekst/czerń';
  const WHITE = { type: 'SOLID', color: { r: 1, g: 1, b: 1 } };

  const T = (str, o = {}) => { const t = figma.createText(); const fam = o.f || BODY; const st = o.s || (fam === BODY ? bodyStyle(o.w || 400) : 'Regular'); t.fontName = { family: fam, style: st }; t.characters = str; t.fontSize = o.size || 17; t.fills = [o.white ? WHITE : P(o.c || 'tekst/drugi', o.op || 1)]; if (o.lh) t.lineHeight = { unit: 'PERCENT', value: o.lh }; if (o.ls !== undefined) t.letterSpacing = { unit: 'PERCENT', value: o.ls }; if (o.upper) t.textCase = 'UPPER'; if (o.align) t.textAlignHorizontal = o.align; if (o.name) t.name = o.name; if (o.opacity) t.opacity = o.opacity; return t; };
  const H = (str, size, o = {}) => T(str, Object.assign({ f: 'Archivo', s: 'ExtraBold', size, lh: o.lh || 100, ls: o.ls !== undefined ? o.ls : -2.4, c: o.c || INK }, o));
  const MONO = (str, o = {}) => T(str, Object.assign({ f: 'Geist Mono', s: 'Medium', size: 12, ls: 14, upper: true, c: 'tekst/drugi' }, o));
  const skew = (col) => { const v = polyVector('znacznik', 10, 10, [[2, 0], [10, 0], [8, 10], [0, 10]]); v.fills = [col]; return v; };
  const eyebrow = (txt, o = {}) => { const e = AL('HORIZONTAL', { itemSpacing: 10, counterAxisAlignItems: 'CENTER', name: 'eyebrow' }); e.appendChild(skew(P(RED))); e.appendChild(MONO(txt, o)); return e; };
  const btnBox = (label, o = {}) => { const b = AL('HORIZONTAL', { itemSpacing: 12, counterAxisAlignItems: 'CENTER', paddingLeft: 26, paddingRight: 26, paddingTop: 18, paddingBottom: 18, name: 'Przycisk — ' + label }); b.fills = o.ghost ? [] : [o.bg || P(RED)]; if (o.ghost) { b.strokes = [P(INK)]; b.strokeWeight = 1.5; } const ic = figma.createNodeFromSvg(`<svg width="20" height="20" viewBox="0 0 24 24" fill="none"><path d="M5 4h3.5l1.8 4.6-2.3 1.5a11 11 0 0 0 5.9 5.9l1.5-2.3L20 15.5V19a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z" stroke="${o.ghost ? '#0A0A0A' : '#FFFFFF'}" stroke-width="1.75" stroke-linejoin="round"/></svg>`); if (!o.noIcon) b.appendChild(ic); else ic.remove(); b.appendChild(T(label, { f: 'Archivo', s: 'Bold', size: 14, ls: 6, upper: true, white: !o.ghost, c: INK })); if (o.small) { const s = T(o.small, { f: 'Geist Mono', size: 12, ls: 4, white: !o.ghost, c: INK, opacity: 0.85 }); const sep = figma.createRectangle(); sep.resize(1, 18); sep.fills = [{ type: 'SOLID', color: { r: 1, g: 1, b: 1 }, opacity: 0.35 }]; b.appendChild(sep); b.appendChild(s); } return b; };
  const linkArrow = (label, arrow = '→') => { const l = AL('VERTICAL', { itemSpacing: 6, name: 'link — ' + label }); l.appendChild(T(label + '  ' + arrow, { f: 'Archivo', s: 'Bold', size: 14, ls: 6, upper: true, c: INK })); const u = figma.createRectangle(); u.resize(10, 1.5); u.fills = [P(INK)]; l.appendChild(u); u.layoutSizingHorizontal = 'FILL'; return l; };
  const logoA = (top, num, color, s = 1) => { const l = AL('HORIZONTAL', { itemSpacing: 12 * s, counterAxisAlignItems: 'CENTER', name: 'Logo — ' + top + ' ' + num }); const m = figma.createNodeFromSvg(roadSvg(color, 46, 40)); m.resize(46 * s, 40 * s); l.appendChild(m); const t = AL('VERTICAL', { itemSpacing: 4 * s }); const a = T(top, { f: 'Archivo', s: 'ExtraBold', size: 11.5 * s, ls: 9 }); const b = T(num, { f: 'Archivo', s: 'Black', size: 27 * s, lh: 80, ls: -1.5 }); a.fills = b.fills = [{ type: 'SOLID', color: hex(color) }]; t.appendChild(a); t.appendChild(b); l.appendChild(t); return l; };
  const imgFill = (h) => h ? [imgPaint(h)] : [P('tło/kość')];

  // zdjęcia
  const IM = {};
  const want = { hero: ['1780558852670-3f49298ecc1f', 1300], leather: ['1781281209767-d5bcca177f79', 1400], stitch: ['1781281209199-a49600e1fcf0', 900], bmw: ['1787178605268-36282fb87172', 1000], wrap: ['1646531840695-62810bcd1171', 900], head: ['1665944956738-7bde2372622d', 1000], dash: ['1771491237218-cbd4a707497e', 1000], drops: ['1770700391793-22fc46041c2b', 1000], door: ['1599836653544-c39c4666e627', 900], copper: ['1699078042053-ecd9166d3f26', 900], about: ['1708805282695-ef186db20192', 1000], ppf: ['1617898528081-20d57598d40d', 400], blue: ['1632605157148-6313421c504b', 400], dent: ['1788030467582-663f136ce63f', 400], tint: ['1690022676526-2762ac826843', 400] };
  for (const k of Object.keys(want)) IM[k] = await imgHash(want[k][0], want[k][1]);
  say('Wersja A: zdjęcia pobrane.');

  // ---------------- DESKTOP A ----------------
  const DA = AL('VERTICAL', { name: 'Strona główna — wersja A (1440)', clipsContent: true }); DA.resize(1440, 100); DA.counterAxisSizingMode = 'FIXED'; DA.primaryAxisSizingMode = 'AUTO'; DA.fills = [P('tło/strona')]; page.appendChild(DA); DA.x = 0; DA.y = 0;
  const section = (name, o = {}) => { const s = AL('VERTICAL', { name, paddingLeft: o.px !== undefined ? o.px : 56, paddingRight: o.px !== undefined ? o.px : 56, paddingTop: o.pt !== undefined ? o.pt : 130, paddingBottom: o.pb !== undefined ? o.pb : 130 }); if (o.bg) s.fills = [o.bg]; DA.appendChild(s); s.layoutSizingHorizontal = 'FILL'; return s; };
  const headRow = (parent, eb, title, para, o = {}) => { const r = AL('HORIZONTAL', { itemSpacing: 88, counterAxisAlignItems: 'MAX', name: 'nagłówek sekcji' }); parent.appendChild(r); r.layoutSizingHorizontal = 'FILL'; const l = AL('VERTICAL', { itemSpacing: 20 }); r.appendChild(l); l.resize(540, 10); l.counterAxisSizingMode = 'FIXED'; l.primaryAxisSizingMode = 'AUTO'; if (eb) l.appendChild(eyebrow(eb, o.dark ? { c: 'tekst/trzeci' } : {})); fillW(l, H(title, 52, { white: o.dark })); if (para) { fillW(r, T(para, { size: 17, lh: 160, white: o.dark, opacity: o.dark ? 0.75 : undefined })); } gap(parent, 64); return r; };

  function topbar(parent, mobile) {
    const tb = AL('HORIZONTAL', { name: 'Pasek górny — przełącznik firm', primaryAxisAlignItems: 'SPACE_BETWEEN', counterAxisAlignItems: 'CENTER', paddingLeft: mobile ? 0 : 56, paddingRight: mobile ? 0 : 56 }); tb.fills = [P(INK)]; tb.resize(mobile ? 390 : 1440, 42); tb.counterAxisSizingMode = 'FIXED'; parent.appendChild(tb); tb.layoutSizingHorizontal = 'FILL';
    const br = AL('HORIZONTAL', { name: 'firmy', counterAxisAlignItems: 'CENTER' }); tb.appendChild(br); br.counterAxisSizingMode = 'FIXED'; br.resize(10, 42); br.primaryAxisSizingMode = 'AUTO'; if (mobile) br.layoutSizingHorizontal = 'FILL';
    if (!mobile) { const lb = AL('HORIZONTAL', { paddingRight: 16, counterAxisAlignItems: 'CENTER' }); border(lb, { type: 'SOLID', color: hex('2B2B2B') }, { r: 1 }); lb.appendChild(MONO('Nasze firmy', { size: 11, c: 'tekst/trzeci', s: 'Regular' })); br.appendChild(lb); lb.layoutSizingVertical = 'FILL'; }
    for (const [name, tag, on] of [['Poznańska 107', 'Usługi', true], ['Mylna25', 'Sklep', false]]) {
      const o = AL('HORIZONTAL', { itemSpacing: 10, counterAxisAlignItems: 'CENTER', primaryAxisAlignItems: 'CENTER', paddingLeft: 18, paddingRight: 18, name: on ? 'Usługi (aktywne)' : 'Sklep ↗' });
      o.fills = on ? [{ type: 'SOLID', color: hex('181818') }] : []; border(o, on ? P(RED) : { type: 'SOLID', color: hex('232323') }, on ? { b: 2 } : { r: 1 });
      const d = figma.createEllipse(); d.resize(7, 7); d.fills = [on ? P(RED) : { type: 'SOLID', color: hex('4A90E2') }]; o.appendChild(d);
      o.appendChild(T(name + (on ? '' : ' ↗'), { w: 600, size: 13, white: true })); if (!mobile) o.appendChild(MONO(tag, { size: 10.5, c: 'tekst/trzeci', s: 'Regular' }));
      br.appendChild(o); o.layoutSizingVertical = 'FILL'; if (mobile) o.layoutSizingHorizontal = 'FILL';
    }
    if (!mobile) { const info = AL('HORIZONTAL', { itemSpacing: 26, counterAxisAlignItems: 'CENTER', name: 'kontakt' }); for (const s of ['☎  +48 733 222 954', '⌖  ul. Poznańska 107, Komorniki', '◷  8:00–16:00']) info.appendChild(T(s, { size: 13, white: true, opacity: 0.85 })); tb.appendChild(info); }
    return tb;
  }
  function header(parent, mobile, open) {
    const hd = AL('HORIZONTAL', { name: 'Nagłówek', primaryAxisAlignItems: 'SPACE_BETWEEN', counterAxisAlignItems: 'CENTER', paddingLeft: mobile ? 18 : 56, paddingRight: mobile ? 18 : 56 }); hd.fills = [P('tło/strona')]; border(hd, P('linia'), { b: 1 }); hd.resize(mobile ? 390 : 1440, mobile ? 72 : 80); hd.counterAxisSizingMode = 'FIXED'; parent.appendChild(hd); hd.layoutSizingHorizontal = 'FILL';
    hd.appendChild(logoA('POZNAŃSKA', '107', '#0A0A0A', mobile ? 0.9 : 1));
    if (mobile) { const bg = AL('HORIZONTAL', { primaryAxisAlignItems: 'CENTER', counterAxisAlignItems: 'CENTER', name: 'menu (hamburger)' }); fixedSize(bg, 48, 48); bg.strokes = [P(INK)]; bg.strokeWeight = 1.5; bg.appendChild(T('=', { size: 22, c: INK })); hd.appendChild(bg); return hd; }
    const nav = AL('HORIZONTAL', { itemSpacing: 6, counterAxisAlignItems: 'CENTER', name: 'Menu' }); hd.appendChild(nav);
    for (const n of ['Usługi', 'Realizacje', 'O nas', 'Kontakt']) { const it = AL('VERTICAL', { itemSpacing: 6, paddingLeft: 16, paddingRight: 16, paddingTop: 14, paddingBottom: 8, counterAxisAlignItems: 'MIN', name: n }); it.appendChild(T(n === 'Usługi' ? (open ? 'USŁUGI ⌃' : 'USŁUGI ⌄') : n.toUpperCase(), { f: 'Archivo', s: 'Bold', size: 13.5, ls: 7, c: INK })); const u = figma.createRectangle(); u.resize(10, 2); u.fills = [n === 'Usługi' && open ? P(RED) : { type: 'SOLID', color: { r: 1, g: 1, b: 1 }, opacity: 0 }]; it.appendChild(u); u.layoutSizingHorizontal = 'FILL'; nav.appendChild(it); }
    hd.appendChild(btnBox('Zadzwoń', { small: '733 222 954' }));
    return hd;
  }
  function slantImage(w, h, hash, name, cutTop = 0.18) { const v = polyVector(name, w, h, [[w * cutTop, 0], [w, 0], [w, h], [0, h]]); v.fills = imgFill(hash); return v; }

  topbar(DA, false);
  header(DA, false, false);

  // HERO
  const hero = figma.createFrame(); hero.name = 'Hero'; DA.appendChild(hero); hero.resize(1440, 820); hero.layoutSizingHorizontal = 'FILL'; hero.fills = [P('tło/strona')]; hero.clipsContent = true;
  const rb = figma.createNodeFromSvg(roadSvg('#F2F1EE', 780, 674)); rb.name = 'znak drogi w tle'; hero.appendChild(rb); rb.x = -100; rb.y = 300;
  const hc = AL('VERTICAL', { itemSpacing: 0, name: 'Treść hero' }); hero.appendChild(hc); hc.resize(660, 10); hc.counterAxisSizingMode = 'FIXED'; hc.primaryAxisSizingMode = 'AUTO'; hc.x = 56; hc.y = 92;
  const h1 = fillW(hc, H('Detailing szyty na miarę.', 88, { lh: 98, ls: -2.8, name: 'H1' })); h1.setRangeFills(h1.characters.length - 1, h1.characters.length, [P(RED)]);
  gap(hc, 28); fillW(hc, T('Zaczynamy od rozmowy o Twoim aucie, a nie od cennika. Dopiero kiedy wiemy, czego naprawdę potrzebuje — bierzemy się do pracy.', { size: 20, lh: 155 }));
  gap(hc, 38); const cta = AL('HORIZONTAL', { itemSpacing: 28, counterAxisAlignItems: 'CENTER' }); cta.appendChild(btnBox('Zadzwoń', { small: '+48 733 222 954' })); cta.appendChild(linkArrow('Zobacz realizacje', '↓')); hc.appendChild(cta);
  gap(hc, 120);
  const facts = AL('HORIZONTAL', { name: 'fakty' }); border(facts, P(INK), { t: 1 }); hc.appendChild(facts);
  [['Od 2014', 'na rynku'], ['Komorniki', 'ul. Poznańska 107'], ['8:00–16:00', 'zadzwoń, umów się']].forEach(([b, s], i) => { const f = AL('VERTICAL', { itemSpacing: 4, paddingTop: 16, paddingRight: 28 }); if (i < 2) border(f, P('linia'), { r: 1 }); if (i) f.paddingLeft = 28; f.appendChild(H(b, 26, { ls: -2, lh: 110 })); f.appendChild(T(s, { size: 13.5 })); facts.appendChild(f); });
  const hm = slantImage(640, 720, IM.hero, 'Slider — zdjęcie (skośne cięcie)'); hero.appendChild(hm); hm.x = 744; hm.y = 50;
  const bar1 = polyVector('belka czerwona', 30, 792, [[126, 0].map((v, i) => i ? v : 18), [30, 0], [12, 792], [0, 792]]); bar1.fills = [P(RED)]; hero.appendChild(bar1); bar1.x = 744 - 26 + 0; bar1.y = 14; bar1.vectorPaths = [{ windingRule: 'NONZERO', data: 'M 126 0 L 138 0 L 12 792 L 0 792 Z' }]; bar1.x = 744 - 30;
  const bar2 = polyVector('belka czarna', 4, 792, [[0, 0], [1, 0], [1, 1], [0, 1]]); bar2.vectorPaths = [{ windingRule: 'NONZERO', data: 'M 150 0 L 154 0 L 28 792 L 24 792 Z' }]; bar2.fills = [P(INK)]; hero.appendChild(bar2); bar2.x = 744 - 30; bar2.y = 14;
  const bars = AL('HORIZONTAL', { itemSpacing: 8, name: 'postęp slajdów' }); hero.appendChild(bars); bars.x = 744 + 120; bars.y = 72; for (let i = 0; i < 4; i++) { const r = figma.createRectangle(); r.resize(118, 3); r.fills = [i === 0 ? WHITE : { type: 'SOLID', color: { r: 1, g: 1, b: 1 }, opacity: 0.3 }]; bars.appendChild(r); }
  const cnt = T('01 / 04', { f: 'Geist Mono', size: 12, ls: 10, white: true }); hero.appendChild(cnt); cnt.x = 1384 - 22 - cnt.width; cnt.y = 92;
  const capB = AL('VERTICAL', { itemSpacing: 6, name: 'podpis slajdu' }); capB.appendChild(T('REALIZACJA', { f: 'Geist Mono', size: 12, ls: 10, white: true, opacity: 0.75 })); capB.appendChild(T('Polerowanie lakieru', { f: 'Archivo', s: 'Bold', size: 24, white: true })); hero.appendChild(capB); capB.x = 744 + 124; capB.y = 770 - 22 - capB.height;
  const ctrl = AL('HORIZONTAL', { itemSpacing: 8, name: 'sterowanie' }); for (const s of ['॥', '←', '→']) { const q = AL('HORIZONTAL', { primaryAxisAlignItems: 'CENTER', counterAxisAlignItems: 'CENTER' }); fixedSize(q, 48, 48); q.fills = [{ type: 'SOLID', color: { r: 1, g: 1, b: 1 }, opacity: 0.14 }]; q.strokes = [{ type: 'SOLID', color: { r: 1, g: 1, b: 1 }, opacity: 0.35 }]; q.appendChild(T(s, { size: 18, white: true })); ctrl.appendChild(q); } hero.appendChild(ctrl); ctrl.x = 1384 - 22 - ctrl.width; ctrl.y = 770 - 22 - 48;

  // TAŚMA
  const tk = AL('HORIZONTAL', { itemSpacing: 30, counterAxisAlignItems: 'CENTER', paddingLeft: 30, paddingTop: 20, paddingBottom: 20, name: 'Taśma usług (przewija się)', clipsContent: true }); tk.fills = [P(INK)]; DA.appendChild(tk); tk.layoutSizingHorizontal = 'FILL';
  for (const s of ['Polerowanie lakieru', 'Folia ochronna', 'Zmiana koloru folią', 'Renowacja tapicerki skórzanej', 'Korekta reflektorów', 'Przyciemnianie szyb', 'Usuwanie wgnieceń', 'Wygłuszanie']) { tk.appendChild(T(s.toUpperCase(), { f: 'Archivo', s: 'ExtraBold', size: 15, ls: 8, white: true })); tk.appendChild(skew(P(RED))); }

  // USP
  const s1 = section('Dlaczego Poznańska 107');
  headRow(s1, 'Dlaczego Poznańska 107', 'Małe studio detailingowe. Wielkie efekty.', 'Nie jesteśmy dużą siecią i nie chcemy nią być. Dzięki temu każdy klient i każde auto dostają tyle czasu, ile potrzebują — a Ty rozmawiasz z ludźmi, którzy faktycznie będą przy Twoim aucie pracować.');
  const usp = AL('HORIZONTAL', { name: 'USP — 4 kolumny' }); border(usp, P(INK), { t: 1.5 }); s1.appendChild(usp); usp.layoutSizingHorizontal = 'FILL';
  const uspD = [['01', '2014', 'Doświadczenie od 2014 roku', 'Znamy branżę od lat. Przetrwaliśmy wiele zmieniających się trendów, więc wiemy, co naprawdę się sprawdza.'], ['02', '1:1', 'Indywidualne podejście', 'Mniejsza skala to więcej uwagi dla każdego klienta i każdego auta. Usługa jest szyta na miarę.'], ['03', 'Rozmowa', 'Bliska relacja z klientem', 'Bezpośredni kontakt zamiast anonimowego procesu. To on buduje zaufanie i długą współpracę.'], ['04', 'Polecenia', 'Jakość godna polecenia', 'Nowi klienci przychodzą od dotychczasowych. Tak wygląda zaufanie budowane latami.']];
  uspD.forEach(([n, big, h, p], i) => { const c = AL('VERTICAL', { itemSpacing: 18, paddingTop: 28, paddingRight: 28, paddingLeft: i ? 28 : 0, name: 'USP ' + n }); if (i < 3) border(c, P('linia'), { r: 1 }); usp.appendChild(c); c.layoutSizingHorizontal = 'FILL'; c.appendChild(MONO(n, { c: RED, s: 'Medium' })); fillW(c, T(big, { f: 'Archivo', s: 'Black', size: big.length > 5 ? 46 : 64, ls: -4, lh: 92, c: INK })); gap(c, 40); fillW(c, H(h, 22, { ls: -1, lh: 115 })); fillW(c, T(p, { size: 15.5, lh: 160 })); });

  // SKÓRA
  const s2 = section('Wyróżniona usługa — renowacja skóry', { bg: P('tło/kość') });
  const fr = AL('HORIZONTAL', { itemSpacing: 100, counterAxisAlignItems: 'CENTER', name: 'dwie kolumny' }); s2.appendChild(fr); fr.layoutSizingHorizontal = 'FILL';
  const ba = figma.createFrame(); ba.name = 'Przed / po (zdjęcie: wypełnienie)'; ba.resize(680, 544); ba.fills = imgFill(IM.leather); ba.clipsContent = true; fr.appendChild(ba);
  const bef = figma.createRectangle(); bef.name = 'przed — odbarwienie'; bef.resize(340, 544); bef.fills = [{ type: 'SOLID', color: { r: 0.5, g: 0.5, b: 0.5 } }]; bef.blendMode = 'SATURATION'; ba.appendChild(bef);
  const bef2 = figma.createRectangle(); bef2.name = 'przed — ściemnienie'; bef2.resize(340, 544); bef2.fills = [{ type: 'SOLID', color: { r: 0, g: 0, b: 0 }, opacity: 0.38 }]; ba.appendChild(bef2);
  const ln = figma.createRectangle(); ln.resize(2, 544); ln.x = 339; ln.fills = [WHITE]; ln.name = 'linia suwaka'; ba.appendChild(ln);
  const kn = figma.createEllipse(); kn.resize(56, 56); kn.x = 312; kn.y = 244; kn.fills = [WHITE]; kn.name = 'uchwyt'; ba.appendChild(kn);
  const tagA = (txt, x, red) => { const t = AL('HORIZONTAL', { paddingLeft: 10, paddingRight: 10, paddingTop: 6, paddingBottom: 6, name: 'etykieta ' + txt }); t.fills = [red ? P(RED) : { type: 'SOLID', color: { r: 0, g: 0, b: 0 }, opacity: 0.6 }]; t.appendChild(T(txt.toUpperCase(), { f: 'Geist Mono', size: 11, ls: 14, white: true })); ba.appendChild(t); t.y = 18; t.x = x === 'r' ? 680 - 18 - t.width : 18; };
  tagA('Przed', 'l', false); tagA('Po', 'r', true);
  const ftx = AL('VERTICAL', { itemSpacing: 0, name: 'tekst' }); fr.appendChild(ftx); ftx.layoutSizingHorizontal = 'FILL';
  ftx.appendChild(eyebrow('Specjalność studia')); gap(ftx, 20); fillW(ftx, H('Renowacja tapicerki skórzanej', 52)); gap(ftx, 22);
  fillW(ftx, T('Skóra starzeje się z każdym kilometrem: pęka, wyciera się, traci kolor. Przywracamy jej wygląd i miękkość — dobierając metodę do stanu Twojego wnętrza, a nie odwrotnie.', { size: 19, lh: 155 }));
  gap(ftx, 30); const chk = AL('VERTICAL', { name: 'zakres' }); border(chk, P('linia'), { t: 1 }); ftx.appendChild(chk); chk.layoutSizingHorizontal = 'FILL';
  for (const s of ['Gruntowne czyszczenie i odtłuszczenie skóry', 'Naprawa pęknięć, przetarć i uszkodzeń', 'Odświeżenie lub zmiana koloru', 'Zabezpieczenie przed dalszym zużyciem']) { const r = AL('HORIZONTAL', { itemSpacing: 16, counterAxisAlignItems: 'CENTER', paddingTop: 15, paddingBottom: 15 }); border(r, P('linia'), { b: 1 }); r.appendChild(skew(P(RED))); r.appendChild(T(s, { size: 16.5, c: INK })); chk.appendChild(r); r.layoutSizingHorizontal = 'FILL'; }
  gap(ftx, 36); const fct = AL('HORIZONTAL', { itemSpacing: 28, counterAxisAlignItems: 'CENTER' }); fct.appendChild(btnBox('Opisz nam stan wnętrza')); fct.appendChild(linkArrow('Wszystkie usługi')); ftx.appendChild(fct);

  // USŁUGI
  const s3 = section('Usługi');
  headRow(s3, 'Usługi', 'Poznaj nasze usługi.', 'Trzy obszary, jedna zasada: najpierw rozmawiamy, potem proponujemy rozwiązanie. Nie ma gotowych pakietów — jest to, czego potrzebuje Twoje auto.');
  const sv = AL('HORIZONTAL', { itemSpacing: 100, name: 'dwie kolumny' }); s3.appendChild(sv); sv.layoutSizingHorizontal = 'FILL';
  const stage = AL('VERTICAL', { name: 'Podgląd usługi (zmienia się po najechaniu)' }); sv.appendChild(stage);
  const sImg = polyVector('Podgląd — zdjęcie', 500, 625, [[0, 0], [500, 0], [500, 625], [80, 625]]); sImg.fills = imgFill(IM.hero); stage.appendChild(sImg);
  const sCap = AL('VERTICAL', { itemSpacing: 4, paddingTop: 14 }); sCap.appendChild(MONO('Podgląd usługi', { s: 'Regular', c: 'tekst/trzeci' })); sCap.appendChild(H('Polerowanie lakieru', 20, { ls: -1 })); stage.appendChild(sCap);
  const lists = AL('VERTICAL', { itemSpacing: 56, name: 'listy usług' }); sv.appendChild(lists); lists.layoutSizingHorizontal = 'FILL';
  const groups = [['Wnętrze', '02 usługi', [['01', 'Kompleksowa pielęgnacja wnętrza', 'Dokładne czyszczenie, odświeżenie i zabezpieczenie wszystkich powierzchni we wnętrzu auta.'], ['02', 'Renowacja tapicerki skórzanej', 'Naprawa uszkodzeń, odświeżenie koloru i zabezpieczenie skóry — aby znów wyglądała i była przyjemna w dotyku.', true]]], ['Zewnątrz', '06 usług', [['03', 'Zabezpieczenie lakieru', 'Folia ochronna, powłoka lub wosk — rozwiązanie dobrane do auta i sposobu, w jaki z niego korzystasz.'], ['04', 'Zmiana koloru folią', 'Oklejanie całego auta lub wybranych elementów — nowy wygląd bez ingerencji w lakier.'], ['05', 'Polerowanie lakieru', 'Usuwanie rys i matowienia, odzyskanie głębi koloru i połysku.', false, true], ['06', 'Korekta reflektorów', 'Przywracamy przejrzystość zmatowiałych kloszy — lepszy wygląd i lepsza widoczność.'], ['07', 'Usuwanie wgnieceń', 'Likwidacja wgnieceń i poprawa wyglądu karoserii.'], ['08', 'Przyciemnianie szyb', 'Folie dobrane do auta — więcej prywatności i komfortu podczas jazdy.']]], ['Wygłuszanie', '01 usługa', [['09', 'Wygłuszanie / wyciszanie pojazdu', 'Mniej hałasu z drogi i układu jezdnego, wyższy komfort w trasie.']]]];
  for (const [g, cnt2, rows] of groups) {
    const gr = AL('VERTICAL', { name: g }); lists.appendChild(gr); gr.layoutSizingHorizontal = 'FILL';
    const gh = AL('HORIZONTAL', { primaryAxisAlignItems: 'SPACE_BETWEEN', counterAxisAlignItems: 'BASELINE', paddingBottom: 16 }); border(gh, P(INK), { b: 1.5 }); gh.appendChild(H(g, 32, { ls: -2 })); gh.appendChild(MONO(cnt2, { s: 'Regular', c: 'tekst/trzeci' })); gr.appendChild(gh); gh.layoutSizingHorizontal = 'FILL';
    for (const [n, t, d, spec, hot] of rows) {
      const r = AL('HORIZONTAL', { itemSpacing: 14, paddingTop: 22, paddingBottom: 22, paddingLeft: hot ? 10 : 0, name: t + (hot ? ' (najechane)' : '') }); border(r, hot ? P(RED) : P('linia'), { b: hot ? 1.5 : 1 }); gr.appendChild(r); r.layoutSizingHorizontal = 'FILL';
      r.appendChild(MONO(n, { s: 'Regular', c: 'tekst/trzeci' })); const b = AL('VERTICAL', { itemSpacing: 6 }); r.appendChild(b); b.layoutSizingHorizontal = 'FILL';
      const tl = AL('HORIZONTAL', { itemSpacing: 12, counterAxisAlignItems: 'CENTER' }); tl.appendChild(H(t, 22, { ls: -1, lh: 120 })); if (spec) { const tg = AL('HORIZONTAL', { paddingLeft: 7, paddingRight: 7, paddingTop: 3, paddingBottom: 3 }); tg.fills = [P(RED)]; tg.appendChild(T('SPECJALNOŚĆ', { f: 'Geist Mono', size: 10, ls: 10, white: true })); tl.appendChild(tg); } b.appendChild(tl);
      fillW(b, T(d, { size: 15.5, lh: 155 })); r.appendChild(T('→', { size: 18, c: hot ? RED : 'tekst/trzeci' }));
    }
  }

  // REALIZACJE
  const s4 = section('Realizacje', { bg: P('tło/kość') });
  headRow(s4, 'Realizacje', 'Zobacz efekty Naszej pracy', 'Lorem ipsum, dolor sit amet consectetur adipisicing elit. Dignissimos aperiam perspiciatis magni ducimus unde molestias, sed aut perferendis inventore? Velit quae molestias esse odio dolorem dolore aliquid nulla, sapiente unde.');
  const chips = AL('HORIZONTAL', { itemSpacing: 8, name: 'filtry' }); s4.insertChild(s4.children.length - 1, chips);
  ['Wszystkie', 'Wnętrze', 'Zewnątrz', 'Wygłuszanie'].forEach((c, i) => { const ch = AL('HORIZONTAL', { paddingLeft: 20, paddingRight: 20, paddingTop: 13, paddingBottom: 13, name: 'filtr ' + c }); ch.strokes = [P(INK)]; ch.strokeWeight = 1.5; ch.fills = i === 0 ? [P(INK)] : []; ch.appendChild(T(c.toUpperCase(), { f: 'Archivo', s: 'Bold', size: 13, ls: 6, white: i === 0, c: INK })); chips.appendChild(ch); });
  s4.insertChild(s4.children.length - 1, (() => { const g = figma.createFrame(); g.name = 'odstęp'; g.resize(10, 34); g.fills = []; return g; })());
  const mas = AL('HORIZONTAL', { itemSpacing: 20, name: 'Mozaika zdjęć (3 kolumny)' }); s4.appendChild(mas); mas.layoutSizingHorizontal = 'FILL';
  const colsM = [[['hero', 1.25, 'Zewnątrz', 'Polerowanie lakieru'], ['bmw', 0.667, 'Zewnątrz', 'Zabezpieczenie lakieru'], ['stitch', 1, 'Wnętrze', 'Renowacja tapicerki skórzanej']], [['wrap', 1.25, 'Zewnątrz', 'Zmiana koloru folią'], ['head', 0.667, 'Zewnątrz', 'Korekta reflektorów'], ['dash', 0.667, 'Wnętrze', 'Pielęgnacja wnętrza']], [['drops', 0.667, 'Zewnątrz', 'Powłoka ochronna'], ['door', 1.25, 'Wygłuszanie', 'Wygłuszanie pojazdu'], ['copper', 1, 'Zewnątrz', 'Zmiana koloru folią']]];
  for (const c of colsM) { const cc = AL('VERTICAL', { itemSpacing: 20 }); mas.appendChild(cc); cc.layoutSizingHorizontal = 'FILL'; for (const [k, r, cat, t] of c) { const f = AL('VERTICAL', { primaryAxisAlignItems: 'MAX', paddingLeft: 18, paddingBottom: 16, name: t + ' (zdjęcie: wypełnienie)', clipsContent: true }); fixedSize(f, 429, Math.round(429 * r)); f.fills = imgFill(IM[k]); cc.appendChild(f); f.layoutSizingHorizontal = 'FILL'; } }
  gap(s4, 20); const more = AL('HORIZONTAL', { primaryAxisAlignItems: 'SPACE_BETWEEN', counterAxisAlignItems: 'CENTER', paddingTop: 22, name: 'więcej' }); border(more, P('linia'), { t: 1 }); s4.appendChild(more); more.layoutSizingHorizontal = 'FILL'; more.appendChild(T('Chcesz zobaczyć więcej? Pełna galeria trafi na podstronę „Realizacje”.', { size: 16 })); more.appendChild(linkArrow('Pełna galeria'));

  // POLECENIA
  const s5 = section('Polecenia (zamiast opinii)', { bg: P(INK) }); s5.clipsContent = true;
  const rd = figma.createNodeFromSvg(roadSvg('#141414', 640, 553)); rd.name = 'znak drogi w tle'; s5.appendChild(rd); rd.layoutPositioning = 'ABSOLUTE'; rd.x = 880; rd.y = 120;
  const rr = AL('HORIZONTAL', { itemSpacing: 96, counterAxisAlignItems: 'MAX', name: 'treść' }); s5.appendChild(rr); rr.layoutSizingHorizontal = 'FILL';
  const rl = AL('VERTICAL', { itemSpacing: 0 }); rr.appendChild(rl); rl.layoutSizingHorizontal = 'FILL';
  rl.appendChild(eyebrow('Polecenia', { c: 'tekst/trzeci' })); gap(rl, 22);
  const rh = fillW(rl, H('Przez wiele lat nie potrzebowaliśmy reklamy.', 74, { lh: 98, ls: -2.8, white: true })); rh.setRangeFills(rh.characters.length - 1, rh.characters.length, [P(RED)]);
  gap(rl, 30); fillW(rl, T('Nowi klienci trafiali do nas od starych — z polecenia znajomych, rodziny i współpracowników. To najuczciwsza rekomendacja, jaką można dostać.', { size: 20, lh: 155, white: true, opacity: 0.78 }));
  gap(rl, 36); rl.appendChild(btnBox('Zadzwoń i porozmawiajmy'));
  const r12 = AL('VERTICAL', { itemSpacing: 18, name: '12 lat' }); rr.appendChild(r12); const n12 = T('12', { f: 'Archivo', s: 'Black', size: 190, lh: 80, ls: -6 }); n12.fills = []; n12.strokes = [WHITE]; n12.strokeWeight = 1.5; r12.appendChild(n12); r12.appendChild(MONO('lat pracy dzięki\npoleceniom klientów', { c: 'tekst/trzeci', lh: 150 }));

  // O NAS + PROCES
  const s6 = section('O nas + Jak pracujemy');
  const ab = AL('HORIZONTAL', { itemSpacing: 100, name: 'dwie kolumny' }); s6.appendChild(ab); ab.layoutSizingHorizontal = 'FILL';
  const aImg = AL('VERTICAL', { primaryAxisAlignItems: 'MAX', paddingLeft: 20, paddingBottom: 18, name: 'Zdjęcie (wypełnienie)', clipsContent: true }); fixedSize(aImg, 500, 625); aImg.fills = imgFill(IM.about); aImg.appendChild(MONO('Salon, Komorniki', { white: true, s: 'Regular' })); ab.appendChild(aImg);
  const at = AL('VERTICAL', { itemSpacing: 24, name: 'tekst' }); ab.appendChild(at); at.layoutSizingHorizontal = 'FILL';
  at.appendChild(eyebrow('O nas')); fillW(at, H('Historia naszej firmy', 52));
  fillW(at, T('Od 2014 roku zajmujemy się detailingiem w Komornikach. Jesteśmy małą pracownią — i to jest nasza siła: każdemu autu poświęcamy tyle uwagi, ile potrzebuje.', { size: 20, lh: 155 }));
  fillW(at, T('Nie sprzedajemy gotowych pakietów. Dopytujemy, słuchamy i razem z Tobą szukamy złotego środka — tak, abyś wiedział, za co płacisz i czego się spodziewać.', { size: 17, lh: 160 }));
  const proof = AL('HORIZONTAL', { paddingLeft: 24, paddingRight: 24, paddingTop: 22, paddingBottom: 22, name: 'Mylna25.pl — podświetlony link' }); proof.fills = [P('sklep/cobalt-jasny')]; border(proof, P('sklep/cobalt'), { l: 3 }); at.appendChild(proof); proof.layoutSizingHorizontal = 'FILL';
  const pt = fillW(proof, T('Pracujemy wyłącznie na renomowanych produktach. Zaopatrujemy się w nie w sklepie Mylna25.pl ↗ — naszej drugiej firmie.', { size: 17, lh: 155, c: INK }));
  pt.setRangeFontName(0, 48, { family: BODY, style: bodyStyle(600) }); const pm = pt.characters.indexOf('Mylna25.pl ↗'); pt.setRangeFills(pm, pm + 12, [P('sklep/cobalt')]); pt.setRangeFontName(pm, pm + 12, { family: BODY, style: bodyStyle(600) });
  at.appendChild(linkArrow('Poznaj naszą historię'));
  gap(s6, 110);
  const phd = AL('HORIZONTAL', { primaryAxisAlignItems: 'SPACE_BETWEEN', counterAxisAlignItems: 'MAX', name: 'nagłówek procesu' }); s6.appendChild(phd); phd.layoutSizingHorizontal = 'FILL';
  const phl = AL('VERTICAL', { itemSpacing: 18 }); phl.appendChild(eyebrow('Jak pracujemy')); const pht = H('Pięć kroków od telefonu do odbioru.', 52); phl.appendChild(pht); pht.resize(760, pht.height); pht.textAutoResize = 'HEIGHT'; phd.appendChild(phl);
  phd.appendChild(btnBox('Zacznij od rozmowy', { ghost: true }));
  gap(s6, 46);
  const stepsW = figma.createFrame(); stepsW.name = 'Kroki (droga)'; stepsW.fills = []; s6.appendChild(stepsW); stepsW.resize(1328, 260); stepsW.layoutSizingHorizontal = 'FILL';
  const road = figma.createLine(); road.name = 'linia jak oznakowanie drogi'; road.resize(1328, 0); road.strokes = [P(INK)]; road.strokeWeight = 4; road.dashPattern = [26, 20]; stepsW.appendChild(road); road.y = 29;
  const stepsD = [['1', 'Rozmowa i poznanie potrzeb', 'Spokojna rozmowa bez narzucania własnej opinii. Dopytujemy i słuchamy, czego potrzebujesz — to podstawa usługi szytej na miarę.'], ['2', 'Propozycja rozwiązania', 'Proponujemy kompleksowe rozwiązanie dopasowane do Ciebie i wspólnie szukamy złotego środka.'], ['3', 'Wycena', 'Ustalamy kwotę za każdą usługę lub jej część — wiesz, za co płacisz.'], ['4', 'Termin', 'Ustalamy termin dogodny dla obu stron.'], ['5', 'Realizacja i odbiór', 'Wykonujemy prace, a przy odbiorze razem oglądamy efekt.']];
  stepsD.forEach(([n, h, p], i) => { const c = AL('VERTICAL', { itemSpacing: 0, name: 'Krok ' + n }); c.resize(240, 10); c.counterAxisSizingMode = 'FIXED'; c.primaryAxisSizingMode = 'AUTO'; stepsW.appendChild(c); c.x = i * 266; c.y = 0; const sq = AL('HORIZONTAL', { primaryAxisAlignItems: 'CENTER', counterAxisAlignItems: 'CENTER' }); fixedSize(sq, 58, 58); sq.fills = [i === 0 ? P(RED) : P('tło/strona')]; sq.strokes = [i === 0 ? P(RED) : P(INK)]; sq.strokeWeight = 2; sq.appendChild(T(n, { f: 'Archivo', s: 'Black', size: 22, white: i === 0, c: INK })); c.appendChild(sq); gap(c, 26); fillW(c, H(h, 18, { ls: -1, lh: 120 })); gap(c, 10); fillW(c, T(p, { size: 15, lh: 155 })); });

  // KONTAKT
  const s7 = section('Kontakt', { bg: P('tło/kość') });
  const kr = AL('HORIZONTAL', { itemSpacing: 80, name: 'dwie kolumny' }); s7.appendChild(kr); kr.layoutSizingHorizontal = 'FILL';
  const kl = AL('VERTICAL', { itemSpacing: 0, name: 'dane' }); kr.appendChild(kl); kl.layoutSizingHorizontal = 'FILL';
  kl.appendChild(eyebrow('Kontakt')); gap(kl, 20); fillW(kl, H('Zadzwoń. Resztą zajmiemy się razem.', 52)); gap(kl, 26);
  const tel = AL('VERTICAL', { itemSpacing: 10, name: 'telefon' }); tel.appendChild(T('+48 733 222 954', { f: 'Archivo', s: 'Black', size: 52, ls: -3.5, c: INK })); const tu = figma.createRectangle(); tu.resize(10, 6); tu.fills = [P(RED)]; tel.appendChild(tu); tu.layoutSizingHorizontal = 'FILL'; kl.appendChild(tel);
  gap(kl, 34); const dl = AL('HORIZONTAL', { name: 'adres i godziny' }); border(dl, P(INK), { t: 1 }); kl.appendChild(dl); dl.layoutSizingHorizontal = 'FILL';
  for (const [a, b] of [['Adres', 'ul. Poznańska 107\nKomorniki'], ['Godziny otwarcia', '8:00–16:00']]) { const d = AL('VERTICAL', { itemSpacing: 6, paddingTop: 18, paddingBottom: 18 }); border(d, P('linia'), { b: 1 }); d.appendChild(MONO(a, { s: 'Regular', c: 'tekst/trzeci', size: 11 })); d.appendChild(T(b, { w: 500, size: 17, lh: 140, c: INK })); dl.appendChild(d); d.layoutSizingHorizontal = 'FILL'; }
  gap(kl, 34); const kbt = AL('HORIZONTAL', { itemSpacing: 14 }); kbt.appendChild(btnBox('Zadzwoń teraz')); kbt.appendChild(btnBox('Wyznacz trasę', { ghost: true })); kl.appendChild(kbt);
  const mp = polyVector('Mapa Google (osadzona na stronie)', 660, 560, [[79, 0], [660, 0], [660, 560], [0, 560]]); mp.fills = [P('linia')]; kr.appendChild(mp);
  const mpl = AL('HORIZONTAL', { paddingLeft: 14, paddingRight: 14, paddingTop: 10, paddingBottom: 10, name: 'pinezka' }); mpl.fills = [P(INK)]; mpl.appendChild(MONO('Poznańska 107', { white: true, s: 'Regular', size: 11.5 })); s7.appendChild(mpl); mpl.layoutPositioning = 'ABSOLUTE'; mpl.x = 56 + 668 + 80 + 140; mpl.y = 130 + 480;

  // STOPKA
  const s8 = section('Stopka — Dwie firmy. Jeden cel', { bg: P(INK), pt: 110, pb: 0 });
  const rfh = AL('HORIZONTAL', { primaryAxisAlignItems: 'SPACE_BETWEEN', counterAxisAlignItems: 'MAX', name: 'nagłówek' }); s8.appendChild(rfh); rfh.layoutSizingHorizontal = 'FILL';
  const rft = H('Dwie firmy. Jeden cel', 52, { white: true }); rfh.appendChild(rft); rft.resize(620, rft.height); rft.textAutoResize = 'HEIGHT';
  const rfp = T('Usługi detailingowe i sklep z artykułami detailingowymi — prowadzimy oba. Przechodź między nimi jednym kliknięciem.', { size: 16, lh: 160, white: true, opacity: 0.65 }); rfh.appendChild(rfp); rfp.resize(440, rfp.height); rfp.textAutoResize = 'HEIGHT';
  gap(s8, 34);
  const tiles = AL('HORIZONTAL', { name: 'Kafle firm' }); tiles.strokes = [{ type: 'SOLID', color: hex('2C2C2C') }]; s8.appendChild(tiles); tiles.layoutSizingHorizontal = 'FILL';
  for (const shop of [false, true]) { const t = AL('VERTICAL', { primaryAxisAlignItems: 'SPACE_BETWEEN', paddingLeft: 44, paddingRight: 44, paddingTop: 44, paddingBottom: 44, name: shop ? 'Kafel — Sklep Mylna25' : 'Kafel — Usługi (jesteś tutaj)' }); t.fills = [{ type: 'SOLID', color: hex(shop ? '0A0A0A' : '111111') }]; if (shop) border(t, { type: 'SOLID', color: hex('2C2C2C') }, { l: 1 }); t.resize(664, 300); t.primaryAxisSizingMode = 'FIXED'; tiles.appendChild(t); t.layoutSizingHorizontal = 'FILL';
    const tp = AL('HORIZONTAL', { primaryAxisAlignItems: 'SPACE_BETWEEN' }); t.appendChild(tp); tp.layoutSizingHorizontal = 'FILL'; tp.appendChild(logoA(shop ? 'MYLNA' : 'POZNAŃSKA', shop ? '25' : '107', '#FFFFFF', 1.6));
    const st = AL('HORIZONTAL', { itemSpacing: 8, counterAxisAlignItems: 'CENTER', paddingLeft: 12, paddingRight: 12, paddingTop: 7, paddingBottom: 7 }); st.strokes = [{ type: 'SOLID', color: hex('3A3A3A') }]; const dd = figma.createEllipse(); dd.resize(7, 7); dd.fills = [shop ? { type: 'SOLID', color: hex('4A90E2') } : P(RED)]; st.appendChild(dd); st.appendChild(MONO(shop ? 'Sklep' : 'Jesteś tutaj', { size: 11, s: 'Regular', white: true, opacity: 0.8 })); tp.appendChild(st);
    const tb2 = AL('VERTICAL', { itemSpacing: 10 }); t.appendChild(tb2); tb2.layoutSizingHorizontal = 'FILL'; tb2.appendChild(H(shop ? 'Sklep z artykułami detailingowymi' : 'Usługi detailingowe', 30, { white: true, ls: -2 })); tb2.appendChild(T(shop ? 'Renomowana chemia i akcesoria — te same, na których pracujemy w pracowni.' : 'Polerowanie, folie, renowacja skóry, wygłuszanie. Od 2014 roku w Komornikach.', { size: 15.5, white: true, opacity: 0.65 })); gap(tb2, 12); tb2.appendChild(T(shop ? 'PRZEJDŹ DO MYLNA25.PL  ↗' : 'WRÓĆ NA GÓRĘ  →', { f: 'Archivo', s: 'Bold', size: 14, ls: 6, white: true })); }
  gap(s8, 56);
  const fl = AL('HORIZONTAL', { itemSpacing: 40, paddingTop: 56, paddingBottom: 56, name: 'Linki' }); border(fl, { type: 'SOLID', color: hex('2C2C2C') }, { t: 1 }); s8.appendChild(fl); fl.layoutSizingHorizontal = 'FILL';
  const fl0 = AL('VERTICAL', { itemSpacing: 20 }); fl0.appendChild(logoA('POZNAŃSKA', '107', '#FFFFFF', 1)); fl0.appendChild(T('Pracownia detailingu w Komornikach.\nOd 2014 roku.', { size: 15, white: true, opacity: 0.65, lh: 150 })); fl.appendChild(fl0); fl0.layoutSizingHorizontal = 'FILL';
  for (const [h, items] of [['Nawigacja', ['Usługi', 'Realizacje', 'O nas', 'Kontakt']], ['Usługi', ['Wnętrze', 'Zewnątrz', 'Wygłuszanie', 'Sklep Mylna25.pl ↗']], ['Kontakt', ['+48 733 222 954', 'ul. Poznańska 107, Komorniki', '8:00–16:00']]]) { const c = AL('VERTICAL', { itemSpacing: 10 }); c.appendChild(MONO(h, { size: 11, s: 'Regular', c: 'tekst/trzeci' })); for (const it of items) c.appendChild(T(it, { size: 15.5, white: true, opacity: 0.9 })); fl.appendChild(c); c.layoutSizingHorizontal = 'FILL'; }
  const lgl = AL('HORIZONTAL', { primaryAxisAlignItems: 'SPACE_BETWEEN', paddingTop: 22, paddingBottom: 22, name: 'Prawa' }); border(lgl, { type: 'SOLID', color: hex('2C2C2C') }, { t: 1 }); s8.appendChild(lgl); lgl.layoutSizingHorizontal = 'FILL'; lgl.appendChild(T('© 2026 Poznańska 107. Wszelkie prawa zastrzeżone.', { size: 13, c: 'tekst/trzeci' })); lgl.appendChild(T('Krzysztof Zalewski · Koncept A', { size: 13, c: 'tekst/trzeci' }));

  // zakładka sklepu (fixed, prawa krawędź)
  const tab = AL('VERTICAL', { itemSpacing: 14, counterAxisAlignItems: 'CENTER', paddingTop: 14, paddingBottom: 14, name: 'Zakładka sklepu (fixed, prawa krawędź)' }); tab.fills = [P('tło/strona')]; tab.strokes = [P('linia')]; tab.effects = [{ type: 'DROP_SHADOW', color: { r: 0, g: 0, b: 0, a: 0.22 }, offset: { x: -8, y: 10 }, radius: 22, spread: 0, visible: true, blendMode: 'NORMAL' }];
  tab.resize(46, 10); tab.counterAxisSizingMode = 'FIXED'; tab.primaryAxisSizingMode = 'AUTO';
  const dt = figma.createEllipse(); dt.resize(8, 8); dt.fills = [P('sklep/cobalt')]; tab.appendChild(dt);
  const tt = T('SKLEP MYLNA25.PL', { f: 'Archivo', s: 'Bold', size: 12.5, ls: 14, c: INK }); tt.setRangeFills(6, 16, [P('sklep/cobalt')]); tt.rotation = 90; tab.appendChild(tt); tab.appendChild(T('↗', { size: 15, c: 'sklep/cobalt' }));
  const rail = figma.createRectangle(); rail.resize(3, 10); rail.fills = [P('sklep/cobalt')]; tab.appendChild(rail); rail.layoutPositioning = 'ABSOLUTE'; rail.x = 0; rail.y = 0; rail.constraints = { horizontal: 'MIN', vertical: 'STRETCH' };
  DA.appendChild(tab); tab.layoutPositioning = 'ABSOLUTE'; tab.x = 1440 - 46; tab.y = 420; rail.resize(3, tab.height);
  say('Wersja A: desktop gotowy.');

  // ---------------- MOBILE A ----------------
  const MA = AL('VERTICAL', { name: 'Strona główna — wersja A (mobile 390)', clipsContent: true }); MA.resize(390, 100); MA.counterAxisSizingMode = 'FIXED'; MA.primaryAxisSizingMode = 'AUTO'; MA.fills = [P('tło/strona')]; page.appendChild(MA); MA.x = 1600; MA.y = 0;
  const msec = (name, o = {}) => { const s = AL('VERTICAL', { name, paddingLeft: 18, paddingRight: 18, paddingTop: o.pt !== undefined ? o.pt : 72, paddingBottom: o.pb !== undefined ? o.pb : 72 }); if (o.bg) s.fills = [o.bg]; MA.appendChild(s); s.layoutSizingHorizontal = 'FILL'; return s; };
  const mHead = (s, eb, title, para, dark) => { if (eb) s.appendChild(eyebrow(eb, dark ? { c: 'tekst/trzeci' } : {})); gap(s, 18); fillW(s, H(title, 32, { white: dark, lh: 102 })); if (para) { gap(s, 18); fillW(s, T(para, { size: 16, lh: 160, white: dark, opacity: dark ? 0.75 : undefined })); } gap(s, 34); };
  topbar(MA, true); header(MA, true, false);
  const mh = msec('Hero', { pt: 34, pb: 36 });
  const mh1 = fillW(mh, H('Detailing szyty na miarę.', 44, { lh: 98, ls: -2.8 })); mh1.setRangeFills(mh1.characters.length - 1, mh1.characters.length, [P(RED)]);
  gap(mh, 22); fillW(mh, T('Zaczynamy od rozmowy o Twoim aucie, a nie od cennika. Dopiero kiedy wiemy, czego naprawdę potrzebuje — bierzemy się do pracy.', { size: 17, lh: 155 }));
  gap(mh, 28); const mcta = btnBox('Zadzwoń', { small: '+48 733 222 954' }); mh.appendChild(mcta); mcta.layoutSizingHorizontal = 'FILL'; mcta.primaryAxisAlignItems = 'CENTER';
  gap(mh, 20); mh.appendChild(linkArrow('Zobacz realizacje', '↓'));
  gap(mh, 34); const mf = AL('HORIZONTAL', { name: 'fakty' }); border(mf, P(INK), { t: 1 }); mh.appendChild(mf); mf.layoutSizingHorizontal = 'FILL';
  [['Od 2014', 'na rynku'], ['Komorniki', 'ul. Poznańska 107'], ['8:00–16:00', 'zadzwoń, umów się']].forEach(([b, s], i) => { const f = AL('VERTICAL', { itemSpacing: 4, paddingTop: 14, paddingRight: 10, paddingLeft: i ? 10 : 0 }); if (i < 2) border(f, P('linia'), { r: 1 }); fillW(f, H(b, 16, { ls: -1.5, lh: 115 })); fillW(f, T(s, { size: 12.5 })); mf.appendChild(f); f.layoutSizingHorizontal = 'FILL'; });
  const mhi = figma.createFrame(); mhi.name = 'Slider — zdjęcie'; mhi.fills = []; mhi.resize(390, 429); MA.appendChild(mhi); mhi.layoutSizingHorizontal = 'FILL'; mhi.clipsContent = true;
  const mimg = slantImage(390, 429, IM.hero, 'zdjęcie (skośne cięcie)', 0.18); mhi.appendChild(mimg);
  const mb = polyVector('belka czerwona', 80, 460, [[70, 0], [80, 0], [10, 460], [0, 460]]); mb.fills = [P(RED)]; mhi.appendChild(mb); mb.x = -6; mb.y = -16;
  const mcap = AL('VERTICAL', { itemSpacing: 4 }); mcap.appendChild(T('REALIZACJA', { f: 'Geist Mono', size: 11, ls: 10, white: true, opacity: 0.75 })); mcap.appendChild(T('Polerowanie lakieru', { f: 'Archivo', s: 'Bold', size: 20, white: true })); mhi.appendChild(mcap); mcap.x = 20; mcap.y = 429 - 20 - mcap.height;
  const mtk = AL('HORIZONTAL', { itemSpacing: 24, counterAxisAlignItems: 'CENTER', paddingLeft: 18, paddingTop: 18, paddingBottom: 18, name: 'Taśma usług', clipsContent: true }); mtk.fills = [P(INK)]; MA.appendChild(mtk); mtk.layoutSizingHorizontal = 'FILL';
  for (const s of ['Polerowanie lakieru', 'Folia ochronna', 'Zmiana koloru folią']) { mtk.appendChild(T(s.toUpperCase(), { f: 'Archivo', s: 'ExtraBold', size: 14, ls: 8, white: true })); mtk.appendChild(skew(P(RED))); }
  const m1 = msec('Dlaczego Poznańska 107'); mHead(m1, 'Dlaczego Poznańska 107', 'Małe studio detailingowe. Wielkie efekty.', 'Nie jesteśmy dużą siecią i nie chcemy nią być. Dzięki temu każdy klient i każde auto dostają tyle czasu, ile potrzebują — a Ty rozmawiasz z ludźmi, którzy faktycznie będą przy Twoim aucie pracować.');
  for (const [n, big, h, p] of uspD) { const c = AL('VERTICAL', { itemSpacing: 12, paddingTop: 24, paddingBottom: 24, name: 'USP ' + n }); border(c, n === '01' ? P(INK) : P('linia'), { t: n === '01' ? 1.5 : 1 }); m1.appendChild(c); c.layoutSizingHorizontal = 'FILL'; c.appendChild(MONO(n, { c: RED })); c.appendChild(T(big, { f: 'Archivo', s: 'Black', size: big.length > 5 ? 38 : 48, ls: -4, lh: 92, c: INK })); fillW(c, H(h, 20, { ls: -1, lh: 115 })); fillW(c, T(p, { size: 15.5, lh: 160 })); }
  const m2 = msec('Wyróżniona usługa — renowacja skóry', { bg: P('tło/kość') });
  const mba = figma.createFrame(); mba.name = 'Przed / po (zdjęcie: wypełnienie)'; mba.resize(354, 283); mba.fills = imgFill(IM.leather); mba.clipsContent = true; m2.appendChild(mba); mba.layoutSizingHorizontal = 'FILL';
  const mbf = figma.createRectangle(); mbf.resize(177, 283); mbf.fills = [{ type: 'SOLID', color: { r: 0.5, g: 0.5, b: 0.5 } }]; mbf.blendMode = 'SATURATION'; mba.appendChild(mbf); const mbf2 = figma.createRectangle(); mbf2.resize(177, 283); mbf2.fills = [{ type: 'SOLID', color: { r: 0, g: 0, b: 0 }, opacity: 0.38 }]; mba.appendChild(mbf2); const mln = figma.createRectangle(); mln.resize(2, 283); mln.x = 176; mln.fills = [WHITE]; mba.appendChild(mln); const mkn = figma.createEllipse(); mkn.resize(48, 48); mkn.x = 153; mkn.y = 117; mkn.fills = [WHITE]; mba.appendChild(mkn);
  gap(m2, 34); m2.appendChild(eyebrow('Specjalność studia')); gap(m2, 18); fillW(m2, H('Renowacja tapicerki skórzanej', 32, { lh: 102 })); gap(m2, 18);
  fillW(m2, T('Skóra starzeje się z każdym kilometrem: pęka, wyciera się, traci kolor. Przywracamy jej wygląd i miękkość — dobierając metodę do stanu Twojego wnętrza, a nie odwrotnie.', { size: 16.5, lh: 155 }));
  gap(m2, 24); const mchk = AL('VERTICAL', { name: 'zakres' }); border(mchk, P('linia'), { t: 1 }); m2.appendChild(mchk); mchk.layoutSizingHorizontal = 'FILL';
  for (const s of ['Gruntowne czyszczenie i odtłuszczenie skóry', 'Naprawa pęknięć, przetarć i uszkodzeń', 'Odświeżenie lub zmiana koloru', 'Zabezpieczenie przed dalszym zużyciem']) { const r = AL('HORIZONTAL', { itemSpacing: 14, counterAxisAlignItems: 'CENTER', paddingTop: 13, paddingBottom: 13 }); border(r, P('linia'), { b: 1 }); r.appendChild(skew(P(RED))); fillW(r, T(s, { size: 15.5, c: INK })); mchk.appendChild(r); r.layoutSizingHorizontal = 'FILL'; }
  gap(m2, 28); const mfb = btnBox('Opisz nam stan wnętrza'); m2.appendChild(mfb); mfb.layoutSizingHorizontal = 'FILL'; mfb.primaryAxisAlignItems = 'CENTER'; gap(m2, 18); m2.appendChild(linkArrow('Wszystkie usługi'));
  const m3 = msec('Usługi'); mHead(m3, 'Usługi', 'Poznaj nasze usługi.', 'Trzy obszary, jedna zasada: najpierw rozmawiamy, potem proponujemy rozwiązanie. Nie ma gotowych pakietów — jest to, czego potrzebuje Twoje auto.');
  const thumbs = { 'Kompleksowa pielęgnacja wnętrza': 'stitch', 'Renowacja tapicerki skórzanej': 'leather', 'Zabezpieczenie lakieru': 'ppf', 'Zmiana koloru folią': 'blue', 'Polerowanie lakieru': 'hero', 'Korekta reflektorów': 'head', 'Usuwanie wgnieceń': 'dent', 'Przyciemnianie szyb': 'tint', 'Wygłuszanie / wyciszanie pojazdu': 'door' };
  for (const [g, cnt2, rows] of groups) { const gh = AL('HORIZONTAL', { primaryAxisAlignItems: 'SPACE_BETWEEN', counterAxisAlignItems: 'BASELINE', paddingBottom: 14, paddingTop: 22 }); border(gh, P(INK), { b: 1.5 }); gh.appendChild(H(g, 26, { ls: -2 })); gh.appendChild(MONO(cnt2, { s: 'Regular', c: 'tekst/trzeci', size: 11 })); m3.appendChild(gh); gh.layoutSizingHorizontal = 'FILL';
    for (const [n, t, d, spec] of rows) { const r = AL('HORIZONTAL', { itemSpacing: 14, paddingTop: 18, paddingBottom: 18, name: t }); border(r, P('linia'), { b: 1 }); m3.appendChild(r); r.layoutSizingHorizontal = 'FILL'; const th = figma.createRectangle(); th.name = 'miniatura'; th.resize(64, 64); th.fills = imgFill(IM[thumbs[t]]); r.appendChild(th); const b = AL('VERTICAL', { itemSpacing: 5 }); r.appendChild(b); b.layoutSizingHorizontal = 'FILL'; fillW(b, H(t, 18, { ls: -1, lh: 120 })); if (spec) { const tg = AL('HORIZONTAL', { paddingLeft: 7, paddingRight: 7, paddingTop: 3, paddingBottom: 3 }); tg.fills = [P(RED)]; tg.appendChild(T('SPECJALNOŚĆ', { f: 'Geist Mono', size: 9.5, ls: 10, white: true })); b.appendChild(tg); } fillW(b, T(d, { size: 14.5, lh: 150 })); r.appendChild(T('→', { size: 16, c: 'tekst/trzeci' })); } }
  const m4 = msec('Realizacje', { bg: P('tło/kość') }); mHead(m4, 'Realizacje', 'Zobacz efekty Naszej pracy', 'Lorem ipsum, dolor sit amet consectetur adipisicing elit. Dignissimos aperiam perspiciatis magni ducimus unde molestias, sed aut perferendis inventore? Velit quae molestias esse odio dolorem dolore aliquid nulla, sapiente unde.');
  const mch = AL('HORIZONTAL', { itemSpacing: 8, name: 'filtry' }); mch.layoutWrap = 'WRAP'; mch.counterAxisSpacing = 8; ['Wszystkie', 'Wnętrze', 'Zewnątrz', 'Wygłuszanie'].forEach((c, i) => { const ch = AL('HORIZONTAL', { paddingLeft: 16, paddingRight: 16, paddingTop: 12, paddingBottom: 12 }); ch.strokes = [P(INK)]; ch.strokeWeight = 1.5; ch.fills = i === 0 ? [P(INK)] : []; ch.appendChild(T(c.toUpperCase(), { f: 'Archivo', s: 'Bold', size: 12, ls: 6, white: i === 0, c: INK })); mch.appendChild(ch); }); m4.appendChild(mch); mch.layoutSizingHorizontal = 'FILL';
  gap(m4, 24); for (const [k, r, t] of [['hero', 1.25, 'Polerowanie lakieru'], ['bmw', 0.667, 'Zabezpieczenie lakieru'], ['stitch', 1, 'Renowacja tapicerki skórzanej'], ['wrap', 1.25, 'Zmiana koloru folią']]) { const f = AL('VERTICAL', { primaryAxisAlignItems: 'MAX', paddingLeft: 16, paddingBottom: 14, name: t, clipsContent: true }); fixedSize(f, 354, Math.round(354 * r)); f.fills = imgFill(IM[k]); const o = figma.createRectangle(); f.appendChild(o); o.layoutPositioning = 'ABSOLUTE'; o.resize(354, Math.round(354 * r)); o.constraints = { horizontal: 'STRETCH', vertical: 'STRETCH' }; o.fills = [{ type: 'GRADIENT_LINEAR', gradientTransform: [[0, 1, 0], [-1, 0, 1]], gradientStops: [{ position: 0.55, color: { r: 0, g: 0, b: 0, a: 0 } }, { position: 1, color: { r: 0, g: 0, b: 0, a: 0.65 } }] }]; f.appendChild(T(t, { f: 'Archivo', s: 'Bold', size: 17, white: true })); m4.appendChild(f); f.layoutSizingHorizontal = 'FILL'; gap(m4, 14); }
  m4.appendChild(linkArrow('Pełna galeria'));
  const m5 = msec('Polecenia', { bg: P(INK) }); m5.appendChild(eyebrow('Polecenia', { c: 'tekst/trzeci' })); gap(m5, 18);
  const mrh = fillW(m5, H('Przez wiele lat nie potrzebowaliśmy reklamy.', 36, { lh: 100, white: true })); mrh.setRangeFills(mrh.characters.length - 1, mrh.characters.length, [P(RED)]);
  gap(m5, 22); fillW(m5, T('Nowi klienci trafiali do nas od starych — z polecenia znajomych, rodziny i współpracowników. To najuczciwsza rekomendacja, jaką można dostać.', { size: 17, lh: 155, white: true, opacity: 0.78 }));
  gap(m5, 28); const m5b = btnBox('Zadzwoń i porozmawiajmy'); m5.appendChild(m5b); m5b.layoutSizingHorizontal = 'FILL'; m5b.primaryAxisAlignItems = 'CENTER';
  gap(m5, 40); const m12 = T('12', { f: 'Archivo', s: 'Black', size: 120, lh: 80, ls: -6 }); m12.fills = []; m12.strokes = [WHITE]; m12.strokeWeight = 1.5; m5.appendChild(m12); gap(m5, 14); m5.appendChild(MONO('lat pracy dzięki poleceniom klientów', { c: 'tekst/trzeci' }));
  const m6 = msec('O nas + Jak pracujemy');
  const mai = AL('VERTICAL', { primaryAxisAlignItems: 'MAX', paddingLeft: 16, paddingBottom: 14, name: 'Zdjęcie (wypełnienie)', clipsContent: true }); fixedSize(mai, 354, 265); mai.fills = imgFill(IM.about); mai.appendChild(MONO('Salon, Komorniki', { white: true, s: 'Regular', size: 11 })); m6.appendChild(mai); mai.layoutSizingHorizontal = 'FILL';
  gap(m6, 30); mHead(m6, 'O nas', 'Historia naszej firmy', 'Od 2014 roku zajmujemy się detailingiem w Komornikach. Jesteśmy małą pracownią — i to jest nasza siła: każdemu autu poświęcamy tyle uwagi, ile potrzebuje.');
  fillW(m6, T('Nie sprzedajemy gotowych pakietów. Dopytujemy, słuchamy i razem z Tobą szukamy złotego środka — tak, abyś wiedział, za co płacisz i czego się spodziewać.', { size: 16, lh: 160 }));
  gap(m6, 22); const mpf = AL('HORIZONTAL', { paddingLeft: 20, paddingRight: 20, paddingTop: 18, paddingBottom: 18, name: 'Mylna25.pl — podświetlony link' }); mpf.fills = [P('sklep/cobalt-jasny')]; border(mpf, P('sklep/cobalt'), { l: 3 }); m6.appendChild(mpf); mpf.layoutSizingHorizontal = 'FILL';
  const mpt = fillW(mpf, T('Pracujemy wyłącznie na renomowanych produktach. Zaopatrujemy się w nie w sklepie Mylna25.pl ↗ — naszej drugiej firmie.', { size: 16, lh: 155, c: INK })); mpt.setRangeFontName(0, 48, { family: BODY, style: bodyStyle(600) }); const mpm = mpt.characters.indexOf('Mylna25.pl ↗'); mpt.setRangeFills(mpm, mpm + 12, [P('sklep/cobalt')]); mpt.setRangeFontName(mpm, mpm + 12, { family: BODY, style: bodyStyle(600) });
  gap(m6, 20); m6.appendChild(linkArrow('Poznaj naszą historię'));
  gap(m6, 72); mHead(m6, 'Jak pracujemy', 'Pięć kroków od telefonu do odbioru.', null);
  stepsD.forEach(([n, h, p], i) => { const r = AL('HORIZONTAL', { itemSpacing: 26, paddingBottom: i < 4 ? 34 : 0, name: 'Krok ' + n }); m6.appendChild(r); r.layoutSizingHorizontal = 'FILL'; const sq = AL('HORIZONTAL', { primaryAxisAlignItems: 'CENTER', counterAxisAlignItems: 'CENTER' }); fixedSize(sq, 58, 58); sq.fills = [i === 0 ? P(RED) : P('tło/strona')]; sq.strokes = [i === 0 ? P(RED) : P(INK)]; sq.strokeWeight = 2; sq.appendChild(T(n, { f: 'Archivo', s: 'Black', size: 22, white: i === 0, c: INK })); r.appendChild(sq); const b = AL('VERTICAL', { itemSpacing: 8, paddingTop: 4 }); r.appendChild(b); b.layoutSizingHorizontal = 'FILL'; fillW(b, H(h, 18, { ls: -1, lh: 120 })); fillW(b, T(p, { size: 15, lh: 155 })); });
  const m7 = msec('Kontakt', { bg: P('tło/kość') }); mHead(m7, 'Kontakt', 'Zadzwoń. Resztą zajmiemy się razem.', null);
  const mtel = AL('VERTICAL', { itemSpacing: 8 }); mtel.appendChild(T('+48 733 222 954', { f: 'Archivo', s: 'Black', size: 31, ls: -3.5, c: INK })); const mtu = figma.createRectangle(); mtu.resize(10, 5); mtu.fills = [P(RED)]; mtel.appendChild(mtu); mtu.layoutSizingHorizontal = 'FILL'; m7.appendChild(mtel);
  gap(m7, 28); const mdl = AL('VERTICAL', { name: 'adres i godziny' }); border(mdl, P(INK), { t: 1 }); m7.appendChild(mdl); mdl.layoutSizingHorizontal = 'FILL';
  for (const [a, b] of [['Adres', 'ul. Poznańska 107\nKomorniki'], ['Godziny otwarcia', '8:00–16:00']]) { const d = AL('VERTICAL', { itemSpacing: 6, paddingTop: 16, paddingBottom: 16 }); border(d, P('linia'), { b: 1 }); d.appendChild(MONO(a, { s: 'Regular', c: 'tekst/trzeci', size: 11 })); d.appendChild(T(b, { w: 500, size: 17, lh: 140, c: INK })); mdl.appendChild(d); d.layoutSizingHorizontal = 'FILL'; }
  gap(m7, 26); for (const [l, gh2] of [['Zadzwoń teraz', false], ['Wyznacz trasę', true]]) { const b = btnBox(l, { ghost: gh2 }); m7.appendChild(b); b.layoutSizingHorizontal = 'FILL'; b.primaryAxisAlignItems = 'CENTER'; gap(m7, 12); }
  gap(m7, 16); const mmp = AL('VERTICAL', { primaryAxisAlignItems: 'MAX', paddingLeft: 14, paddingBottom: 14, name: 'Mapa Google' }); fixedSize(mmp, 354, 300); mmp.fills = [P('linia')]; m7.appendChild(mmp); mmp.layoutSizingHorizontal = 'FILL'; const mpn = AL('HORIZONTAL', { paddingLeft: 12, paddingRight: 12, paddingTop: 9, paddingBottom: 9 }); mpn.fills = [P(INK)]; mpn.appendChild(MONO('Poznańska 107', { white: true, s: 'Regular', size: 11 })); mmp.appendChild(mpn);
  const m8 = msec('Stopka — Dwie firmy. Jeden cel', { bg: P(INK), pt: 64, pb: 110 });
  fillW(m8, H('Dwie firmy. Jeden cel', 32, { white: true })); gap(m8, 16); fillW(m8, T('Usługi detailingowe i sklep z artykułami detailingowymi — prowadzimy oba. Przechodź między nimi jednym kliknięciem.', { size: 15.5, lh: 160, white: true, opacity: 0.65 })); gap(m8, 28);
  for (const shop of [false, true]) { const t = AL('VERTICAL', { itemSpacing: 40, paddingLeft: 24, paddingRight: 24, paddingTop: 24, paddingBottom: 24, name: shop ? 'Kafel — Sklep Mylna25' : 'Kafel — Usługi (jesteś tutaj)' }); t.fills = [{ type: 'SOLID', color: hex(shop ? '0A0A0A' : '111111') }]; t.strokes = [{ type: 'SOLID', color: hex('2C2C2C') }]; m8.appendChild(t); t.layoutSizingHorizontal = 'FILL';
    const tp = AL('HORIZONTAL', { primaryAxisAlignItems: 'SPACE_BETWEEN' }); t.appendChild(tp); tp.layoutSizingHorizontal = 'FILL'; tp.appendChild(logoA(shop ? 'MYLNA' : 'POZNAŃSKA', shop ? '25' : '107', '#FFFFFF', 1.15)); const st = AL('HORIZONTAL', { itemSpacing: 7, counterAxisAlignItems: 'CENTER', paddingLeft: 10, paddingRight: 10, paddingTop: 6, paddingBottom: 6 }); st.strokes = [{ type: 'SOLID', color: hex('3A3A3A') }]; const dd = figma.createEllipse(); dd.resize(6, 6); dd.fills = [shop ? { type: 'SOLID', color: hex('4A90E2') } : P(RED)]; st.appendChild(dd); st.appendChild(MONO(shop ? 'Sklep' : 'Jesteś tutaj', { size: 10, s: 'Regular', white: true, opacity: 0.8 })); tp.appendChild(st);
    const tb2 = AL('VERTICAL', { itemSpacing: 8 }); t.appendChild(tb2); tb2.layoutSizingHorizontal = 'FILL'; fillW(tb2, H(shop ? 'Sklep z artykułami detailingowymi' : 'Usługi detailingowe', 24, { white: true, ls: -2, lh: 110 })); fillW(tb2, T(shop ? 'Renomowana chemia i akcesoria — te same, na których pracujemy w pracowni.' : 'Polerowanie, folie, renowacja skóry, wygłuszanie. Od 2014 roku w Komornikach.', { size: 14.5, white: true, opacity: 0.65 })); gap(tb2, 8); tb2.appendChild(T(shop ? 'PRZEJDŹ DO MYLNA25.PL  ↗' : 'WRÓĆ NA GÓRĘ  →', { f: 'Archivo', s: 'Bold', size: 13, ls: 6, white: true })); gap(m8, 12); }
  gap(m8, 30); const mfl = AL('VERTICAL', { itemSpacing: 24, paddingTop: 34, name: 'Linki' }); border(mfl, { type: 'SOLID', color: hex('2C2C2C') }, { t: 1 }); m8.appendChild(mfl); mfl.layoutSizingHorizontal = 'FILL';
  mfl.appendChild(logoA('POZNAŃSKA', '107', '#FFFFFF', 1)); mfl.appendChild(T('Pracownia detailingu w Komornikach.\nOd 2014 roku.', { size: 15, white: true, opacity: 0.65, lh: 150 }));
  for (const [h, items] of [['Nawigacja', ['Usługi', 'Realizacje', 'O nas', 'Kontakt']], ['Kontakt', ['+48 733 222 954', 'ul. Poznańska 107, Komorniki', '8:00–16:00']]]) { const c = AL('VERTICAL', { itemSpacing: 9 }); c.appendChild(MONO(h, { size: 11, s: 'Regular', c: 'tekst/trzeci' })); for (const it of items) c.appendChild(T(it, { size: 15.5, white: true, opacity: 0.9 })); mfl.appendChild(c); }
  gap(m8, 30); const mlg = AL('VERTICAL', { itemSpacing: 6, paddingTop: 18, name: 'Prawa' }); border(mlg, { type: 'SOLID', color: hex('2C2C2C') }, { t: 1 }); m8.appendChild(mlg); mlg.layoutSizingHorizontal = 'FILL'; mlg.appendChild(T('© 2026 Poznańska 107. Wszelkie prawa zastrzeżone.', { size: 12.5, c: 'tekst/trzeci' })); mlg.appendChild(T('Krzysztof Zalewski · Koncept A', { size: 12.5, c: 'tekst/trzeci' }));
  // przypięte: pasek Zadzwoń + pastylka sklepu
  const mcb = AL('HORIZONTAL', { itemSpacing: 10, paddingLeft: 14, paddingRight: 14, paddingTop: 10, paddingBottom: 10, name: 'Pasek „Zadzwoń” (przypięty do dołu ekranu)' }); mcb.fills = [{ type: 'SOLID', color: { r: 1, g: 1, b: 1 }, opacity: 0.96 }]; border(mcb, P('linia'), { t: 1 }); MA.appendChild(mcb); mcb.layoutPositioning = 'ABSOLUTE'; mcb.resize(390, 10); mcb.primaryAxisSizingMode = 'FIXED'; mcb.counterAxisSizingMode = 'AUTO';
  const mcbb = btnBox('Zadzwoń', { small: '733 222 954' }); mcb.appendChild(mcbb); mcbb.layoutSizingHorizontal = 'FILL'; mcbb.primaryAxisAlignItems = 'CENTER'; const mpin = btnBox('⌖', { ghost: true, noIcon: true }); mcb.appendChild(mpin); mcb.x = 0; mcb.y = 844 - mcb.height;
  const mpill = AL('HORIZONTAL', { itemSpacing: 10, counterAxisAlignItems: 'CENTER', paddingLeft: 16, paddingRight: 14, paddingTop: 11, paddingBottom: 11, topLeftRadius: 20, bottomLeftRadius: 20, name: 'Pastylka sklepu (przypięta)' }); mpill.fills = [P('tło/strona')]; mpill.strokes = [P('linia')]; mpill.effects = [{ type: 'DROP_SHADOW', color: { r: 0, g: 0, b: 0, a: 0.2 }, offset: { x: -6, y: 8 }, radius: 18, spread: 0, visible: true, blendMode: 'NORMAL' }];
  const mpd = figma.createEllipse(); mpd.resize(8, 8); mpd.fills = [P('sklep/cobalt')]; mpill.appendChild(mpd); const mpt2 = T('SKLEP MYLNA25.PL', { f: 'Archivo', s: 'Bold', size: 11.5, ls: 10, c: INK }); mpt2.setRangeFills(6, 16, [P('sklep/cobalt')]); mpill.appendChild(mpt2); mpill.appendChild(T('↗', { size: 13, c: 'sklep/cobalt' }));
  MA.appendChild(mpill); mpill.layoutPositioning = 'ABSOLUTE'; mpill.x = 390 - mpill.width; mpill.y = 844 - 92 - mpill.height;
  say('Wersja A: mobile gotowe.');

  // ---------------- MENU A ----------------
  const DDA = AL('VERTICAL', { name: 'Desktop — menu Usługi rozwinięte (wersja A)', clipsContent: true }); DDA.resize(1440, 100); DDA.counterAxisSizingMode = 'FIXED'; DDA.primaryAxisSizingMode = 'AUTO'; DDA.fills = [P('tło/strona')]; page.appendChild(DDA); DDA.x = 1600 + 390 + 160; DDA.y = 0;
  topbar(DDA, false); header(DDA, false, true);
  const heroClone = hero.clone(); DDA.appendChild(heroClone); heroClone.layoutSizingHorizontal = 'FILL';
  const mg = AL('VERTICAL', { name: 'Megamenu — Usługi', paddingLeft: 56, paddingRight: 56, paddingTop: 40, paddingBottom: 0 }); mg.fills = [P('tło/strona')]; border(mg, P('linia'), { b: 1 }); mg.effects = [{ type: 'DROP_SHADOW', color: { r: 0, g: 0, b: 0, a: 0.35 }, offset: { x: 0, y: 40 }, radius: 60, spread: -40, visible: true, blendMode: 'NORMAL' }];
  DDA.appendChild(mg); mg.layoutPositioning = 'ABSOLUTE'; mg.resize(1440, 10); mg.counterAxisSizingMode = 'FIXED'; mg.primaryAxisSizingMode = 'AUTO'; mg.x = 0; mg.y = 42 + 80;
  const mgg = AL('HORIZONTAL', { itemSpacing: 48, name: 'kolumny', paddingBottom: 36 }); mg.appendChild(mgg); mgg.layoutSizingHorizontal = 'FILL';
  const mgGroups = [['Wnętrze', '02', ['Kompleksowa pielęgnacja wnętrza', 'Renowacja tapicerki skórzanej']], ['Zewnątrz', '06', ['Zabezpieczenie lakieru', 'Zmiana koloru folią', 'Polerowanie lakieru', 'Korekta reflektorów', 'Usuwanie wgnieceń', 'Przyciemnianie szyb']], ['Wygłuszanie', '01', ['Wygłuszanie / wyciszanie pojazdu']]];
  for (const [g, n, items] of mgGroups) { const c = AL('VERTICAL', { name: g }); mgg.appendChild(c); c.layoutSizingHorizontal = 'FILL'; const h = AL('HORIZONTAL', { primaryAxisAlignItems: 'SPACE_BETWEEN', paddingBottom: 14 }); border(h, P('linia'), { b: 1 }); h.appendChild(MONO(g, { s: 'Regular', c: 'tekst/trzeci', size: 11.5 })); h.appendChild(MONO(n, { s: 'Regular', c: 'tekst/trzeci', size: 11.5 })); c.appendChild(h); h.layoutSizingHorizontal = 'FILL'; gap(c, 6);
    for (const it of items) { const hot = it === 'Renowacja tapicerki skórzanej'; const r = AL('HORIZONTAL', { itemSpacing: 10, counterAxisAlignItems: 'CENTER', primaryAxisAlignItems: 'SPACE_BETWEEN', paddingTop: 9, paddingBottom: 9, paddingLeft: hot ? 8 : 0, name: hot ? it + ' (najechane)' : it }); c.appendChild(r); r.layoutSizingHorizontal = 'FILL'; const l = AL('HORIZONTAL', { itemSpacing: 8, counterAxisAlignItems: 'CENTER' }); l.appendChild(T(it, { f: 'Archivo', s: 'SemiBold', size: 16, c: hot ? RED : INK })); if (hot) { const tg = AL('HORIZONTAL', { paddingLeft: 7, paddingRight: 7, paddingTop: 3, paddingBottom: 3 }); tg.fills = [P(RED)]; tg.appendChild(T('SPECJALNOŚĆ', { f: 'Geist Mono', size: 10, ls: 10, white: true })); l.appendChild(tg); } r.appendChild(l); if (hot) r.appendChild(T('→', { size: 15, c: RED })); } }
  const mgp = AL('VERTICAL', { name: 'Podgląd usługi' }); mgg.appendChild(mgp); const mgpi = polyVector('Podgląd — zdjęcie', 340, 374, [[54, 0], [340, 0], [340, 374], [0, 374]]); mgpi.fills = imgFill(IM.leather); mgp.appendChild(mgpi); const mgpc = AL('VERTICAL', { paddingTop: 10 }); mgpc.appendChild(MONO('Renowacja tapicerki skórzanej', { s: 'Regular', size: 11 })); mgp.appendChild(mgpc);
  const mgs = AL('HORIZONTAL', { primaryAxisAlignItems: 'SPACE_BETWEEN', counterAxisAlignItems: 'CENTER', paddingTop: 18, paddingBottom: 18, name: 'Pasek — druga firma' }); border(mgs, P('linia'), { t: 1 }); mg.appendChild(mgs); mgs.layoutSizingHorizontal = 'FILL';
  const mgsT = T('DRUGA FIRMA   Szukasz chemii i akcesoriów do własnego auta? Zajrzyj do sklepu Mylna25.pl ↗', { size: 15 }); mgsT.setRangeFills(0, 11, [P('sklep/cobalt')]); mgsT.setRangeFontName(0, 11, { family: 'Geist Mono', style: 'Medium' }); const mgsI = mgsT.characters.indexOf('Mylna25.pl'); mgsT.setRangeFills(mgsI, mgsT.characters.length, [P('sklep/cobalt')]); mgsT.setRangeFontName(mgsI, mgsT.characters.length, { family: BODY, style: bodyStyle(600) }); mgs.appendChild(mgsT); mgs.appendChild(linkArrow('Umów rozmowę'));
  say('Wersja A: menu rozwinięte gotowe.');
  figma.viewport.scrollAndZoomIntoView([DA, MA, DDA]);
}

// ============================================================
// CZĘŚĆ C — nowa strona: desktop, mobile, menu (bento, fiolet + limonka)
// ============================================================
async function partC() {
  say('Wersja C: buduję…');
  let page = figma.root.children.find(p => p.name === 'Strona główna — wersja C');
  if (!page) { page = figma.createPage(); page.name = 'Strona główna — wersja C'; }
  await figma.setCurrentPageAsync(page);
  for (const c of [...page.children]) c.remove();

  // kroje (z bezpiecznym zamiennikiem Inter)
  const avail = await figma.listAvailableFontsAsync();
  const stylesOf = (fam) => avail.filter(f => f.fontName.family === fam).map(f => f.fontName.style);
  const pick = (fam, prefs) => { const s = stylesOf(fam); for (const p of prefs) if (s.includes(p)) return { family: fam, style: p }; return null; };
  const DISP = pick('Bricolage Grotesque', ['SemiBold', 'Semi Bold', 'Bold']) || { family: 'Inter', style: 'Semi Bold' };
  const DISPB = pick('Bricolage Grotesque', ['Bold', 'ExtraBold', 'SemiBold']) || { family: 'Inter', style: 'Bold' };
  const B4 = pick('Figtree', ['Regular']) || { family: 'Inter', style: 'Regular' };
  const B5 = pick('Figtree', ['Medium']) || { family: 'Inter', style: 'Medium' };
  const B7 = pick('Figtree', ['Bold', 'SemiBold']) || { family: 'Inter', style: 'Bold' };
  if (DISP.family === 'Inter') LOG.push('Brak kroju Bricolage Grotesque — nagłówki C w Inter.');
  if (B4.family === 'Inter') LOG.push('Brak kroju Figtree — tekst C w Inter.');
  await loadFonts([[DISP.family, DISP.style], [DISPB.family, DISPB.style], [B4.family, B4.style], [B5.family, B5.style], [B7.family, B7.style], ['Geist Mono', 'Regular'], ['Geist Mono', 'Medium'], ['Archivo', 'Black'], ['Archivo', 'ExtraBold']]);

  // zmienne kolorów C
  const cols = await figma.variables.getLocalVariableCollectionsAsync();
  let colC = cols.find(c => c.name === 'Kolory — Bento');
  if (!colC) { colC = figma.variables.createVariableCollection('Kolory — Bento'); colC.renameMode(colC.modes[0].modeId, 'Jasny'); }
  const modeC = colC.modes[0].modeId;
  const defs = [['tło/strona', '#F4F1F8'], ['tło/kafel', '#FFFFFF'], ['tło/liliowy', '#EBE3F4'], ['tło/liliowy-2', '#DCCDEE'], ['tekst/atrament', '#14101B'], ['tekst/drugi', '#4B4556'], ['tekst/trzeci', '#877F94'], ['linia', '#E2DAEC'], ['akcent/fiolet (Ultraviolet)', '#602F82'], ['akcent/fiolet-ciemny', '#1C0D2B'], ['akcent/fiolet-jasny', '#C6A3EC'], ['sklep/limonka (Lime)', '#CEDC00'], ['sklep/limonka-jasna', '#F3F7C4']];
  const allV = await figma.variables.getLocalVariablesAsync('COLOR');
  const VC = {};
  for (const [n, h] of defs) { let v = allV.find(x => x.variableCollectionId === colC.id && x.name === n); if (!v) { v = figma.variables.createVariable(n, colC, 'COLOR'); v.scopes = ['FRAME_FILL', 'SHAPE_FILL', 'TEXT_FILL', 'STROKE_COLOR']; } v.setValueForMode(modeC, hex(h)); VC[n] = v; }
  const P = (name, op = 1) => { const c = VC[name].valuesByMode[modeC]; return figma.variables.setBoundVariableForPaint({ type: 'SOLID', color: { r: c.r, g: c.g, b: c.b }, opacity: op }, 'color', VC[name]); };
  const PU = 'akcent/fiolet (Ultraviolet)', INK = 'tekst/atrament', LIME = 'sklep/limonka (Lime)', LIL = 'tło/liliowy';
  const W1 = { type: 'SOLID', color: { r: 1, g: 1, b: 1 } };
  const WA = (a) => ({ type: 'SOLID', color: { r: 1, g: 1, b: 1 }, opacity: a });
  const R = { xl: 34, l: 26, m: 18 };

  const T = (str, o = {}) => { const t = figma.createText(); const fn = o.fn || (o.w === 700 ? B7 : o.w === 500 ? B5 : B4); t.fontName = fn; t.characters = str; t.fontSize = o.size || 17; t.fills = [o.paint || (o.white ? W1 : P(o.c || 'tekst/drugi'))]; if (o.lh) t.lineHeight = { unit: 'PERCENT', value: o.lh }; if (o.ls !== undefined) t.letterSpacing = { unit: 'PERCENT', value: o.ls }; if (o.upper) t.textCase = 'UPPER'; if (o.align) t.textAlignHorizontal = o.align; if (o.name) t.name = o.name; if (o.opacity) t.opacity = o.opacity; return t; };
  const D = (str, size, o = {}) => T(str, Object.assign({ fn: o.bold ? DISPB : DISP, size, lh: o.lh || 98, ls: o.ls !== undefined ? o.ls : -3.8, c: o.c || INK }, o));
  const emph = (t, ph, paint) => { const i = t.characters.indexOf(ph); if (i < 0) return; t.setRangeFills(i, i + ph.length, [paint || P(PU)]); };
  const MONO = (str, o = {}) => T(str, Object.assign({ fn: { family: 'Geist Mono', style: 'Medium' }, size: 11.5, ls: 12, upper: true, c: 'tekst/drugi' }, o));
  const chip = (txt, o = {}) => { const c = AL('HORIZONTAL', { itemSpacing: 8, counterAxisAlignItems: 'CENTER', paddingLeft: 15, paddingRight: 15, paddingTop: 9, paddingBottom: 9, cornerRadius: 999, name: 'chip — ' + txt }); c.fills = [o.bg || WA(0.7)]; if (o.stroke !== false) c.strokes = [o.strokePaint || P(PU, 0.14)]; const d = figma.createEllipse(); d.resize(7, 7); d.fills = [o.dot || P(PU)]; c.appendChild(d); c.appendChild(MONO(txt, { size: 11, ls: 10, white: o.white, c: o.c || INK })); return c; };
  const glassChip = (txt) => chip(txt, { bg: WA(0.16), strokePaint: WA(0.28), dot: P(LIME), white: true });
  const goBtn = (sym, bg, fg, s = 48) => { const g = AL('HORIZONTAL', { primaryAxisAlignItems: 'CENTER', counterAxisAlignItems: 'CENTER', cornerRadius: 999, name: 'strzałka' }); fixedSize(g, s, s); g.fills = [bg]; g.appendChild(T(sym, { size: 18, paint: fg })); return g; };
  const pillBtn = (label, o = {}) => { const b = AL('HORIZONTAL', { itemSpacing: 12, counterAxisAlignItems: 'CENTER', primaryAxisAlignItems: 'CENTER', paddingLeft: 26, paddingRight: 26, paddingTop: 18, paddingBottom: 18, cornerRadius: 999, name: 'Przycisk — ' + label }); b.fills = [o.bg || P(PU)]; if (o.stroke) b.strokes = [o.stroke]; const fg = o.fg || W1; const ic = figma.createNodeFromSvg(`<svg width="20" height="20" viewBox="0 0 24 24" fill="none"><path d="M5 4h3.5l1.8 4.6-2.3 1.5a11 11 0 0 0 5.9 5.9l1.5-2.3L20 15.5V19a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z" stroke="#${o.icon || 'FFFFFF'}" stroke-width="1.8" stroke-linejoin="round"/></svg>`); if (o.phone !== false) b.appendChild(ic); else ic.remove(); b.appendChild(T(label, { fn: B7, size: 15.5, paint: fg })); if (o.small) { const sep = figma.createRectangle(); sep.resize(1, 18); sep.fills = [WA(0.35)]; b.appendChild(sep); b.appendChild(T(o.small, { fn: { family: 'Geist Mono', style: 'Medium' }, size: 12.5, paint: fg, opacity: 0.85 })); } return b; };
  const tile = (name, w, h, bg, o = {}) => { const f = AL('VERTICAL', { name, cornerRadius: o.r || R.xl, paddingLeft: o.p !== undefined ? o.p : 32, paddingRight: o.p !== undefined ? o.p : 32, paddingTop: o.p !== undefined ? o.p : 32, paddingBottom: o.p !== undefined ? o.p : 32, primaryAxisAlignItems: o.align || 'SPACE_BETWEEN', clipsContent: true }); fixedSize(f, w, h); f.fills = [bg]; return f; };
  const roadBg = (parent, w, x, y, op, color) => { const r = figma.createNodeFromSvg(roadSvg(color || '#FFFFFF', w, Math.round(w * 299 / 346))); r.name = 'znak drogi (tło)'; r.opacity = op; parent.appendChild(r); r.layoutPositioning = 'ABSOLUTE'; r.x = x; r.y = y; return r; };
  const logoC = (top, num, color, s = 1) => { const l = AL('HORIZONTAL', { itemSpacing: 12 * s, counterAxisAlignItems: 'CENTER', name: 'Logo — ' + top + ' ' + num }); const m = figma.createNodeFromSvg(roadSvg(color, 46, 40)); m.resize(44 * s, 38 * s); l.appendChild(m); const t = AL('VERTICAL', { itemSpacing: 4 * s }); const a = T(top, { fn: { family: 'Archivo', style: 'ExtraBold' }, size: 11 * s, ls: 9 }); const b = T(num, { fn: { family: 'Archivo', style: 'Black' }, size: 26 * s, lh: 80, ls: -1.5 }); a.fills = b.fills = [{ type: 'SOLID', color: hex(color) }]; t.appendChild(a); t.appendChild(b); l.appendChild(t); return l; };
  const grad = (stops, tr) => ({ type: 'GRADIENT_LINEAR', gradientTransform: tr || [[0, 1, 0], [-1, 0, 1]], gradientStops: stops.map(([p, c, a]) => ({ position: p, color: Object.assign({}, hex(c), { a }) })) });
  const overlay = (f, w, h, stops) => { const o = figma.createRectangle(); o.name = 'przyciemnienie'; f.appendChild(o); if (f.layoutMode && f.layoutMode !== 'NONE') o.layoutPositioning = 'ABSOLUTE'; o.x = 0; o.y = 0; o.resize(w, h); o.constraints = { horizontal: 'STRETCH', vertical: 'STRETCH' }; o.fills = [grad(stops)]; return o; };
  const imgF = (h, fallback) => h ? [imgPaint(h)] : [fallback || P(LIL)];
  const pos = (parent, node, x, y) => { parent.appendChild(node); if (parent.layoutMode && parent.layoutMode !== 'NONE') node.layoutPositioning = 'ABSOLUTE'; node.x = x; node.y = y; return node; };

  // zdjęcia
  const IMS = { bmw: ['1787178605268-36282fb87172', 1800], leather: ['1781281209767-d5bcca177f79', 1400], leather2: ['1775848366579-3178bc69115c', 900], dash: ['1771491237218-cbd4a707497e', 900], ppf: ['1617898528081-20d57598d40d', 900], blue: ['1632605157148-6313421c504b', 900], pol: ['1780558852671-e47265577239', 900], head: ['1665944956738-7bde2372622d', 900], dent: ['1788030467582-663f136ce63f', 900], tint: ['1690022676526-2762ac826843', 900], door: ['1599836653544-c39c4666e627', 900], polish: ['1780558852670-3f49298ecc1f', 1100], stitch: ['1781281209199-a49600e1fcf0', 700], wrap: ['1646531840695-62810bcd1171', 800], drops: ['1770700391793-22fc46041c2b', 700], garage: ['1787178605090-8532e8a6ba00', 1100], door2: ['1778784076372-33d719338063', 800], red: ['1711513503808-53380d724182', 1100], team: ['1665326278095-6526bd0990d8', 1100] };
  const IM = {}; for (const k of Object.keys(IMS)) IM[k] = await imgHash(IMS[k][0], IMS[k][1]);
  say('Wersja C: zdjęcia pobrane.');

  const svcData = [['wnetrze', 'Wnętrze', '01', 'Kompleksowa pielęgnacja wnętrza', 'Dokładne czyszczenie, odświeżenie i zabezpieczenie wszystkich powierzchni we wnętrzu auta.', 'dash'], ['wnetrze', 'Wnętrze', '02', 'Renowacja tapicerki skórzanej', 'Naprawa uszkodzeń, odświeżenie koloru i zabezpieczenie skóry — aby znów wyglądała i była przyjemna w dotyku.', 'leather2', true], ['zewnatrz', 'Zewnątrz', '03', 'Zabezpieczenie lakieru', 'Folia ochronna, powłoka lub wosk — dobrane do auta i sposobu, w jaki z niego korzystasz.', 'ppf'], ['zewnatrz', 'Zewnątrz', '04', 'Zmiana koloru folią', 'Oklejanie całego auta lub wybranych elementów — nowy wygląd bez ingerencji w lakier.', 'blue'], ['zewnatrz', 'Zewnątrz', '05', 'Polerowanie lakieru', 'Usuwanie rys i matowienia, odzyskanie głębi koloru i połysku.', 'pol'], ['zewnatrz', 'Zewnątrz', '06', 'Korekta reflektorów', 'Przywracamy przejrzystość zmatowiałych kloszy — lepszy wygląd i widoczność.', 'head'], ['zewnatrz', 'Zewnątrz', '07', 'Usuwanie wgnieceń', 'Likwidacja wgnieceń i poprawa wyglądu karoserii.', 'dent'], ['zewnatrz', 'Zewnątrz', '08', 'Przyciemnianie szyb', 'Folie dobrane do auta — więcej prywatności i komfortu podczas jazdy.', 'tint'], ['wyglus', 'Wygłuszanie', '09', 'Wygłuszanie / wyciszanie pojazdu', 'Mniej hałasu z drogi i układu jezdnego, wyższy komfort w trasie.', 'door']];
  const stepsC = [['1', 'Rozmowa i poznanie potrzeb', 'Spokojna rozmowa bez narzucania własnej opinii. Dopytujemy i słuchamy, czego potrzebujesz — to podstawa usługi szytej na miarę.'], ['2', 'Propozycja rozwiązania', 'Proponujemy kompleksowe rozwiązanie dopasowane do Ciebie i wspólnie szukamy złotego środka.'], ['3', 'Wycena', 'Ustalamy kwotę za każdą usługę lub jej część — wiesz, za co płacisz.'], ['4', 'Termin', 'Ustalamy termin dogodny dla obu stron.'], ['5', 'Realizacja i odbiór', 'Wykonujemy prace, a przy odbiorze razem oglądamy efekt.']];

  // ---- wspólne bloki ----
  function topbarC(parent, mobile) {
    const tb = AL('HORIZONTAL', { name: 'Pasek górny — przełącznik firm', primaryAxisAlignItems: 'SPACE_BETWEEN', counterAxisAlignItems: 'CENTER', paddingLeft: mobile ? 12 : 28, paddingRight: mobile ? 12 : 28, paddingTop: 6, paddingBottom: 6 }); tb.fills = [P(INK)]; tb.resize(mobile ? 390 : 1440, 50); parent.appendChild(tb); tb.layoutSizingHorizontal = 'FILL';
    const sw = AL('HORIZONTAL', { itemSpacing: 12, counterAxisAlignItems: 'CENTER', name: 'przełącznik' }); tb.appendChild(sw); if (mobile) sw.layoutSizingHorizontal = 'FILL';
    if (!mobile) sw.appendChild(MONO('Nasze firmy', { paint: { type: 'SOLID', color: hex('8F879C') }, s: 'Regular' }));
    const row = AL('HORIZONTAL', { itemSpacing: 6 }); sw.appendChild(row); if (mobile) row.layoutSizingHorizontal = 'FILL';
    for (const [n, tag, on] of [['Poznańska 107', 'Usługi', true], ['Mylna25 ↗', 'Sklep', false]]) {
      const o = AL('HORIZONTAL', { itemSpacing: 10, counterAxisAlignItems: 'CENTER', primaryAxisAlignItems: 'CENTER', paddingLeft: 10, paddingRight: 16, paddingTop: 6, paddingBottom: 6, cornerRadius: 999, name: on ? 'Usługi (aktywne)' : 'Sklep' }); o.fills = on ? [W1] : []; if (!on) o.strokes = [WA(0.14)];
      const mk = AL('HORIZONTAL', { primaryAxisAlignItems: 'CENTER', counterAxisAlignItems: 'CENTER', cornerRadius: 999 }); fixedSize(mk, 26, 26); mk.fills = [on ? P(PU) : P(LIME)]; const rm = figma.createNodeFromSvg(roadSvg(on ? '#FFFFFF' : '#14101B', 13, 11)); mk.appendChild(rm); o.appendChild(mk);
      o.appendChild(T(n, { fn: B7, size: 13.5, paint: on ? P(INK) : { type: 'SOLID', color: hex('C8C0D4') } })); if (!mobile) o.appendChild(MONO(tag, { size: 10, paint: on ? P('tekst/trzeci') : { type: 'SOLID', color: hex('8F879C') } }));
      row.appendChild(o); if (mobile) o.layoutSizingHorizontal = 'FILL';
    }
    if (!mobile) { const info = AL('HORIZONTAL', { itemSpacing: 24, counterAxisAlignItems: 'CENTER' }); for (const s of ['☎  +48 733 222 954', '⌖  ul. Poznańska 107, Komorniki', '◷  8:00–16:00']) info.appendChild(T(s, { size: 13, paint: { type: 'SOLID', color: hex('D8D2E0') } })); tb.appendChild(info); }
    return tb;
  }
  function headerC(parent, mobile, open) {
    const wr = AL('VERTICAL', { name: 'Nagłówek (pływająca pastylka)', paddingLeft: mobile ? 12 : 28, paddingRight: mobile ? 12 : 28, paddingTop: 10 }); wr.resize(mobile ? 390 : 1440, 10); wr.counterAxisSizingMode = 'FIXED'; wr.primaryAxisSizingMode = 'AUTO'; parent.appendChild(wr); wr.layoutSizingHorizontal = 'FILL';
    const pill = AL('HORIZONTAL', { primaryAxisAlignItems: 'SPACE_BETWEEN', counterAxisAlignItems: 'CENTER', paddingLeft: mobile ? 18 : 24, paddingRight: 8, paddingTop: 8, paddingBottom: 8, cornerRadius: 999, name: 'pastylka' }); pill.fills = [WA(0.9)]; pill.strokes = [P(PU, 0.1)]; pill.effects = [{ type: 'DROP_SHADOW', color: { r: 0.16, g: 0.04, b: 0.27, a: 0.28 }, offset: { x: 0, y: 14 }, radius: 44, spread: -18, visible: true, blendMode: 'NORMAL' }]; wr.appendChild(pill); pill.layoutSizingHorizontal = 'FILL';
    pill.appendChild(logoC('POZNAŃSKA', '107', '#14101B', mobile ? 0.85 : 1));
    if (mobile) { const bg = AL('HORIZONTAL', { primaryAxisAlignItems: 'CENTER', counterAxisAlignItems: 'CENTER', cornerRadius: 999, name: 'menu (hamburger)' }); fixedSize(bg, 48, 48); bg.fills = [P(LIL)]; bg.appendChild(T('=', { size: 22, c: INK })); pill.appendChild(bg); return wr; }
    const nav = AL('HORIZONTAL', { itemSpacing: 2, counterAxisAlignItems: 'CENTER', name: 'Menu' }); pill.appendChild(nav);
    for (const n of ['Usługi', 'Realizacje', 'O nas', 'Kontakt']) { const it = AL('HORIZONTAL', { paddingLeft: 20, paddingRight: 20, paddingTop: 13, paddingBottom: 13, cornerRadius: 999, name: n }); const hot = open && n === 'Usługi'; it.fills = hot ? [P(LIL)] : []; it.appendChild(T(n === 'Usługi' ? (open ? 'Usługi ⌃' : 'Usługi ⌄') : n, { fn: B7, size: 15.5, c: hot ? PU : 'tekst/drugi' })); nav.appendChild(it); }
    pill.appendChild(pillBtn('Zadzwoń', { small: '733 222 954' }));
    return wr;
  }
  function svcCard(d, w) {
    const [g, gl, n, t, desc, img, spec] = d;
    const c = AL('VERTICAL', { name: 'Karta — ' + t, cornerRadius: R.l, paddingLeft: 10, paddingRight: 10, paddingTop: 10, paddingBottom: 10 }); c.resize(w, 10); c.counterAxisSizingMode = 'FIXED'; c.primaryAxisSizingMode = 'AUTO'; c.fills = [P('tło/kafel')];
    const im = figma.createFrame(); im.name = 'zdjęcie (wypełnienie)'; im.resize(w - 20, Math.round((w - 20) * 0.775)); im.cornerRadius = 16; im.fills = imgF(IM[img]); im.clipsContent = true; c.appendChild(im);
    const ch = chip(gl, { bg: WA(0.88), stroke: false }); pos(im, ch, 12, 12); const nb = AL('HORIZONTAL', { primaryAxisAlignItems: 'CENTER', counterAxisAlignItems: 'CENTER', cornerRadius: 999 }); fixedSize(nb, 34, 34); nb.fills = [P(INK)]; nb.appendChild(MONO(n, { white: true, ls: 2 })); pos(im, nb, w - 20 - 12 - 34, 12);
    const b = AL('VERTICAL', { itemSpacing: 10, paddingLeft: 12, paddingRight: 12, paddingTop: 18, paddingBottom: 8 }); c.appendChild(b); b.layoutSizingHorizontal = 'FILL';
    const tt = AL('HORIZONTAL', { itemSpacing: 8, counterAxisAlignItems: 'CENTER' }); tt.layoutWrap = 'WRAP'; tt.counterAxisSpacing = 6; b.appendChild(tt); tt.layoutSizingHorizontal = 'FILL'; tt.appendChild(D(t, 24, { ls: -2.5, lh: 108 })); if (spec) { const bd = AL('HORIZONTAL', { paddingLeft: 9, paddingRight: 9, paddingTop: 3, paddingBottom: 3, cornerRadius: 999 }); bd.fills = [P(PU)]; bd.appendChild(MONO('Specjalność', { size: 10, white: true })); tt.appendChild(bd); }
    for (const x of tt.children) if (x.type === 'TEXT') { x.layoutSizingHorizontal = 'FILL'; x.textAutoResize = 'HEIGHT'; }
    fillW(b, T(desc, { size: 15, lh: 150 }));
    const go = AL('HORIZONTAL', { primaryAxisAlignItems: 'SPACE_BETWEEN', counterAxisAlignItems: 'CENTER', paddingTop: 14 }); border(go, P('linia'), { t: 1 }); b.appendChild(go); go.layoutSizingHorizontal = 'FILL'; go.appendChild(T('Zapytaj o usługę', { fn: B7, size: 14.5, c: PU })); go.appendChild(goBtn('→', P(LIL), P(INK), 38));
    return c;
  }
  function ctaCard(w, h) { const c = tile('Karta — Nie znalazłeś czego szukasz?', w, h, P(PU), { r: R.l, p: 30 }); roadBg(c, 300, w - 250, h - 230, 0.08); const top = AL('VERTICAL', { itemSpacing: 22 }); c.appendChild(top); top.layoutSizingHorizontal = 'FILL'; top.appendChild(chip('Szyte na miarę', { bg: P(LIME), stroke: false, dot: P(INK) })); fillW(top, D('Nie znalazłeś czego szukasz?', 34, { white: true, lh: 100 })); fillW(top, T('Robimy też rzeczy, których nie ma na liście. Zadzwoń — porozmawiamy.', { size: 16, white: true, opacity: 0.8 })); c.appendChild(pillBtn('733 222 954', { bg: P(LIME), fg: P(INK), icon: '14101B' })); return c; }
  function seg(parent) { const s = AL('HORIZONTAL', { itemSpacing: 2, paddingLeft: 5, paddingRight: 5, paddingTop: 5, paddingBottom: 5, cornerRadius: 999, name: 'Przełącznik obszarów' }); s.fills = [P('tło/kafel')]; s.strokes = [P('linia')]; for (const [n, c, on] of [['Wnętrze', '02', true], ['Zewnątrz', '06', false], ['Wygłuszanie', '01', false]]) { const b = AL('HORIZONTAL', { itemSpacing: 10, counterAxisAlignItems: 'CENTER', paddingLeft: 18, paddingRight: 18, paddingTop: 13, paddingBottom: 13, cornerRadius: 999, name: n }); b.fills = on ? [P(INK)] : []; b.appendChild(T(n, { fn: B7, size: 15, white: on, c: 'tekst/drugi' })); b.appendChild(MONO(c, { size: 10.5, white: on, c: 'tekst/trzeci', opacity: 0.7 })); s.appendChild(b); } parent.appendChild(s); return s; }
  const arrowsC = () => { const a = AL('HORIZONTAL', { itemSpacing: 8, name: 'strzałki' }); for (const s of ['←', '→']) { const g = goBtn(s, P('tło/kafel'), P(INK), 56); g.strokes = [P('linia')]; a.appendChild(g); } return a; };
  const progress = (parent, w, frac) => { const r = AL('HORIZONTAL', { itemSpacing: 18, counterAxisAlignItems: 'CENTER', name: 'postęp' }); parent.appendChild(r); r.layoutSizingHorizontal = 'FILL'; const bar = figma.createFrame(); bar.name = 'pasek'; bar.resize(w, 4); bar.cornerRadius = 4; bar.fills = [P('tło/liliowy-2')]; r.appendChild(bar); bar.layoutSizingHorizontal = 'FILL'; const i = figma.createRectangle(); i.resize(w * frac, 4); i.cornerRadius = 4; i.fills = [P(PU)]; bar.appendChild(i); r.appendChild(MONO('Przeciągnij lub użyj strzałek', { c: 'tekst/trzeci', s: 'Regular' })); };
  const headC = (parent, chipTxt, title, em, para, right) => { const r = AL('HORIZONTAL', { primaryAxisAlignItems: 'SPACE_BETWEEN', counterAxisAlignItems: 'MAX', itemSpacing: 28, name: 'nagłówek sekcji' }); parent.appendChild(r); r.layoutSizingHorizontal = 'FILL'; const l = AL('VERTICAL', { itemSpacing: 18 }); r.appendChild(l); l.appendChild(chip(chipTxt)); const h = D(title, 59); emph(h, em); l.appendChild(h); if (para && right !== 'para-left') { const p = T(para, { size: 18, lh: 155 }); r.appendChild(p); p.resize(520, p.height); p.textAutoResize = 'HEIGHT'; } else if (para) { const p = T(para, { size: 18, lh: 155 }); l.appendChild(p); p.resize(640, p.height); p.textAutoResize = 'HEIGHT'; } if (right && right !== 'para-left') r.appendChild(right); gap(parent, 40); return r; };

  // ---------------- DESKTOP C ----------------
  const DC = AL('VERTICAL', { name: 'Strona główna — wersja C (1440)', clipsContent: true }); DC.resize(1440, 100); DC.counterAxisSizingMode = 'FIXED'; DC.primaryAxisSizingMode = 'AUTO'; DC.fills = [P('tło/strona')]; page.appendChild(DC); DC.x = 0; DC.y = 0;
  topbarC(DC, false); headerC(DC, false, false);
  const col = (n) => n * 102.5 + (n - 1) * 14; const cx = (i) => i * (102.5 + 14);
  const wrapS = (name, pt) => { const s = AL('VERTICAL', { name, paddingLeft: 28, paddingRight: 28, paddingTop: pt !== undefined ? pt : 96 }); DC.appendChild(s); s.layoutSizingHorizontal = 'FILL'; return s; };
  const bento = (parent, h, name) => { const b = figma.createFrame(); b.name = name || 'bento'; b.fills = []; b.resize(1384, h); b.clipsContent = false; parent.appendChild(b); return b; };

  // HERO
  const sh = wrapS('Hero (bento)', 14); const hb = bento(sh, 732, 'Hero — siatka bento');
  const hm = figma.createFrame(); hm.name = 'Slider (zdjęcie: wypełnienie)'; hm.resize(col(8), 732); hm.cornerRadius = R.xl; hm.fills = imgF(IM.bmw); hm.clipsContent = true; hb.appendChild(hm);
  overlay(hm, col(8), 732, [[0, '140823', 0.35], [0.28, '140823', 0], [0.48, '140823', 0.15], [1, '140823', 0.9]]);
  pos(hm, glassChip('Studio detailingu · Komorniki · od 2014'), 34, 30);
  const hbody = AL('VERTICAL', { itemSpacing: 22, name: 'treść' }); hbody.resize(620, 10); hbody.counterAxisSizingMode = 'FIXED'; hbody.primaryAxisSizingMode = 'AUTO';
  const h1 = fillW(hbody, D('Detailing szyty\nna miarę.', 83, { white: true, lh: 96 })); emph(h1, 'szyty', P(LIME));
  fillW(hbody, T('Od 2014 roku dopasowujemy usługę do auta i do Ciebie — bez gotowych pakietów.', { size: 19, white: true, opacity: 0.84, lh: 155 }));
  const hct = AL('HORIZONTAL', { itemSpacing: 12 }); hct.appendChild(pillBtn('Zadzwoń', { small: '+48 733 222 954' })); hct.appendChild(pillBtn('Zobacz realizacje ↓', { bg: WA(0.14), stroke: WA(0.35), phone: false })); hbody.appendChild(hct);
  pos(hm, hbody, 46, 732 - 46 - 290);
  const dots = AL('HORIZONTAL', { itemSpacing: 6, counterAxisAlignItems: 'CENTER', paddingLeft: 12, paddingRight: 12, paddingTop: 10, paddingBottom: 10, cornerRadius: 999, name: 'kropki slajdów' }); dots.fills = [WA(0.14)]; for (let i = 0; i < 4; i++) { const d = figma.createRectangle(); d.resize(i === 0 ? 34 : 8, 8); d.cornerRadius = 8; d.fills = [i === 0 ? P(LIME) : WA(0.5)]; dots.appendChild(d); }
  pos(hm, dots, col(8) - 34 - 50 - 110, 732 - 46 - 40); const pp = goBtn('॥', WA(0.14), W1, 40); pos(hm, pp, col(8) - 34 - 40, 732 - 46 - 40);
  const hp = tile('Kafel — Zadzwoń', col(4), 235, P(PU)); hb.appendChild(hp); hp.x = cx(8); roadBg(hp, 210, col(4) - 170, -30, 0.08);
  hp.appendChild(MONO('Zadzwoń — główny kontakt', { white: true, opacity: 0.75 }));
  const hpr = AL('HORIZONTAL', { primaryAxisAlignItems: 'SPACE_BETWEEN', counterAxisAlignItems: 'MAX' }); hp.appendChild(hpr); hpr.layoutSizingHorizontal = 'FILL'; const hpl = AL('VERTICAL', { itemSpacing: 8 }); hpl.appendChild(D('733 222 954', 48, { white: true, ls: -4.5 })); hpl.appendChild(T('8:00–16:00 · zadzwoń i umów się', { size: 14.5, white: true, opacity: 0.8 })); hpr.appendChild(hpl); hpr.appendChild(goBtn('☎', W1, P(INK), 52));
  const hs = AL('VERTICAL', { name: 'Kafel — Specjalność (zdjęcie: wypełnienie)', primaryAxisAlignItems: 'MAX', paddingLeft: 24, paddingRight: 24, paddingBottom: 22, cornerRadius: R.xl, clipsContent: true }); fixedSize(hs, col(4), 235); hs.fills = imgF(IM.leather); hb.appendChild(hs); hs.x = cx(8); hs.y = 249;
  overlay(hs, col(4), 235, [[0.08, '1C0D2B', 0], [0.52, '1C0D2B', 0.55], [1, '1C0D2B', 0.94]]);
  const hsr = AL('HORIZONTAL', { primaryAxisAlignItems: 'SPACE_BETWEEN', counterAxisAlignItems: 'MAX' }); hs.appendChild(hsr); hsr.layoutSizingHorizontal = 'FILL'; const hsl = AL('VERTICAL', { itemSpacing: 12 }); hsl.appendChild(chip('Specjalność', { bg: P(LIME), stroke: false, dot: P(INK) })); hsl.appendChild(D('Renowacja tapicerki\nskórzanej', 26, { white: true, ls: -3, lh: 105 })); hsr.appendChild(hsl); hsr.appendChild(goBtn('→', W1, P(INK)));
  const hshop = tile('Kafel — Sklep Mylna25', col(2), 235, P(LIME), { p: 22 }); hb.appendChild(hshop); hshop.x = cx(8); hshop.y = 497;
  hshop.appendChild(MONO('Sklep', { c: INK, opacity: 0.7 })); const hsb = AL('VERTICAL', { itemSpacing: 2 }); hsb.appendChild(D('Mylna25.pl', 23, { bold: true, ls: -3 })); hsb.appendChild(D('chemia i akcesoria', 17, { ls: -2, opacity: 0.8 })); hshop.appendChild(hsb); pos(hshop, goBtn('↗', P(INK), P(LIME), 42), col(2) - 16 - 42, 16);
  const hadr = tile('Kafel — Lokalizacja', col(2), 235, P('tło/kafel'), { p: 22 }); hb.appendChild(hadr); hadr.x = cx(10); hadr.y = 497;
  hadr.appendChild(MONO('Lokalizacja', { c: 'tekst/trzeci' })); const had = AL('VERTICAL', { itemSpacing: 4 }); had.appendChild(D('ul. Poznańska 107', 21, { ls: -3, lh: 110 })); had.appendChild(T('Komorniki · 8:00–16:00', { size: 13.5 })); hadr.appendChild(had);

  // USP
  const s1 = wrapS('Dlaczego Poznańska 107');
  headC(s1, 'Dlaczego Poznańska 107', 'Małe studio detialingowe. Wielkie efekty.', 'Wielkie efekty.', 'Nie jesteśmy dużą siecią i nie chcemy nią być. Dzięki temu każdy klient i każde auto dostają tyle czasu, ile potrzebują.');
  const ub = bento(s1, 494, 'USP — bento');
  const u1 = tile('USP 01 — 2014', col(5), 494, grad([[0, '2C1443', 1], [0.7, '1C0D2B', 1]], [[0.6, 0.8, 0], [-0.8, 0.6, 0.5]])); ub.appendChild(u1); roadBg(u1, 380, col(5) - 320, 494 - 270, 0.12);
  const n01 = AL('HORIZONTAL', { primaryAxisAlignItems: 'CENTER', counterAxisAlignItems: 'CENTER', cornerRadius: 999 }); fixedSize(n01, 42, 42); n01.fills = [WA(0.14)]; n01.appendChild(MONO('01', { white: true, ls: 2 })); u1.appendChild(n01);
  const big = D('2014', 170, { bold: true, ls: -7, lh: 80 }); big.fills = [grad([[0.2, 'FFFFFF', 1], [1, 'C6A3EC', 1]])]; u1.appendChild(big);
  const u1t = AL('VERTICAL', { itemSpacing: 12 }); u1.appendChild(u1t); u1t.layoutSizingHorizontal = 'FILL'; fillW(u1t, D('Doświadczenie od 2014 roku', 27, { white: true, ls: -2.5, lh: 108 })); fillW(u1t, T('Znamy branżę od lat. Przetrwaliśmy wiele zmieniających się trendów, więc wiemy, co naprawdę się sprawdza.', { size: 15.5, white: true, opacity: 0.8 }));
  const uT = (name, w, h, bg, n, title, txt, dark, x, y) => { const u = tile(name, w, h, bg, { align: 'MIN' }); u.itemSpacing = 0; ub.appendChild(u); u.x = x; u.y = y; const nn = AL('HORIZONTAL', { primaryAxisAlignItems: 'CENTER', counterAxisAlignItems: 'CENTER', cornerRadius: 999 }); fixedSize(nn, 42, 42); nn.fills = [dark ? WA(0.14) : (bg === 'lil' ? W1 : P(LIL))]; nn.appendChild(MONO(n, { white: dark, c: PU, ls: 2 })); u.appendChild(nn); gap(u, 26); fillW(u, D(title, 27, { white: dark, ls: -2.5, lh: 108 })); gap(u, 12); fillW(u, T(txt, { size: 15.5, white: dark, opacity: dark ? 0.72 : undefined })); return u; };
  uT('USP 02', col(4), 240, P('tło/kafel'), '02', 'Indywidualne podejście', 'Mniejsza skala to więcej uwagi dla każdego klienta i każdego auta. Usługa jest szyta na miarę.', false, cx(5), 0);
  uT('USP 03', col(3), 240, P(INK), '03', 'Bliska relacja z klientem', 'Bezpośredni kontakt zamiast anonimowego procesu.', true, cx(9), 0);
  const u4 = uT('USP 04', col(7), 240, P(LIL), '04', 'Siła poleceń', 'Nowi klienci przychodzą od dotychczasowych. Tak wygląda zaufanie budowane latami.', false, cx(5), 254); u4.children[0].fills = [W1]; for (const ch of u4.children) if (ch.type === 'TEXT') { ch.layoutSizingHorizontal = 'FIXED'; ch.resize(560, ch.height); ch.textAutoResize = 'HEIGHT'; } pos(u4, goBtn('→', P(PU), W1, 56), col(7) - 32 - 56, 240 / 2 - 28);

  // SKÓRA
  const s2 = wrapS('Wyróżniona usługa — renowacja skóry'); const fb = bento(s2, 720, 'Skóra — bento');
  const fba = figma.createFrame(); fba.name = 'Przed / po'; fba.resize(col(7), 620); fba.cornerRadius = R.xl; fba.fills = [P('tło/kafel')]; fb.appendChild(fba);
  const ba = figma.createFrame(); ba.name = 'Przed / po (zdjęcie: wypełnienie)'; ba.resize(col(7) - 20, 600); ba.x = 10; ba.y = 10; ba.cornerRadius = 24; ba.fills = imgF(IM.leather); ba.clipsContent = true; fba.appendChild(ba);
  const bw = col(7) - 20; const bf = figma.createRectangle(); bf.resize(bw / 2, 600); bf.fills = [{ type: 'SOLID', color: { r: 0.5, g: 0.5, b: 0.5 } }]; bf.blendMode = 'SATURATION'; bf.name = 'przed — odbarwienie'; ba.appendChild(bf); const bf2 = figma.createRectangle(); bf2.resize(bw / 2, 600); bf2.fills = [{ type: 'SOLID', color: { r: 0, g: 0, b: 0 }, opacity: 0.38 }]; bf2.name = 'przed — ściemnienie'; ba.appendChild(bf2);
  const bl = figma.createRectangle(); bl.resize(3, 600); bl.x = bw / 2 - 1.5; bl.fills = [W1]; bl.name = 'linia suwaka'; ba.appendChild(bl); const bk = goBtn('‹ ›', W1, P(PU), 60); pos(ba, bk, bw / 2 - 30, 270);
  const tp = chip('Przed', { bg: P(INK), stroke: false, dot: WA(0.6), white: true }); pos(ba, tp, 18, 18); const tpo = chip('Po', { bg: P(LIME), stroke: false, dot: P(INK) }); ba.appendChild(tpo); tpo.x = bw - 18 - tpo.width; tpo.y = 18;
  const ftx = tile('Kafel — opis', col(5), 303, P(LIL), { align: 'MIN' }); ftx.itemSpacing = 18; fb.appendChild(ftx); ftx.x = cx(7);
  ftx.appendChild(chip('Nasza specjalność')); fillW(ftx, D('Renowacja tapicerki skórzanej', 42, { lh: 100 })); fillW(ftx, T('Skóra pęka, wyciera się i traci kolor. Przywracamy jej wygląd i miękkość — dobierając metodę do stanu Twojego wnętrza.', { size: 16, lh: 150 }));
  const fct = AL('HORIZONTAL', { itemSpacing: 22, counterAxisAlignItems: 'CENTER' }); fct.appendChild(pillBtn('Opisz nam stan wnętrza')); fct.appendChild(T('Szczegóły →', { fn: B7, size: 16, c: PU })); ftx.appendChild(fct);
  const minis = [['01', 'Czyszczenie', 'Gruntowne czyszczenie i odtłuszczenie skóry'], ['02', 'Naprawa', 'Pęknięcia, przetarcia i uszkodzenia'], ['03', 'Kolor', 'Odświeżenie lub zmiana koloru'], ['04', 'Ochrona', 'Zabezpieczenie przed dalszym zużyciem']];
  const mw = (col(5) - 14) / 2; minis.forEach(([n, t, d], i) => { const m = tile('Mini — ' + t, mw, 146, P('tło/kafel'), { p: 22, align: 'MIN' }); m.itemSpacing = 22; fb.appendChild(m); m.x = cx(7) + (i % 2) * (mw + 14); m.y = 317 + Math.floor(i / 2) * 157; const nn = AL('HORIZONTAL', { primaryAxisAlignItems: 'CENTER', counterAxisAlignItems: 'CENTER', cornerRadius: 999 }); fixedSize(nn, 38, 38); nn.fills = [P(LIL)]; nn.appendChild(MONO(n, { c: PU, ls: 2 })); m.appendChild(nn); const tx = AL('VERTICAL', { itemSpacing: 6 }); m.appendChild(tx); tx.layoutSizingHorizontal = 'FILL'; tx.appendChild(D(t, 20, { ls: -2.5, lh: 110 })); fillW(tx, T(d, { size: 14, lh: 140 })); });
  const fshop = AL('HORIZONTAL', { primaryAxisAlignItems: 'SPACE_BETWEEN', counterAxisAlignItems: 'CENTER', paddingLeft: 34, paddingRight: 20, paddingTop: 20, paddingBottom: 20, cornerRadius: 999, name: 'Pasek — Po renowacji (sklep)' }); fshop.fills = [P(LIME)]; fshop.resize(1384, 10); fshop.primaryAxisSizingMode = 'FIXED'; fshop.counterAxisSizingMode = 'AUTO'; fb.appendChild(fshop); fshop.y = 634;
  const fst = AL('HORIZONTAL', { itemSpacing: 14, counterAxisAlignItems: 'CENTER' }); fst.appendChild(MONO('Po renowacji', { c: INK, opacity: 0.7 })); fst.appendChild(T('Skórę warto pielęgnować. Odpowiednie środki znajdziesz w sklepie', { size: 16.5, c: 'tekst/drugi' })); const sl = AL('HORIZONTAL', { paddingLeft: 10, paddingRight: 10, paddingTop: 3, paddingBottom: 3, cornerRadius: 999 }); sl.fills = [P(INK)]; sl.appendChild(T('Mylna25.pl ↗', { fn: B7, size: 16, paint: P(LIME) })); fst.appendChild(sl); fshop.appendChild(fst);
  fshop.appendChild(pillBtn('Przejdź do sklepu ↗', { bg: P(INK), phone: false }));
  fb.resize(1384, 634 + fshop.height);

  // USŁUGI — karuzela
  const s3 = wrapS('Usługi (karuzela)'); s3.clipsContent = true;
  headC(s3, 'Usługi', 'Poznaj nasze usługi.', null, 'Lorem ipsum dolor sit amet, consectetur adipisicing elit. Nulla repudiandae cupiditate nemo reprehenderit non, quae, dolorem quia impedit alias quasi enim quaerat mollitia aspernatur.', arrowsC());
  const hrow = s3.children.find(c => c.name === 'nagłówek sekcji'); if (hrow) { const para = hrow.children.find(c => c.type === 'TEXT'); if (para) { para.remove(); const l = hrow.children[0]; const p2 = T('Lorem ipsum dolor sit amet, consectetur adipisicing elit. Nulla repudiandae cupiditate nemo reprehenderit non, quae, dolorem quia impedit alias quasi enim quaerat mollitia aspernatur.', { size: 18, lh: 155 }); l.appendChild(p2); p2.resize(640, p2.height); p2.textAutoResize = 'HEIGHT'; } }
  const sg = seg(s3); gap(s3, 20);
  const track = AL('HORIZONTAL', { itemSpacing: 14, name: 'Karuzela usług (przewijana w bok)' }); track.clipsContent = false; s3.appendChild(track);
  for (const d of svcData.slice(0, 5)) track.appendChild(svcCard(d, 352));
  gap(s3, 22); progress(s3, 1100, 0.22);

  // REALIZACJE — mozaika
  const s4 = wrapS('Realizacje (mozaika bento)');
  headC(s4, 'Realizacje', 'Zobacz efekty Naszej pracy.', 'Naszej pracy.', 'Lorem ipsum dolor sit amet, consectetur adipisicing elit. Amet, eveniet. Nisi vitae sequi perspiciatis voluptates totam. Nobis praesentium voluptatum alias, sequi architect.');
  const mz = bento(s4, 4 * 214 + 3 * 14, 'Mozaika 4×4'); const cw = (1384 - 42) / 4, rh = 214;
  const cells = [['polish', 0, 0, 2, 2, 'Polerowanie lakieru'], ['stitch', 2, 0, 1, 1, 'Renowacja skóry'], ['wrap', 3, 0, 1, 2, 'Zmiana koloru folią'], ['drops', 2, 1, 1, 1, 'Powłoka ochronna'], ['garage', 0, 2, 2, 1, 'Zabezpieczenie lakieru'], ['door2', 2, 2, 1, 2, 'Wygłuszanie pojazdu'], ['head', 3, 2, 1, 1, 'Korekta reflektorów'], ['red', 0, 3, 2, 1, 'Polerowanie lakieru'], ['dash', 3, 3, 1, 1, 'Pielęgnacja wnętrza']];
  for (const [k, x, y, w, h, t] of cells) { const f = figma.createFrame(); f.name = t + ' (zdjęcie: wypełnienie)'; f.resize(w * cw + (w - 1) * 14, h * rh + (h - 1) * 14); f.cornerRadius = R.l; f.fills = imgF(IM[k]); mz.appendChild(f); f.x = x * (cw + 14); f.y = y * (rh + 14); }
  gap(s4, 14);
  const more = AL('HORIZONTAL', { primaryAxisAlignItems: 'SPACE_BETWEEN', counterAxisAlignItems: 'CENTER', paddingLeft: 30, paddingRight: 18, paddingTop: 18, paddingBottom: 18, cornerRadius: 999, name: 'więcej' }); more.fills = [P('tło/kafel')]; s4.appendChild(more); more.layoutSizingHorizontal = 'FILL'; more.appendChild(T('Chcesz zobaczyć więcej?', { size: 17 })); more.appendChild(pillBtn('Pełna galeria →', { bg: P(INK), phone: false }));

  // POLECENIA
  const s5 = wrapS('Polecenia (bento)'); const rb = bento(s5, 494, 'Polecenia — bento');
  const r1 = tile('Kafel — Godni polecenia.', col(8), 494, grad([[0, '2C1443', 1], [0.7, '1C0D2B', 1]], [[0.6, 0.8, 0], [-0.8, 0.6, 0.5]]), { p: 52 }); rb.appendChild(r1);
  const orb1 = figma.createEllipse(); orb1.resize(420, 420); orb1.fills = [{ type: 'SOLID', color: hex('9650D2'), opacity: 0.55 }]; orb1.effects = [{ type: 'LAYER_BLUR', radius: 60, visible: true }]; pos(r1, orb1, col(8) - 300, -120); const orb2 = figma.createEllipse(); orb2.resize(300, 300); orb2.fills = [{ type: 'SOLID', color: hex('CEDC00'), opacity: 0.18 }]; orb2.effects = [{ type: 'LAYER_BLUR', radius: 60, visible: true }]; pos(r1, orb2, col(8) * 0.3, 494 - 140);
  r1.appendChild(glassChip('Polecenia')); const gp = D('Godni polecenia.', 150, { bold: true, white: true, ls: -7, lh: 85 }); emph(gp, 'polecenia.', P(LIME)); fillW(r1, gp);
  const r1p = T('Od 2014 roku nowi klienci trafiają do nas od dotychczasowych — od znajomych, rodziny i współpracowników. Przez lata nie potrzebowaliśmy reklamy ani strony. Ta strona jest po to, żebyś mógł zobaczyć naszą pracę, zanim zadzwonisz.', { size: 18, white: true, opacity: 0.78, lh: 155 }); r1.appendChild(r1p); r1p.resize(560, r1p.height); r1p.textAutoResize = 'HEIGHT';
  const r2 = tile('Kafel — 12 lat', col(4), 240, P(PU)); rb.appendChild(r2); r2.x = cx(8); r2.appendChild(MONO('Doświadczenie', { white: true, opacity: 0.75 })); const r2b = AL('VERTICAL', { itemSpacing: 6 }); r2b.appendChild(D('12', 120, { bold: true, white: true, ls: -7, lh: 80 })); r2b.appendChild(T('lat pracy dzięki poleceniom klientów', { size: 15.5, white: true, opacity: 0.85 })); r2.appendChild(r2b);
  const r3 = tile('Kafel — Zadzwoń do nas', col(4), 240, P('tło/kafel')); rb.appendChild(r3); r3.x = cx(8); r3.y = 254; r3.appendChild(MONO('Porozmawiajmy', { c: 'tekst/trzeci' })); const r3r = AL('HORIZONTAL', { primaryAxisAlignItems: 'SPACE_BETWEEN', counterAxisAlignItems: 'MAX' }); r3.appendChild(r3r); r3r.layoutSizingHorizontal = 'FILL'; r3r.appendChild(D('Zadzwoń\ndo nas', 38, { ls: -4, lh: 100 })); r3r.appendChild(goBtn('☎', P(LIME), P(INK), 60));

  // O NAS + PROCES
  const s6 = wrapS('O nas + Jak pracujemy'); const ab = bento(s6, 560, 'O nas — bento');
  const a1 = AL('VERTICAL', { name: 'Zdjęcie (wypełnienie)', primaryAxisAlignItems: 'MAX', paddingLeft: 20, paddingBottom: 20, cornerRadius: R.xl, clipsContent: true }); fixedSize(a1, col(5), 560); a1.fills = imgF(IM.team); ab.appendChild(a1); a1.appendChild(glassChip('Pracownia · Komorniki'));
  const a2 = tile('Kafel — Historia', col(7), 360, P('tło/kafel'), { align: 'MIN' }); a2.itemSpacing = 18; ab.appendChild(a2); a2.x = cx(5); a2.appendChild(chip('O nas')); const ah = D('Historia nszej firmy', 59); emph(ah, 'firmy'); fillW(a2, ah);
  fillW(a2, T('Od 2014 roku zajmujemy się detailingiem w Komornikach. Każdemu autu poświęcamy tyle uwagi, ile potrzebuje — bez pośpiechu i bez gotowych szablonów.', { size: 18, lh: 155 })); fillW(a2, T('Nie sprzedajemy pakietów. Dopytujemy, słuchamy i razem z Tobą szukamy złotego środka — żebyś wiedział, za co płacisz i czego się spodziewać.', { size: 16, lh: 155 }));
  const a3 = tile('Kafel — Mylna25.pl (podświetlony link)', col(7), 186, P(LIL), { align: 'CENTER' }); a3.itemSpacing = 16; ab.appendChild(a3); a3.x = cx(5); a3.y = 374;
  const a3t = T('Pracujemy wyłącznie na renomowanych produktach. Zaopatrujemy się w nie w sklepie Mylna25.pl ↗ — naszej drugiej firmie.', { size: 20, lh: 140, c: INK }); fillW(a3, a3t); a3t.setRangeFontName(0, 48, DISP); const am = a3t.characters.indexOf('Mylna25.pl ↗'); a3t.setRangeFontName(am, am + 12, B7); a3t.setRangeFills(am, am + 12, [P(PU)]);
  a3.appendChild(T('Poznaj naszą historię →', { fn: B7, size: 16, c: PU }));
  gap(s6, 90);
  headC(s6, 'Jak pracujemy', 'Od telefonu do odbioru.', 'do odbioru.', null, arrowsC());
  const pt = AL('HORIZONTAL', { itemSpacing: 14, name: 'Karuzela procesu' }); s6.appendChild(pt);
  stepsC.forEach(([n, h, p], i) => { const c = tile('Krok ' + n, 380, 290, i === 0 ? P(PU) : P('tło/kafel'), { r: R.l, p: 28 }); const nn = AL('HORIZONTAL', { primaryAxisAlignItems: 'CENTER', counterAxisAlignItems: 'CENTER', cornerRadius: 999 }); fixedSize(nn, 56, 56); nn.fills = [i === 0 ? P(LIME) : P(LIL)]; nn.appendChild(D(n, 24, { bold: true, c: i === 0 ? INK : PU, ls: -4 })); c.appendChild(nn); const tx = AL('VERTICAL', { itemSpacing: 10 }); c.appendChild(tx); tx.layoutSizingHorizontal = 'FILL'; fillW(tx, D(h, 24, { white: i === 0, ls: -3, lh: 108 })); fillW(tx, T(p, { size: 15.5, white: i === 0, opacity: i === 0 ? 0.82 : undefined })); pt.appendChild(c); });

  // KONTAKT
  const s7 = wrapS('Kontakt');
  headC(s7, 'Kontakt', 'Zadzwoń. Resztą zajmiemy się razem.', 'Resztą zajmiemy się razem.', null);
  const kb = bento(s7, 540, 'Kontakt — bento');
  const km = AL('VERTICAL', { name: 'Mapa Google (osadzona na stronie)', primaryAxisAlignItems: 'MAX', paddingLeft: 20, paddingBottom: 20, cornerRadius: R.xl, clipsContent: true }); fixedSize(km, col(7), 540); km.fills = [P(LIL)]; kb.appendChild(km); km.appendChild(chip('Poznańska 107', { bg: P(INK), stroke: false, dot: P(LIME), white: true }));
  const kmt = T('Tu jest interaktywna mapa Google', { fn: { family: 'Geist Mono', style: 'Regular' }, size: 12, c: 'tekst/trzeci' }); pos(km, kmt, col(7) / 2 - 110, 260);
  const kt = tile('Kafel — Telefon', col(5), 263, P(PU)); kb.appendChild(kt); kt.x = cx(7); roadBg(kt, 260, col(5) - 210, -40, 0.08); kt.appendChild(MONO('Zadzwoń — główny kontakt', { white: true, opacity: 0.75 })); const ktr = AL('HORIZONTAL', { primaryAxisAlignItems: 'SPACE_BETWEEN', counterAxisAlignItems: 'MAX' }); kt.appendChild(ktr); ktr.layoutSizingHorizontal = 'FILL'; ktr.appendChild(D('+48 733 222 954', 50, { white: true, ls: -5 })); ktr.appendChild(goBtn('☎', P(LIME), P(INK), 60));
  const ka = tile('Kafel — Adres', col(3), 263, P('tło/kafel')); kb.appendChild(ka); ka.x = cx(7); ka.y = 277; const kat = AL('VERTICAL', { itemSpacing: 12 }); kat.appendChild(MONO('Adres', { c: 'tekst/trzeci' })); kat.appendChild(D('ul. Poznańska 107\nKomorniki', 23, { ls: -3, lh: 110 })); ka.appendChild(kat); ka.appendChild(pillBtn('⌖  Wyznacz trasę', { bg: P('tło/kafel'), fg: P(INK), stroke: P(INK), phone: false }));
  const kh = tile('Kafel — Godziny', col(2), 263, P(INK)); kb.appendChild(kh); kh.x = cx(10); kh.y = 277; const kht = AL('VERTICAL', { itemSpacing: 12 }); kht.appendChild(MONO('Godziny', { white: true, opacity: 0.6 })); kht.appendChild(D('8:00–\n16:00', 29, { white: true, ls: -4, lh: 105 })); kh.appendChild(kht); kh.appendChild(T('telefonicznie i na miejscu', { size: 13.5, white: true, opacity: 0.65 }));

  // STOPKA
  const s8 = AL('VERTICAL', { name: 'Stopka (zaokrąglony blok)', paddingLeft: 14, paddingRight: 14, paddingTop: 96, paddingBottom: 14 }); DC.appendChild(s8); s8.layoutSizingHorizontal = 'FILL';
  const ft = AL('VERTICAL', { name: 'Stopka — Dwie firmy. Jeden cel.', cornerRadius: 40, paddingLeft: 48, paddingRight: 48, paddingTop: 48, paddingBottom: 40 }); ft.fills = [P(INK)]; s8.appendChild(ft); ft.layoutSizingHorizontal = 'FILL';
  const fh = AL('HORIZONTAL', { primaryAxisAlignItems: 'SPACE_BETWEEN', counterAxisAlignItems: 'MAX' }); ft.appendChild(fh); fh.layoutSizingHorizontal = 'FILL'; const fht = D('Dwie firmy. Jeden cel.', 61, { white: true }); emph(fht, 'Jeden cel.', P(LIME)); fh.appendChild(fht); const fhp = T('Usługi detailingowe i sklep z artykułami detailingowymi — prowadzimy oba. Przechodź między nimi jednym kliknięciem.', { size: 16, white: true, opacity: 0.65, lh: 155 }); fh.appendChild(fhp); fhp.resize(440, fhp.height); fhp.textAutoResize = 'HEIGHT';
  gap(ft, 28);
  const pan = AL('HORIZONTAL', { itemSpacing: 14, name: 'Kafle firm' }); ft.appendChild(pan); pan.layoutSizingHorizontal = 'FILL';
  for (const shop of [false, true]) { const p = tile(shop ? 'Kafel — Sklep Mylna25' : 'Kafel — Usługi (jesteś tutaj)', 600, 340, shop ? P(LIME) : P(PU)); pan.appendChild(p); p.layoutSizingHorizontal = 'FILL'; roadBg(p, 340, 600 - 300, 340 - 230, 0.1, shop ? '#14101B' : '#FFFFFF');
    const top = AL('HORIZONTAL', { primaryAxisAlignItems: 'SPACE_BETWEEN' }); p.appendChild(top); top.layoutSizingHorizontal = 'FILL'; top.appendChild(logoC(shop ? 'MYLNA' : 'POZNAŃSKA', shop ? '25' : '107', shop ? '#14101B' : '#FFFFFF', 1.5)); top.appendChild(shop ? chip('Sklep', { bg: P(INK), stroke: false, dot: P(LIME), white: true }) : glassChip('Jesteś tutaj'));
    const b = AL('VERTICAL', { itemSpacing: 10 }); p.appendChild(b); b.layoutSizingHorizontal = 'FILL'; fillW(b, D(shop ? 'Sklep z artykułami detailingowymi' : 'Usługi detailingowe', 36, { white: !shop, ls: -4, lh: 102 })); fillW(b, T(shop ? 'Renomowana chemia i akcesoria — te same, na których pracujemy w pracowni.' : 'Polerowanie, folie, renowacja skóry, wygłuszanie. Od 2014 roku w Komornikach.', { size: 16, white: !shop, c: INK, opacity: shop ? 0.75 : 0.78 }));
    const go = AL('HORIZONTAL', { itemSpacing: 12, counterAxisAlignItems: 'CENTER' }); go.appendChild(T(shop ? 'Przejdź do Mylna25.pl' : 'Wróć na górę', { fn: B7, size: 16, white: !shop, c: INK })); go.appendChild(goBtn(shop ? '↗' : '→', shop ? P(INK) : W1, shop ? P(LIME) : P(PU), 44)); b.appendChild(go); }
  const fl = AL('HORIZONTAL', { itemSpacing: 40, paddingTop: 52, paddingBottom: 40, name: 'Linki' }); ft.appendChild(fl); fl.layoutSizingHorizontal = 'FILL';
  const fl0 = AL('VERTICAL', { itemSpacing: 20 }); fl0.appendChild(logoC('POZNAŃSKA', '107', '#FFFFFF', 1)); fl0.appendChild(T('Pracownia detailingu w Komornikach.\nOd 2014 roku.', { size: 15, paint: { type: 'SOLID', color: hex('A199AE') }, lh: 150 })); fl.appendChild(fl0); fl0.layoutSizingHorizontal = 'FILL';
  for (const [h, items] of [['Nawigacja', ['Usługi', 'Realizacje', 'O nas', 'Kontakt']], ['Usługi', ['Wnętrze', 'Zewnątrz', 'Wygłuszanie', 'Sklep Mylna25.pl ↗']], ['Kontakt', ['+48 733 222 954', 'ul. Poznańska 107, Komorniki', '8:00–16:00']]]) { const c = AL('VERTICAL', { itemSpacing: 10 }); c.appendChild(MONO(h, { paint: { type: 'SOLID', color: hex('8F879C') }, size: 11 })); for (const it of items) c.appendChild(T(it, { size: 15.5, paint: { type: 'SOLID', color: hex('E4DEEC') } })); fl.appendChild(c); c.layoutSizingHorizontal = 'FILL'; }
  const lg = AL('HORIZONTAL', { primaryAxisAlignItems: 'SPACE_BETWEEN', paddingTop: 22, name: 'Prawa' }); border(lg, WA(0.12), { t: 1 }); ft.appendChild(lg); lg.layoutSizingHorizontal = 'FILL'; lg.appendChild(T('© 2026 Poznańska 107. Wszelkie prawa zastrzeżone.', { size: 13, paint: { type: 'SOLID', color: hex('8F879C') } })); lg.appendChild(T('Krzysztof Zalewski · Koncept C', { size: 13, paint: { type: 'SOLID', color: hex('8F879C') } }));

  // zakładka sklepu (fixed)
  const fab = AL('VERTICAL', { itemSpacing: 16, counterAxisAlignItems: 'CENTER', paddingTop: 14, paddingBottom: 18, topLeftRadius: 28, bottomLeftRadius: 28, name: 'Zakładka sklepu (fixed, prawa krawędź)' }); fab.fills = [P(INK)]; fab.resize(52, 10); fab.counterAxisSizingMode = 'FIXED'; fab.primaryAxisSizingMode = 'AUTO'; fab.effects = [{ type: 'DROP_SHADOW', color: { r: 0.08, g: 0.06, b: 0.1, a: 0.6 }, offset: { x: -12, y: 16 }, radius: 36, spread: -14, visible: true, blendMode: 'NORMAL' }];
  fab.appendChild(goBtn('↗', P(LIME), P(INK), 34)); const ftt = T('Sklep Mylna25.pl', { fn: DISP, size: 15, white: true, ls: 2 }); ftt.setRangeFills(6, 16, [P(LIME)]); ftt.rotation = 90; fab.appendChild(ftt);
  DC.appendChild(fab); fab.layoutPositioning = 'ABSOLUTE'; fab.x = 1440 - 52; fab.y = 440;
  say('Wersja C: desktop gotowy.');

  // ---------------- MOBILE C ----------------
  const MC = AL('VERTICAL', { name: 'Strona główna — wersja C (mobile 390)', clipsContent: true }); MC.resize(390, 100); MC.counterAxisSizingMode = 'FIXED'; MC.primaryAxisSizingMode = 'AUTO'; MC.fills = [P('tło/strona')]; page.appendChild(MC); MC.x = 1600; MC.y = 0;
  topbarC(MC, true); headerC(MC, true, false);
  const mS = (name, pt) => { const s = AL('VERTICAL', { name, itemSpacing: 14, paddingLeft: 12, paddingRight: 12, paddingTop: pt !== undefined ? pt : 64 }); MC.appendChild(s); s.layoutSizingHorizontal = 'FILL'; return s; };
  const mHead = (s, ch, title, em, para) => { const h = AL('VERTICAL', { itemSpacing: 16, paddingBottom: 10, name: 'nagłówek' }); s.appendChild(h); h.layoutSizingHorizontal = 'FILL'; h.appendChild(chip(ch)); const t = D(title, 34, { lh: 100 }); if (em) emph(t, em); fillW(h, t); if (para) fillW(h, T(para, { size: 16, lh: 155 })); };
  const mTile = (s, name, h, bg, o = {}) => { const t = tile(name, 366, h, bg, o); s.appendChild(t); t.layoutSizingHorizontal = 'FILL'; return t; };
  const mh = mS('Hero (bento)', 12);
  const mhm = AL('VERTICAL', { name: 'Slider (zdjęcie: wypełnienie)', primaryAxisAlignItems: 'MAX', itemSpacing: 20, paddingLeft: 24, paddingRight: 24, paddingBottom: 26, cornerRadius: 28, clipsContent: true }); fixedSize(mhm, 366, 600); mhm.fills = imgF(IM.bmw); mh.appendChild(mhm); mhm.layoutSizingHorizontal = 'FILL';
  overlay(mhm, 366, 600, [[0, '140823', 0.35], [0.28, '140823', 0], [0.45, '140823', 0.2], [1, '140823', 0.92]]);
  pos(mhm, glassChip('Studio detailingu · Komorniki · od 2014'), 18, 18);
  const mdots = dots.clone(); pos(mhm, mdots, 18, 70);
  const mh1 = fillW(mhm, D('Detailing szyty\nna miarę.', 40, { white: true, lh: 98 })); emph(mh1, 'szyty', P(LIME));
  fillW(mhm, T('Od 2014 roku dopasowujemy usługę do auta i do Ciebie — bez gotowych pakietów.', { size: 16.5, white: true, opacity: 0.84, lh: 150 }));
  for (const [l, o] of [['Zadzwoń', { small: '+48 733 222 954' }], ['Zobacz realizacje ↓', { bg: WA(0.14), stroke: WA(0.35), phone: false }]]) { const b = pillBtn(l, o); mhm.appendChild(b); b.layoutSizingHorizontal = 'FILL'; }
  const mhp = hp.clone(); mh.appendChild(mhp); mhp.layoutSizingHorizontal = 'FILL'; mhp.resize(366, 190);
  const mhs = hs.clone(); mh.appendChild(mhs); mhs.layoutSizingHorizontal = 'FILL'; mhs.resize(366, 200);
  const mrow = AL('HORIZONTAL', { itemSpacing: 14, name: 'sklep i lokalizacja' }); mh.appendChild(mrow); mrow.layoutSizingHorizontal = 'FILL'; const ms1 = hshop.clone(); const ms2 = hadr.clone(); mrow.appendChild(ms1); mrow.appendChild(ms2); ms1.layoutSizingHorizontal = 'FILL'; ms2.layoutSizingHorizontal = 'FILL'; ms1.resize(ms1.width, 160); ms2.resize(ms2.width, 160);
  const mgo = ms1.findOne(n => n.name === 'strzałka'); if (mgo) mgo.x = ms1.width - 16 - 42;
  const m1 = mS('Dlaczego Poznańska 107'); mHead(m1, 'Dlaczego Poznańska 107', 'Małe studio detialingowe. Wielkie efekty.', 'Wielkie efekty.', 'Nie jesteśmy dużą siecią i nie chcemy nią być. Dzięki temu każdy klient i każde auto dostają tyle czasu, ile potrzebują.');
  const mu1 = u1.clone(); m1.appendChild(mu1); mu1.layoutSizingHorizontal = 'FILL'; mu1.resize(366, 360); const mbig = mu1.findOne(n => n.type === 'TEXT' && n.characters === '2014'); if (mbig) mbig.fontSize = 120;
  for (const nm of ['USP 02', 'USP 03', 'USP 04']) { const src = ub.findOne(n => n.name === nm); if (!src) continue; const c = src.clone(); m1.appendChild(c); c.layoutSizingHorizontal = 'FILL'; c.primaryAxisSizingMode = 'AUTO'; for (const ch of c.children) if (ch.type === 'TEXT') { ch.layoutSizingHorizontal = 'FILL'; ch.textAutoResize = 'HEIGHT'; } const g = c.findOne(n => n.name === 'strzałka' && n.layoutPositioning === 'ABSOLUTE'); if (g) { g.layoutPositioning = 'AUTO'; } }
  const m2 = mS('Wyróżniona usługa — renowacja skóry');
  const mba = figma.createFrame(); mba.name = 'Przed / po (zdjęcie: wypełnienie)'; mba.resize(366, 320); mba.cornerRadius = 28; mba.fills = imgF(IM.leather); mba.clipsContent = true; m2.appendChild(mba); mba.layoutSizingHorizontal = 'FILL';
  const mbf = figma.createRectangle(); mbf.resize(183, 320); mbf.fills = [{ type: 'SOLID', color: { r: 0.5, g: 0.5, b: 0.5 } }]; mbf.blendMode = 'SATURATION'; mba.appendChild(mbf); const mbf2 = figma.createRectangle(); mbf2.resize(183, 320); mbf2.fills = [{ type: 'SOLID', color: { r: 0, g: 0, b: 0 }, opacity: 0.38 }]; mba.appendChild(mbf2); const mbl = figma.createRectangle(); mbl.resize(3, 320); mbl.x = 181.5; mbl.fills = [W1]; mba.appendChild(mbl); pos(mba, goBtn('‹ ›', W1, P(PU), 52), 157, 134);
  const mft = ftx.clone(); m2.appendChild(mft); mft.layoutSizingHorizontal = 'FILL'; mft.primaryAxisSizingMode = 'AUTO'; const mfh = mft.findOne(n => n.type === 'TEXT' && n.characters.startsWith('Renowacja')); if (mfh) mfh.fontSize = 32; const mfc = mft.findOne(n => n.type === 'FRAME' && n.children.some(c => c.name && c.name.startsWith('Przycisk'))); if (mfc) { mfc.layoutMode = 'VERTICAL'; mfc.counterAxisAlignItems = 'MIN'; }
  const mmg = AL('HORIZONTAL', { itemSpacing: 14, name: 'mini' }); mmg.layoutWrap = 'WRAP'; mmg.counterAxisSpacing = 14; m2.appendChild(mmg); mmg.layoutSizingHorizontal = 'FILL'; for (const t of ['Czyszczenie', 'Naprawa', 'Kolor', 'Ochrona']) { const src = fb.findOne(n => n.name === 'Mini — ' + t); if (src) { const c = src.clone(); mmg.appendChild(c); c.resize(176, 150); } }
  const mfs = AL('VERTICAL', { itemSpacing: 16, paddingLeft: 22, paddingRight: 22, paddingTop: 22, paddingBottom: 22, cornerRadius: 28, name: 'Pasek — Po renowacji (sklep)' }); mfs.fills = [P(LIME)]; m2.appendChild(mfs); mfs.layoutSizingHorizontal = 'FILL'; mfs.appendChild(MONO('Po renowacji', { c: INK, opacity: 0.7 })); fillW(mfs, T('Skórę warto pielęgnować. Odpowiednie środki znajdziesz w sklepie Mylna25.pl ↗', { size: 16.5 })); mfs.appendChild(pillBtn('Przejdź do sklepu ↗', { bg: P(INK), phone: false }));
  const m3 = mS('Usługi (karuzela)'); m3.clipsContent = true; mHead(m3, 'Usługi', 'Poznaj nasze usługi.', null, 'Lorem ipsum dolor sit amet, consectetur adipisicing elit. Nulla repudiandae cupiditate nemo reprehenderit non, quae, dolorem quia impedit alias quasi enim quaerat mollitia aspernatur.');
  m3.appendChild(arrowsC()); const msg = seg(m3); for (const b of msg.children) { b.paddingLeft = 13; b.paddingRight = 13; }
  const mtr = AL('HORIZONTAL', { itemSpacing: 14, name: 'Karuzela usług (przewijana w bok)' }); mtr.clipsContent = false; m3.appendChild(mtr); for (const d of svcData.slice(0, 2)) mtr.appendChild(svcCard(d, 290));
  progress(m3, 300, 0.2);
  const m4 = mS('Realizacje (mozaika)'); mHead(m4, 'Realizacje', 'Zobacz efekty Naszej pracy.', 'Naszej pracy.', 'Lorem ipsum dolor sit amet, consectetur adipisicing elit. Amet, eveniet. Nisi vitae sequi perspiciatis voluptates totam. Nobis praesentium voluptatum alias, sequi architect.');
  const mmz = figma.createFrame(); mmz.name = 'Mozaika 2 kolumny'; mmz.fills = []; const mc = 176, mr = 150; const mcells = [['polish', 0, 0, 2, 2], ['stitch', 0, 2, 1, 1], ['wrap', 1, 2, 1, 1], ['drops', 0, 3, 1, 1], ['garage', 0, 4, 2, 1], ['door2', 1, 3, 1, 1], ['head', 0, 5, 1, 1], ['red', 0, 6, 2, 1], ['dash', 1, 5, 1, 1]];
  mmz.resize(366, 7 * mr + 6 * 14); m4.appendChild(mmz); mmz.layoutSizingHorizontal = 'FILL';
  for (const [k, x, y, w, h] of mcells) { const f = figma.createFrame(); f.name = k + ' (zdjęcie)'; f.resize(w * mc + (w - 1) * 14, h * mr + (h - 1) * 14); f.cornerRadius = 22; f.fills = imgF(IM[k]); mmz.appendChild(f); f.x = x * (mc + 14); f.y = y * (mr + 14); }
  const mmore = AL('VERTICAL', { itemSpacing: 14, paddingLeft: 22, paddingRight: 22, paddingTop: 22, paddingBottom: 22, cornerRadius: 28, name: 'więcej' }); mmore.fills = [P('tło/kafel')]; m4.appendChild(mmore); mmore.layoutSizingHorizontal = 'FILL'; mmore.appendChild(T('Chcesz zobaczyć więcej?', { size: 16.5 })); mmore.appendChild(pillBtn('Pełna galeria →', { bg: P(INK), phone: false }));
  const m5 = mS('Polecenia (bento)');
  const mr1 = AL('VERTICAL', { name: 'Kafel — Godni polecenia.', itemSpacing: 26, paddingLeft: 26, paddingRight: 26, paddingTop: 26, paddingBottom: 30, cornerRadius: 28, clipsContent: true }); mr1.fills = [grad([[0, '2C1443', 1], [0.7, '1C0D2B', 1]], [[0.6, 0.8, 0], [-0.8, 0.6, 0.5]])]; m5.appendChild(mr1); mr1.layoutSizingHorizontal = 'FILL';
  const mo = orb1.clone(); pos(mr1, mo, 120, -160); mr1.appendChild(glassChip('Polecenia')); const mgp = D('Godni polecenia.', 74, { bold: true, white: true, ls: -7, lh: 88 }); emph(mgp, 'polecenia.', P(LIME)); fillW(mr1, mgp); fillW(mr1, T('Od 2014 roku nowi klienci trafiają do nas od dotychczasowych — od znajomych, rodziny i współpracowników. Przez lata nie potrzebowaliśmy reklamy ani strony. Ta strona jest po to, żebyś mógł zobaczyć naszą pracę, zanim zadzwonisz.', { size: 16, white: true, opacity: 0.78, lh: 155 }));
  const mr23 = AL('HORIZONTAL', { itemSpacing: 14 }); m5.appendChild(mr23); mr23.layoutSizingHorizontal = 'FILL'; const mr2 = r2.clone(); const mr3 = r3.clone(); mr23.appendChild(mr2); mr23.appendChild(mr3); for (const x of [mr2, mr3]) { x.layoutSizingHorizontal = 'FILL'; x.resize(x.width, 210); x.paddingLeft = x.paddingRight = x.paddingTop = x.paddingBottom = 20; } const n12 = mr2.findOne(n => n.type === 'TEXT' && n.characters === '12'); if (n12) n12.fontSize = 80; const zt = mr3.findOne(n => n.type === 'TEXT' && n.characters.startsWith('Zadzwoń')); if (zt) zt.fontSize = 26; const zg = mr3.findOne(n => n.name === 'strzałka'); if (zg) zg.resize(44, 44); for (const t of mr2.findAll(n => n.type === 'TEXT' && n.characters.startsWith('lat'))) { t.layoutSizingHorizontal = 'FIXED'; t.resize(130, t.height); t.textAutoResize = 'HEIGHT'; }
  const m6 = mS('O nas + Jak pracujemy');
  const ma1 = a1.clone(); m6.appendChild(ma1); ma1.layoutSizingHorizontal = 'FILL'; ma1.resize(366, 330);
  const ma2 = a2.clone(); m6.appendChild(ma2); ma2.layoutSizingHorizontal = 'FILL'; ma2.primaryAxisSizingMode = 'AUTO'; const mah = ma2.findOne(n => n.type === 'TEXT' && n.characters.startsWith('Historia')); if (mah) mah.fontSize = 34;
  const ma3 = a3.clone(); m6.appendChild(ma3); ma3.layoutSizingHorizontal = 'FILL'; ma3.primaryAxisSizingMode = 'AUTO'; const ma3t = ma3.findOne(n => n.type === 'TEXT' && n.characters.startsWith('Pracujemy')); if (ma3t) ma3t.fontSize = 17;
  gap(m6, 40); mHead(m6, 'Jak pracujemy', 'Od telefonu do odbioru.', 'do odbioru.', null); m6.appendChild(arrowsC());
  const mpt = AL('HORIZONTAL', { itemSpacing: 14, name: 'Karuzela procesu' }); mpt.clipsContent = false; m6.appendChild(mpt); for (const src of pt.children.slice(0, 2)) { const c = src.clone(); mpt.appendChild(c); c.resize(290, 290); }
  const m7 = mS('Kontakt'); mHead(m7, 'Kontakt', 'Zadzwoń. Resztą zajmiemy się razem.', 'Resztą zajmiemy się razem.', null);
  const mkm = km.clone(); m7.appendChild(mkm); mkm.layoutSizingHorizontal = 'FILL'; mkm.resize(366, 340); const mkmt = mkm.findOne(n => n.type === 'TEXT' && n.characters.startsWith('Tu jest')); if (mkmt) { mkmt.x = 183 - mkmt.width / 2; mkmt.y = 160; }
  const mkt = kt.clone(); m7.appendChild(mkt); mkt.layoutSizingHorizontal = 'FILL'; mkt.resize(366, 190); const mnum = mkt.findOne(n => n.type === 'TEXT' && n.characters.startsWith('+48')); if (mnum) mnum.fontSize = 30;
  const mka = ka.clone(); m7.appendChild(mka); mka.layoutSizingHorizontal = 'FILL'; mka.resize(366, 220);
  const mkh = kh.clone(); m7.appendChild(mkh); mkh.layoutSizingHorizontal = 'FILL'; mkh.resize(366, 170);
  const m8 = AL('VERTICAL', { name: 'Stopka (zaokrąglony blok)', paddingLeft: 12, paddingRight: 12, paddingTop: 64, paddingBottom: 110 }); MC.appendChild(m8); m8.layoutSizingHorizontal = 'FILL';
  const mft2 = AL('VERTICAL', { itemSpacing: 20, cornerRadius: 32, paddingLeft: 22, paddingRight: 22, paddingTop: 30, paddingBottom: 26, name: 'Stopka — Dwie firmy. Jeden cel.' }); mft2.fills = [P(INK)]; m8.appendChild(mft2); mft2.layoutSizingHorizontal = 'FILL';
  const mfh2 = D('Dwie firmy. Jeden cel.', 34, { white: true }); emph(mfh2, 'Jeden cel.', P(LIME)); fillW(mft2, mfh2); fillW(mft2, T('Usługi detailingowe i sklep z artykułami detailingowymi — prowadzimy oba. Przechodź między nimi jednym kliknięciem.', { size: 15.5, white: true, opacity: 0.65 }));
  for (const p of pan.children) { const c = p.clone(); mft2.appendChild(c); c.layoutSizingHorizontal = 'FILL'; c.resize(c.width, 300); c.paddingLeft = c.paddingRight = c.paddingTop = c.paddingBottom = 24; const lgo = c.findOne(n => n.name && n.name.startsWith('Logo')); if (lgo) lgo.rescale(0.75); const hh = c.findOne(n => n.type === 'TEXT' && n.fontSize === 36); if (hh) hh.fontSize = 28; }
  const mfl = AL('VERTICAL', { itemSpacing: 22, paddingTop: 20 }); mft2.appendChild(mfl); mfl.layoutSizingHorizontal = 'FILL'; mfl.appendChild(logoC('POZNAŃSKA', '107', '#FFFFFF', 1)); mfl.appendChild(T('Pracownia detailingu w Komornikach.\nOd 2014 roku.', { size: 15, paint: { type: 'SOLID', color: hex('A199AE') }, lh: 150 }));
  for (const [h, items] of [['Nawigacja', ['Usługi', 'Realizacje', 'O nas', 'Kontakt']], ['Kontakt', ['+48 733 222 954', 'ul. Poznańska 107, Komorniki', '8:00–16:00']]]) { const c = AL('VERTICAL', { itemSpacing: 9 }); c.appendChild(MONO(h, { paint: { type: 'SOLID', color: hex('8F879C') }, size: 11 })); for (const it of items) c.appendChild(T(it, { size: 15.5, paint: { type: 'SOLID', color: hex('E4DEEC') } })); mfl.appendChild(c); }
  const mlg = AL('VERTICAL', { itemSpacing: 6, paddingTop: 18 }); border(mlg, WA(0.12), { t: 1 }); mft2.appendChild(mlg); mlg.layoutSizingHorizontal = 'FILL'; mlg.appendChild(T('© 2026 Poznańska 107. Wszelkie prawa zastrzeżone.', { size: 12.5, paint: { type: 'SOLID', color: hex('8F879C') } })); mlg.appendChild(T('Krzysztof Zalewski · Koncept C', { size: 12.5, paint: { type: 'SOLID', color: hex('8F879C') } }));
  // przypięte
  const mcb = AL('HORIZONTAL', { itemSpacing: 8, paddingLeft: 8, paddingRight: 8, paddingTop: 8, paddingBottom: 8, cornerRadius: 999, name: 'Pasek „Zadzwoń” (przypięty do dołu ekranu)' }); mcb.fills = [WA(0.92)]; mcb.strokes = [P(PU, 0.12)]; mcb.effects = [{ type: 'DROP_SHADOW', color: { r: 0.16, g: 0.04, b: 0.27, a: 0.45 }, offset: { x: 0, y: 16 }, radius: 44, spread: -12, visible: true, blendMode: 'NORMAL' }];
  MC.appendChild(mcb); mcb.layoutPositioning = 'ABSOLUTE'; mcb.resize(366, 10); mcb.primaryAxisSizingMode = 'FIXED'; mcb.counterAxisSizingMode = 'AUTO'; const mcbb = pillBtn('Zadzwoń', { small: '733 222 954' }); mcb.appendChild(mcbb); mcbb.layoutSizingHorizontal = 'FILL'; mcb.appendChild(goBtn('⌖', P(LIL), P(PU), 54)); mcb.x = 12; mcb.y = 844 - 12 - mcb.height;
  const mfab = AL('HORIZONTAL', { itemSpacing: 10, counterAxisAlignItems: 'CENTER', paddingLeft: 7, paddingRight: 16, paddingTop: 7, paddingBottom: 7, topLeftRadius: 22, bottomLeftRadius: 22, name: 'Zakładka sklepu (przypięta)' }); mfab.fills = [P(INK)]; mfab.appendChild(goBtn('↗', P(LIME), P(INK), 30)); const mfbt = T('Sklep Mylna25.pl', { fn: DISP, size: 13.5, white: true }); mfbt.setRangeFills(6, 16, [P(LIME)]); mfab.appendChild(mfbt);
  MC.appendChild(mfab); mfab.layoutPositioning = 'ABSOLUTE'; mfab.x = 390 - mfab.width; mfab.y = 844 - 94 - mfab.height;
  say('Wersja C: mobile gotowe.');

  // ---------------- MENU C ----------------
  const DDC = AL('VERTICAL', { name: 'Desktop — menu Usługi rozwinięte (wersja C)', clipsContent: true }); DDC.resize(1440, 100); DDC.counterAxisSizingMode = 'FIXED'; DDC.primaryAxisSizingMode = 'AUTO'; DDC.fills = [P('tło/strona')]; page.appendChild(DDC); DDC.x = 1600 + 390 + 160; DDC.y = 0;
  topbarC(DDC, false); const hdr = headerC(DDC, false, true); const heroCl = sh.clone(); DDC.appendChild(heroCl); heroCl.layoutSizingHorizontal = 'FILL'; heroCl.paddingBottom = 40;
  const mega = AL('VERTICAL', { name: 'Megamenu — Usługi', paddingLeft: 14, paddingRight: 14, paddingTop: 14, paddingBottom: 14, cornerRadius: R.xl }); mega.fills = [W1]; mega.strokes = [P(PU, 0.1)]; mega.effects = [{ type: 'DROP_SHADOW', color: { r: 0.16, g: 0.04, b: 0.27, a: 0.55 }, offset: { x: 0, y: 50 }, radius: 90, spread: -30, visible: true, blendMode: 'NORMAL' }];
  DDC.appendChild(mega); mega.layoutPositioning = 'ABSOLUTE'; mega.resize(1384, 10); mega.counterAxisSizingMode = 'FIXED'; mega.primaryAxisSizingMode = 'AUTO'; mega.x = 28; mega.y = 50 + hdr.height + 10;
  const mgr = AL('HORIZONTAL', { itemSpacing: 12, name: 'kolumny' }); mega.appendChild(mgr); mgr.layoutSizingHorizontal = 'FILL';
  const megaG = [['Wnętrze', '02', ['Kompleksowa pielęgnacja wnętrza', 'Renowacja tapicerki skórzanej']], ['Zewnątrz', '06', ['Zabezpieczenie lakieru', 'Zmiana koloru folią', 'Polerowanie lakieru', 'Korekta reflektorów', 'Usuwanie wgnieceń', 'Przyciemnianie szyb']], ['Wygłuszanie', '01', ['Wygłuszanie / wyciszanie pojazdu']]];
  for (const [g, n, items] of megaG) { const c = AL('VERTICAL', { name: g, cornerRadius: R.l, paddingLeft: 22, paddingRight: 22, paddingTop: 22, paddingBottom: 14 }); c.fills = [P('tło/strona')]; mgr.appendChild(c); c.layoutSizingHorizontal = 'FILL'; c.layoutSizingVertical = 'FILL'; const h = AL('HORIZONTAL', { primaryAxisAlignItems: 'SPACE_BETWEEN', counterAxisAlignItems: 'CENTER', paddingBottom: 10 }); c.appendChild(h); h.layoutSizingHorizontal = 'FILL'; h.appendChild(D(g, 24, { ls: -3 })); const cnt = AL('HORIZONTAL', { primaryAxisAlignItems: 'CENTER', counterAxisAlignItems: 'CENTER', paddingLeft: 8, paddingRight: 8, paddingTop: 6, paddingBottom: 6, cornerRadius: 999 }); cnt.fills = [P(PU)]; cnt.appendChild(MONO(n, { white: true, ls: 2, size: 11 })); h.appendChild(cnt);
    for (const it of items) { const hot = it === 'Renowacja tapicerki skórzanej'; const r = AL('HORIZONTAL', { itemSpacing: 8, counterAxisAlignItems: 'CENTER', primaryAxisAlignItems: 'SPACE_BETWEEN', paddingLeft: hot ? 18 : 0, paddingRight: hot ? 14 : 0, paddingTop: 11, paddingBottom: 11, cornerRadius: 14, name: hot ? it + ' (najechane)' : it }); r.fills = hot ? [W1] : []; c.appendChild(r); r.layoutSizingHorizontal = 'FILL'; const l = AL('HORIZONTAL', { itemSpacing: 8, counterAxisAlignItems: 'CENTER' }); l.appendChild(T(it, { fn: B7, size: 15.5, c: hot ? PU : INK })); if (hot) { const bd = AL('HORIZONTAL', { paddingLeft: 9, paddingRight: 9, paddingTop: 3, paddingBottom: 3, cornerRadius: 999 }); bd.fills = [P(PU)]; bd.appendChild(MONO('Specjalność', { size: 10, white: true })); l.appendChild(bd); } r.appendChild(l); if (hot) r.appendChild(T('→', { size: 16, c: PU })); } }
  const mpv = AL('VERTICAL', { name: 'Podgląd usługi (zdjęcie: wypełnienie)', primaryAxisAlignItems: 'MAX', paddingLeft: 20, paddingRight: 20, paddingBottom: 18, cornerRadius: R.l, clipsContent: true }); fixedSize(mpv, 360, 300); mpv.fills = imgF(IM.leather2); mgr.appendChild(mpv); mpv.layoutSizingVertical = 'FILL'; overlay(mpv, 360, 300, [[0.45, '1C0D2B', 0], [1, '1C0D2B', 0.8]]); mpv.appendChild(D('Renowacja tapicerki skórzanej', 21, { white: true, ls: -2, lh: 110 }));
  say('Wersja C: menu rozwinięte gotowe.');
  figma.viewport.scrollAndZoomIntoView([DC, MC, DDC]);
}

(async () => {
  const cmd = figma.command || 'all';
  const run = async (label, fn) => { try { await fn(); } catch (e) { LOG.push('Błąd w części ' + label + ': ' + (e && e.message ? e.message : e)); } };
  if (cmd === 'all' || cmd === 'b') await run('B', partB);
  if (cmd === 'all' || cmd === 'a') await run('A', partA);
  if (cmd === 'all' || cmd === 'c') await run('C', partC);
  const problems = LOG.filter(m => /Błąd|Brak|Nie /.test(m));
  const done = { all: 'mobile i menu B, wersja A, wersja C', a: 'wersja A', b: 'mobile i menu B', c: 'wersja C (desktop, mobile, menu)' }[cmd] || cmd;
  figma.closePlugin(problems.length ? ('Gotowe z uwagami: ' + problems.join(' | ')) : ('Gotowe: ' + done + '.'));
})();
