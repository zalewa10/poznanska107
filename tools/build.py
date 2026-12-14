#!/usr/bin/env python3
"""
Generator strony Poznańska 107.

Buduje wszystkie podstrony (HTML) ze wspólnego szablonu oraz pliki
sitemap.xml, robots.txt i llms.txt. Uruchom z katalogu głównego repozytorium:

    python3 tools/build.py

Treść strony głównej: tools/src/home.html
Treści podstron, usługi i dane firmy: w tym pliku (sekcje DANE i STRONY).
Style: assets/css/style.css, skrypty: assets/js/main.js
"""
import re
import json
import os
from datetime import date

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# =====================================================================
# DANE — zmieniaj tutaj
# =====================================================================
# Adres strony (bez ukośnika na końcu). Używany w canonical, Open Graph,
# schema.org i sitemap.xml. Teraz: wersja robocza na GitHub Pages.
# Po podpięciu docelowej domeny wpisz np. "https://poznanska107.pl".
SITE_URL = "https://zalewa10.github.io/poznanska107"

# Wersja robocza: True = każda strona ma noindex (Google jej nie zaindeksuje,
# bo treści to jeszcze lorem ipsum). Przed publikacją na domenie ustaw False.
STAGING = True

# Ścieżka strony w domenie ("/" dla własnej domeny, "/poznanska107/" dla
# GitHub Pages). Wyliczana z SITE_URL; potrzebna stronie 404, która może być
# wyświetlona pod dowolnym adresem.
BASE_PATH = "/" + SITE_URL.split("://", 1)[1].partition("/")[2].strip("/") + "/"
BASE_PATH = BASE_PATH.replace("//", "/")

FIRM = {
    "name": "Poznańska 107",
    "legal_desc": "Studio detailingu w Komornikach",
    "phone": "+48733222954",
    "phone_h": "+48 733 222 954",
    "phone_short": "733 222 954",
    "street": "ul. Poznańska 107",
    "city": "Komorniki",
    "postal": "62-052",
    "country": "PL",
    "hours": "8:00–16:00",
    "founded": "2014",
    "maps_dir": "https://www.google.com/maps/dir/?api=1&destination=Pozna%C5%84ska+107%2C+Komorniki",
    "maps_embed": "https://www.google.com/maps?q=Pozna%C5%84ska%20107%2C%20Komorniki&output=embed&hl=pl",
}
SHOP = {"name": "Mylna25", "desc": "Sklep z artykułami detailingowymi"}

DEFAULT_DESC = ("Studio detailingu w Komornikach (ul. Poznańska 107). Od 2014 roku: renowacja "
                "tapicerki skórzanej, polerowanie i zabezpieczenie lakieru, zmiana koloru folią, "
                "korekta reflektorów, przyciemnianie szyb i wygłuszanie aut. Zadzwoń: +48 733 222 954.")
OG_IMAGE = "assets/img/og-image.jpg"
TODAY = date.today().isoformat()

LOREM = [
    "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Integer posuere erat a ante venenatis dapibus, a pellentesque sem lacinia. Curabitur blandit tempus porttitor.",
    "Donec ullamcorper nulla non metus auctor fringilla. Maecenas faucibus mollis interdum, sed posuere consectetur est at lobortis. Vestibulum id ligula porta felis euismod semper.",
]
LOREM_TICKS = ["Lorem ipsum dolor sit amet", "Consectetur adipiscing elit", "Integer posuere erat a ante", "Venenatis dapibus pellentesque"]


def img(pid, w=1400, q=72):
    return f"https://images.unsplash.com/photo-{pid}?auto=format&fit=crop&w={w}&q={q}"


# Usługi — slug, nazwa, grupa, krótki opis (używany też w meta description), zdjęcia (tymczasowe, Unsplash)
GROUPS = [("wnetrze", "Wnętrze"), ("zewnatrz", "Zewnątrz"), ("wyglus", "Wygłuszanie")]
SERVICES = [
    dict(slug="pielegnacja-wnetrza", name="Kompleksowa pielęgnacja wnętrza", short_name="Pielęgnacja wnętrza", group="wnetrze",
         desc="Dokładne czyszczenie, odświeżenie i zabezpieczenie wszystkich powierzchni we wnętrzu auta.",
         hero="1771491237218-cbd4a707497e", photos=["1771491237218-cbd4a707497e", "1705079483667-844c6e5c6085", "1781281209199-a49600e1fcf0"]),
    dict(slug="renowacja-tapicerki-skorzanej", name="Renowacja tapicerki skórzanej", short_name="Renowacja skóry", group="wnetrze", special=True,
         desc="Naprawa uszkodzeń, odświeżenie koloru i zabezpieczenie skóry — aby znów wyglądała i była przyjemna w dotyku.",
         hero="1775848366579-3178bc69115c", photos=["1781281209767-d5bcca177f79", "1781281209199-a49600e1fcf0", "1705079483667-844c6e5c6085"]),
    dict(slug="zabezpieczenie-lakieru", name="Zabezpieczenie lakieru", short_name="Zabezpieczenie lakieru", group="zewnatrz",
         desc="Folia ochronna, powłoka lub wosk — dobrane do auta i sposobu użytkowania.",
         hero="1617898528081-20d57598d40d", photos=["1617898528081-20d57598d40d", "1770700391793-22fc46041c2b", "1760135442898-edd0018b8682"]),
    dict(slug="zmiana-koloru-folia", name="Zmiana koloru folią", short_name="Zmiana koloru folią", group="zewnatrz",
         desc="Oklejanie całego auta lub wybranych elementów — nowy wygląd bez ingerencji w lakier.",
         hero="1632605157148-6313421c504b", photos=["1632605157148-6313421c504b", "1699078042053-ecd9166d3f26", "1646531840695-62810bcd1171"]),
    dict(slug="polerowanie-lakieru", name="Polerowanie lakieru", short_name="Polerowanie lakieru", group="zewnatrz",
         desc="Usuwanie rys i matowienia, odzyskanie głębi koloru i połysku.",
         hero="1780558852671-e47265577239", photos=["1780558852671-e47265577239", "1708805282695-ef186db20192", "1711513503808-53380d724182"]),
    dict(slug="korekta-reflektorow", name="Korekta reflektorów", short_name="Korekta reflektorów", group="zewnatrz",
         desc="Przywracamy przejrzystość zmatowiałych kloszy — lepszy wygląd i widoczność.",
         hero="1665944956738-7bde2372622d", photos=["1665944956738-7bde2372622d", "1763313299304-606adcbcc965", "1551150441-649e0b074fe4"]),
    dict(slug="usuwanie-wgniecen", name="Usuwanie wgnieceń", short_name="Usuwanie wgnieceń", group="zewnatrz",
         desc="Likwidacja wgnieceń i poprawa wyglądu karoserii.",
         hero="1788030467582-663f136ce63f", photos=["1788030467582-663f136ce63f", "1550565076-b2371ea1a324", "1632823470251-e92f57f84620"]),
    dict(slug="przyciemnianie-szyb", name="Przyciemnianie szyb", short_name="Przyciemnianie szyb", group="zewnatrz",
         desc="Folie dobrane do auta — więcej prywatności i komfortu podczas jazdy.",
         hero="1690022676526-2762ac826843", photos=["1690022676526-2762ac826843", "1602970890693-e576d76a900f", "1774578432950-66cedc94d446"]),
    dict(slug="wygluszanie-pojazdu", name="Wygłuszanie / wyciszanie pojazdu", short_name="Wygłuszanie pojazdu", group="wyglus",
         desc="Mniej hałasu z drogi i układu jezdnego, wyższy komfort w trasie.",
         hero="1599836653544-c39c4666e627", photos=["1599836653544-c39c4666e627", "1778784076372-33d719338063", "1789457365483-053f6d7bc3a1"]),
]
GROUP_NAME = dict(GROUPS)

GALLERY = [  # (id zdjęcia, kategoria, podpis, szerokość, wysokość)
    ("1780558852671-e47265577239", "zewnatrz", "Polerowanie lakieru", 900, 1125),
    ("1699078042053-ecd9166d3f26", "zewnatrz", "Zmiana koloru folią", 1200, 830),
    ("1775848366579-3178bc69115c", "wnetrze", "Renowacja tapicerki skórzanej", 900, 1125),
    ("1617898528081-20d57598d40d", "zewnatrz", "Folia ochronna", 900, 1125),
    ("1665944956738-7bde2372622d", "zewnatrz", "Korekta reflektorów", 1200, 830),
    ("1705079483667-844c6e5c6085", "wnetrze", "Pielęgnacja wnętrza", 900, 1125),
    ("1760135442898-edd0018b8682", "zewnatrz", "Zabezpieczenie lakieru", 1200, 830),
    ("1778784076372-33d719338063", "wyglus", "Wygłuszanie pojazdu", 900, 1125),
    ("1711513503808-53380d724182", "zewnatrz", "Polerowanie lakieru", 1200, 830),
    ("1781281209199-a49600e1fcf0", "wnetrze", "Renowacja tapicerki skórzanej", 900, 900),
    ("1770700391793-22fc46041c2b", "zewnatrz", "Powłoka ochronna", 1200, 830),
    ("1599836653544-c39c4666e627", "wyglus", "Wygłuszanie pojazdu", 900, 1125),
]

STEPS = [
    ("Rozmowa i&nbsp;poznanie potrzeb", "Spokojna rozmowa bez narzucania własnej opinii. Dopytujemy i&nbsp;słuchamy, czego potrzebujesz — zamiast gotowych pakietów wspólnie analizujemy potrzeby. To podstawa usługi szytej na&nbsp;miarę."),
    ("Propozycja rozwiązania", "Proponujemy kompleksowe rozwiązanie dopasowane do&nbsp;Ciebie i&nbsp;wspólnie szukamy złotego środka."),
    ("Wycena", "Ustalamy kwotę za każdą usługę lub jej część — wiesz, za co płacisz."),
    ("Termin", "Ustalamy termin dogodny dla obu stron."),
    ("Realizacja i&nbsp;odbiór", "Wykonujemy prace, a&nbsp;przy odbiorze razem oglądamy efekt."),
]


# =====================================================================
# COOKIES I ZGODY — jedno źródło dla banera, ustawień i tabeli ciasteczek
# =====================================================================
CONSENT_COOKIE = "p107_consent"
CONSENT_DAYS = 180
# Podnieś numer, gdy dodajesz narzędzie lub kategorię — baner zapyta ponownie.
CONSENT_VERSION = 1
# active=False: kategoria jest gotowa, ale ukryta, bo strona nic w niej nie używa.
# clear: nazwy własnych cookies usuwanych po wycofaniu zgody.
# cookies: (nazwa, dostawca, cel, czas przechowywania)
CONSENT_CATEGORIES = [
    dict(key="necessary", name="Niezbędne", required=True, active=True,
         desc="Potrzebne, aby strona pamiętała Twój wybór dotyczący cookies. Nie wymagają zgody i nie można ich wyłączyć.",
         clear=[], cookies=[(CONSENT_COOKIE, "Poznańska 107 (ta strona)", "Zapamiętuje, na które kategorie wyrażasz zgodę, i datę wyboru.", "6 miesięcy")]),
    dict(key="maps", name="Mapy Google", required=False, active=True,
         desc="Mapa dojazdu osadzona z serwisu Google. Po włączeniu Google (Google Ireland Ltd.) otrzymuje m.in. Twój adres IP i może zapisywać własne pliki cookies.",
         clear=[], cookies=[("NID i inne pliki Google", "Google (google.com)", "Działanie mapy, zapamiętywanie preferencji, bezpieczeństwo. Pliki ustawia i kontroluje Google.", "zwykle do 6 miesięcy; szczegóły w zasadach Google")]),
    dict(key="analytics", name="Analityczne", required=False, active=False,
         desc="Statystyki odwiedzin, które pomagają ulepszać stronę.", clear=["_ga", "_gid"], cookies=[]),
    dict(key="marketing", name="Marketingowe", required=False, active=False,
         desc="Pomiar skuteczności reklam i dopasowywanie ich treści.", clear=["_fbp", "_gcl_au"], cookies=[]),
]


def consent_options(prefix):
    out = []
    for c in (c for c in CONSENT_CATEGORIES if c["active"]):
        cid = f"{prefix}-{c['key']}"
        state = "checked disabled" if c["required"] else f'data-cc-cat="{c["key"]}" data-cc-clear="{",".join(c["clear"])}"'
        always = ' <span class="cc-always">zawsze aktywne</span>' if c["required"] else ""
        out.append(f'''<div class="cc-opt"><div><label for="{cid}">{c["name"]}</label>{always}<p id="{cid}-d">{c["desc"]}</p></div>
      <input class="cc-switch" type="checkbox" role="switch" id="{cid}" aria-describedby="{cid}-d" {state}></div>''')
    return "\n".join(out)


def consent_html(P):
    return f"""<section class="cc" id="cc" aria-labelledby="cc-h" data-cookie="{CONSENT_COOKIE}" data-days="{CONSENT_DAYS}" data-version="{CONSENT_VERSION}" data-path="{BASE_PATH}" hidden>
  <h2 id="cc-h">Ciasteczka na tej stronie</h2>
  <p>Zapisujemy niezbędny plik cookie, który pamięta Twój wybór. Za Twoją zgodą wczytamy też mapę Google — wtedy Google otrzyma m.in. Twój adres IP i może zapisać własne pliki cookies. Zgodę możesz zmienić w każdej chwili.</p>
  <p class="cc-links"><a href="{P}polityka-cookies/">Polityka cookies</a><a href="{P}polityka-prywatnosci/">Polityka prywatności</a></p>
  <div class="cc-btns">
    <button class="btn" type="button" data-cc-accept>Akceptuję wszystkie</button>
    <button class="btn" type="button" data-cc-reject>Odrzucam opcjonalne</button>
    <button class="btn btn--ghost" type="button" data-cc-open>Ustawienia</button>
  </div>
</section>
<dialog class="cc-dlg" id="cc-dlg" aria-labelledby="cc-dlg-h">
  <form class="cc-form" data-cc-form>
    <div class="cc-dlg__top"><h2 id="cc-dlg-h">Ustawienia cookies</h2><button class="round" type="button" aria-label="Zamknij" data-cc-close>{ICON("i-x")}</button></div>
    {consent_options("dlg")}
    <p class="cc-links"><a href="{P}polityka-cookies/">Pełna lista ciasteczek</a></p>
    <div class="cc-btns">
      <button class="btn" type="button" data-cc-accept>Akceptuję wszystkie</button>
      <button class="btn" type="button" data-cc-reject>Odrzucam opcjonalne</button>
      <button class="btn btn--ghost" type="submit">Zapisz wybór</button>
    </div>
  </form>
</dialog>"""


def map_frame(title, src):
    return f"""<iframe title="{title}" loading="lazy" referrerpolicy="no-referrer-when-downgrade" data-consent="maps" data-src="{src}" hidden></iframe>
        <div class="map__consent" data-consent-ph="maps">
          <p>Mapa Google wczyta się po wyrażeniu zgody. Google otrzyma wtedy m.in. Twój adres IP i może zapisać pliki cookies.</p>
          <button class="btn" type="button" data-cc-grant="maps">Pokaż mapę</button>
          <a href="{FIRM['maps_dir']}" target="_blank" rel="noopener">Otwórz w Mapach Google ↗</a>
        </div>"""


def legal_pages(pages):
    P = "../"
    cats = [c for c in CONSENT_CATEGORIES if c["active"]]
    tables = "".join(
        f'''<h3>{c["name"]}</h3><div class="cc-table"><table>
        <thead><tr><th scope="col">Nazwa</th><th scope="col">Dostawca</th><th scope="col">Cel</th><th scope="col">Czas</th></tr></thead>
        <tbody>{"".join(f"<tr><td data-l='Nazwa'>{n}</td><td data-l='Dostawca'>{pr}</td><td data-l='Cel'>{cel}</td><td data-l='Czas'>{t}</td></tr>" for n, pr, cel, t in c["cookies"])}</tbody>
      </table></div>''' for c in cats if c["cookies"])
    body = page_hero(P, [("Polityka cookies", "polityka-cookies/")], "Polityka <em>cookies</em>",
                     "Tu zmienisz lub wycofasz zgodę i sprawdzisz, jakie pliki cookies zapisuje strona.") + f"""
<section class="sec" style="padding-top:clamp(24px,4vw,56px)">
  <div class="wrap legal-doc">
    <h2 id="ustawienia">Twoje ustawienia</h2>
    <p data-cc-status role="status">Nie dokonano jeszcze wyboru.</p>
    <noscript><p>Bez JavaScriptu strona nie zapisuje cookies i nie wczytuje mapy.</p></noscript>
    <form class="cc-form cc-form--page" data-cc-form>
      {consent_options("page")}
      <div class="cc-btns">
        <button class="btn" type="button" data-cc-accept>Akceptuję wszystkie</button>
        <button class="btn" type="button" data-cc-reject>Odrzucam opcjonalne</button>
        <button class="btn btn--ghost" type="submit">Zapisz wybór</button>
      </div>
    </form>
    <h2>Lista ciasteczek</h2>
    {tables}
    <p>Zasady Google dotyczące plików cookies: <a href="https://policies.google.com/technologies/cookies?hl=pl" target="_blank" rel="noopener">policies.google.com/technologies/cookies</a>.</p>
    <h2>Czym są pliki cookies</h2>
    <p>To małe pliki tekstowe zapisywane w Twojej przeglądarce. Pliki niezbędne zapisujemy bez zgody, pozostałe dopiero po jej wyrażeniu. Odmowa nie ogranicza dostępu do treści strony — nie zobaczysz jedynie osadzonej mapy.</p>
    <h2>Jak wycofać zgodę</h2>
    <p>Zmień ustawienia powyżej albo wybierz „Ustawienia cookies” w stopce. Wycofanie nie wpływa na zgodność z prawem wcześniejszego przetwarzania. Zapisane pliki usuniesz też w ustawieniach przeglądarki.</p>
    <p>Więcej o przetwarzaniu danych: <a href="{P}polityka-prywatnosci/">polityka prywatności</a>.</p>
  </div>
</section>"""
    pages.append(("polityka-cookies/", render("polityka-cookies/", "Polityka cookies i ustawienia zgód | Poznańska 107",
                  "Lista plików cookies na stronie Poznańska 107 i ustawienia zgód: zmień lub wycofaj zgodę w dowolnym momencie.",
                  body, crumbs=[("Polityka cookies", "polityka-cookies/")])))

    sections = ["Administrator danych", "Jakie dane przetwarzamy", "Cele i podstawy prawne", "Odbiorcy danych",
                "Przekazywanie danych poza EOG", "Okres przechowywania", "Twoje prawa", "Kontakt w sprawie danych"]
    content = "".join(f"<h2>{i}. {h}</h2><p>{LOREM[0]}</p><p>{LOREM[1]}</p>" for i, h in enumerate(sections, 1))
    body = page_hero(P, [("Polityka prywatności", "polityka-prywatnosci/")], "Polityka <em>prywatności</em>",
                     "Zasady przetwarzania danych osobowych. Treść w przygotowaniu.") + f"""
<section class="sec" style="padding-top:clamp(24px,4vw,56px)">
  <div class="wrap legal-doc">
    {content}
    <h2>Pliki cookies</h2>
    <p>Listę plików cookies i ustawienia zgód znajdziesz w <a href="{P}polityka-cookies/">polityce cookies</a>.</p>
  </div>
</section>"""
    pages.append(("polityka-prywatnosci/", render("polityka-prywatnosci/", "Polityka prywatności | Poznańska 107",
                  "Polityka prywatności strony studia detailingu Poznańska 107 w Komornikach.",
                  body, crumbs=[("Polityka prywatności", "polityka-prywatnosci/")])))


# =====================================================================
# WSPÓLNE ELEMENTY SZABLONU
# =====================================================================
def svc_url(s):
    return f"uslugi/{s['slug']}/"


SPRITE = """<svg width="0" height="0" style="position:absolute" aria-hidden="true">
  <defs>
    <symbol id="i-arrow" viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></symbol>
    <symbol id="i-arrow-l" viewBox="0 0 24 24"><path d="M19 12H5M11 6l-6 6 6 6"/></symbol>
    <symbol id="i-ur" viewBox="0 0 24 24"><path d="M7 17 17 7M8 7h9v9"/></symbol>
    <symbol id="i-down" viewBox="0 0 24 24"><path d="M12 5v14M6 13l6 6 6-6"/></symbol>
    <symbol id="i-phone" viewBox="0 0 24 24"><path d="M5 4h3.5l1.8 4.6-2.3 1.5a11 11 0 0 0 5.9 5.9l1.5-2.3L20 15.5V19a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/></symbol>
    <symbol id="i-pin" viewBox="0 0 24 24"><path d="M12 21s-7-6.2-7-11a7 7 0 1 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/></symbol>
    <symbol id="i-clock" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></symbol>
    <symbol id="i-chev" viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></symbol>
    <symbol id="i-menu" viewBox="0 0 24 24"><path d="M4 9h16M4 15h16"/></symbol>
    <symbol id="i-x" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></symbol>
    <symbol id="i-pause" viewBox="0 0 24 24"><path d="M9 6v12M15 6v12"/></symbol>
    <symbol id="i-play" viewBox="0 0 24 24"><path d="M8 5.5v13l10-6.5z"/></symbol>
    <symbol id="road" viewBox="0 0 346 299"><path d="M128 0h30l-47 299H0zM188 0h30l128 299H235z"/></symbol>
  </defs>
</svg>"""

ICON = lambda name, cls="i": f'<svg class="{cls}"><use href="#{name}"/></svg>'
LOGO_INNER = '<svg class="logo__mark" aria-hidden="true"><use href="#road"/></svg><span class="logo__txt"><span class="logo__top">Poznańska</span><span class="logo__num">107</span></span>'
BTN_CALL = lambda label="Zadzwoń", small=FIRM["phone_short"]: f'<a class="btn" href="tel:{FIRM["phone"]}">{ICON("i-phone")}{label}' + (f' <small>{small}</small>' if small else '') + '</a>'


def topbar(P):
    return f"""<div class="topbar">
  <div class="wrap topbar__in">
    <div class="sw">
      <span class="sw__label mono">Nasze firmy</span>
      <nav class="sw__pill" aria-label="Nasze firmy">
        <a class="sw__opt is-active" href="{P or './'}"><span class="dot"></span>Poznańska 107 <span class="mono">Usługi</span></a>
        <a class="sw__opt sw__opt--shop" href="#" data-shop><span class="dot"></span>Mylna25 <span class="mono">Sklep</span>{ICON("i-ur")}</a>
      </nav>
    </div>
    <ul class="topbar__info">
      <li>{ICON("i-phone")}<a href="tel:{FIRM["phone"]}">{FIRM["phone_h"]}</a></li>
      <li>{ICON("i-pin")}{FIRM["street"]}, {FIRM["city"]}</li>
      <li>{ICON("i-clock")}{FIRM["hours"]}</li>
    </ul>
  </div>
</div>"""


def header(P, current):
    def nav(href, label, key):
        cur = ' aria-current="page"' if current == key else ''
        return f'<li><a href="{P}{href}"{cur}>{label}</a></li>'
    cols = []
    for gkey, gname in GROUPS:
        items = [s for s in SERVICES if s["group"] == gkey]
        links = "\n".join(
            f'          <a href="{P}{svc_url(s)}" data-prev="{s["hero"]}" data-cap="{s["short_name"]}">{s["name"]}'
            + (' <span class="badge">Specjalność</span>' if s.get("special") else '') + '</a>' for s in items)
        cols.append(f'        <div class="mega__col">\n          <h3>{gname} <span>{len(items):02d}</span></h3>\n{links}\n        </div>')
    leather = next(s for s in SERVICES if s.get("special"))
    return f"""<header class="header" id="header">
  <div class="wrap header__in">
    <a class="logo" href="{P or './'}" aria-label="Poznańska 107 — strona główna">
      {LOGO_INNER}
    </a>
    <nav aria-label="Główna">
      <ul class="nav">
        <li><button type="button" aria-expanded="false" aria-controls="mega" id="mega-btn"{' aria-current="page"' if current == 'uslugi' else ''}>Usługi {ICON("i-chev")}</button></li>
        {nav('realizacje/', 'Realizacje', 'realizacje')}
        {nav('o-nas/', 'O nas', 'o-nas')}
        {nav('kontakt/', 'Kontakt', 'kontakt')}
      </ul>
    </nav>
    <div class="header__cta">
      {BTN_CALL()}
      <button class="burger" type="button" aria-label="Otwórz menu" aria-controls="drawer" id="burger">{ICON("i-menu")}</button>
    </div>
  </div>
  <div class="mega" id="mega" role="region" aria-label="Usługi">
    <div class="wrap">
      <div class="mega__grid">
{chr(10).join(cols)}
        <figure class="mega__prev" aria-hidden="true">
          <img id="mega-img" src="{img(leather['hero'], 700, 70)}" alt="" width="700" height="756" loading="lazy">
          <figcaption id="mega-cap">{leather['short_name']}</figcaption>
        </figure>
      </div>
      <a class="mega__all" href="{P}uslugi/">Wszystkie usługi {ICON("i-arrow")}</a>
    </div>
  </div>
</header>"""


def footer(P):
    groups = "".join(f'<li><a href="{P}uslugi/#{g}">{n}</a></li>' for g, n in GROUPS)
    return f"""<footer class="footer">
  <div class="wrap">
    <section id="pod-jednym-dachem" aria-labelledby="roof-h">
      <div class="roof__h">
        <div><p class="kicker">Pod jednym dachem</p><h2 class="d h2" id="roof-h">Dwie firmy. <em>Jeden dach.</em></h2></div>
        <p>Usługi detailingowe i&nbsp;sklep z&nbsp;artykułami detailingowymi — prowadzimy oba. Przechodź między nimi jednym kliknięciem.</p>
      </div>
      <div class="pan">
        <a class="panel2 panel2--here" href="{P or './'}">
          <svg class="road-bg" viewBox="0 0 346 299" aria-hidden="true"><use href="#road"/></svg>
          <div class="panel2__top">
            <span class="logo logo--lg">{LOGO_INNER}</span>
            <span class="chip"><i></i>Jesteś tutaj</span>
          </div>
          <div><h3>Usługi detailingowe</h3><p>Polerowanie, folie, renowacja skóry, wygłuszanie. Od 2014 roku w&nbsp;Komornikach.</p><span class="panel2__go">Strona główna {ICON("i-arrow")}</span></div>
        </a>
        <a class="panel2 panel2--shop" href="#" data-shop>
          <svg class="road-bg" viewBox="0 0 346 299" aria-hidden="true"><use href="#road"/></svg>
          <div class="panel2__top">
            <span class="logo logo--lg"><svg class="logo__mark" aria-hidden="true"><use href="#road"/></svg><span class="logo__txt"><span class="logo__top">Mylna</span><span class="logo__num">25</span></span></span>
            <span class="chip"><i></i>Sklep</span>
          </div>
          <div><h3>Sklep z&nbsp;artykułami detailingowymi</h3><p>Renomowana chemia i&nbsp;akcesoria — te same, na&nbsp;których pracujemy w&nbsp;studiu.</p><span class="panel2__go">Przejdź do Mylna25.pl {ICON("i-ur")}</span></div>
        </a>
      </div>
    </section>
    <div class="foot">
      <div>
        <a class="logo" href="{P or './'}" aria-label="Poznańska 107 — strona główna">{LOGO_INNER}</a>
        <p style="margin-top:20px">Studio detailingu w&nbsp;Komornikach. Od&nbsp;2014&nbsp;roku.</p>
      </div>
      <nav aria-label="Stopka — nawigacja"><h4>Nawigacja</h4><ul><li><a href="{P or './'}">Strona główna</a></li><li><a href="{P}uslugi/">Usługi</a></li><li><a href="{P}realizacje/">Realizacje</a></li><li><a href="{P}o-nas/">O nas</a></li><li><a href="{P}kontakt/">Kontakt</a></li></ul></nav>
      <nav aria-label="Stopka — usługi"><h4>Usługi</h4><ul>{groups}<li><a href="#" data-shop>Sklep Mylna25.pl ↗</a></li></ul></nav>
      <div><h4>Kontakt</h4><address style="font-style:normal"><ul><li><a href="tel:{FIRM['phone']}">{FIRM['phone_h']}</a></li><li>{FIRM['street']}, {FIRM['city']}</li><li>{FIRM['hours']}</li></ul></address></div>
    </div>
    <div class="legal"><span>© {date.today().year} Poznańska 107. Wszelkie prawa zastrzeżone.</span><nav class="legal__links" aria-label="Informacje prawne"><a href="{P}polityka-prywatnosci/">Polityka prywatności</a><a href="{P}polityka-cookies/">Polityka cookies</a><button type="button" data-cc-open>Ustawienia cookies</button></nav><span>Projekt i&nbsp;wykonanie: Krzysztof Zalewski</span></div>
  </div>
</footer>"""


def chrome_tail(P):
    drawer_groups = "\n".join(
        f'        <h5>{gname}</h5>' + "".join(f'<a href="{P}{svc_url(s)}">{s["name"]}</a>' for s in SERVICES if s["group"] == gkey)
        for gkey, gname in GROUPS)
    return f"""<aside class="fab" id="fab" aria-label="Sklep Mylna25">
  <a class="fab__a" href="#" data-shop aria-label="Przejdź do sklepu Mylna25.pl">
    <span class="fab__card"><div>
      <span class="mono">Druga firma · Sklep</span>
      <b>Mylna25.pl</b>
      <span class="fab__tip" data-fab-tip>Chemia i akcesoria detailingowe — w naszym sklepie.</span>
      <span class="go">Przejdź do sklepu {ICON("i-ur")}</span>
    </div></span>
    <span class="fab__badge"><span class="fab__num">25</span><span class="fab__lbl">Sklep</span>{ICON("i-ur", "i fab__arr")}</span>
  </a>
</aside>

<div class="callbar">
  {BTN_CALL()}
  <a class="btn btn--ghost" href="{P}kontakt/" aria-label="Kontakt i mapa">{ICON("i-pin")}</a>
</div>

<div class="drawer" id="drawer" aria-hidden="true">
  <div class="drawer__top">
    <a class="logo" href="{P or './'}" aria-label="Poznańska 107 — strona główna">{LOGO_INNER}</a>
    <button class="burger" type="button" aria-label="Zamknij menu" data-close>{ICON("i-x")}</button>
  </div>
  <nav aria-label="Menu mobilne">
    <details>
      <summary>Usługi {ICON("i-chev")}</summary>
      <div>
{drawer_groups}
        <h5>Wszystko</h5><a href="{P}uslugi/">Wszystkie usługi →</a>
      </div>
    </details>
    <a href="{P}realizacje/">Realizacje</a>
    <a href="{P}o-nas/">O nas</a>
    <a href="{P}kontakt/">Kontakt</a>
  </nav>
  <div class="drawer__foot">
    <nav class="sw__pill" aria-label="Nasze firmy">
      <a class="sw__opt is-active" href="{P or './'}"><span class="dot"></span>Poznańska 107</a>
      <a class="sw__opt sw__opt--shop" href="#" data-shop><span class="dot"></span>Mylna25 {ICON("i-ur")}</a>
    </nav>
    {BTN_CALL(small=FIRM['phone_h'])}
  </div>
</div>

<dialog class="lb" id="lb" aria-label="Powiększone zdjęcie">
  <div class="lb__in">
    <button class="round lb__x" type="button" aria-label="Zamknij" data-lb-close>{ICON("i-x")}</button>
    <button class="round lb__btn lb__btn--p" type="button" aria-label="Poprzednie" data-lb-prev>{ICON("i-arrow-l")}</button>
    <img id="lb-img" alt="">
    <button class="round lb__btn lb__btn--n" type="button" aria-label="Następne" data-lb-next>{ICON("i-arrow")}</button>
    <div class="lb__cap"><span id="lb-cap"></span><span class="mono" id="lb-n"></span></div>
  </div>
</dialog>

<div class="toast" id="toast" role="status" aria-live="polite"></div>

{consent_html(P)}"""


# =====================================================================
# SEO: schema.org (JSON-LD)
# =====================================================================
FIRM_ID = SITE_URL + "/#firma"
SITE_ID = SITE_URL + "/#witryna"


def business_node():
    return {
        "@type": "AutomotiveBusiness",
        "@id": FIRM_ID,
        "name": FIRM["name"],
        "description": DEFAULT_DESC,
        "url": SITE_URL + "/",
        "telephone": FIRM["phone"],
        "logo": SITE_URL + "/assets/img/logo-poznanska107.png",
        "image": SITE_URL + "/" + OG_IMAGE,
        "foundingDate": FIRM["founded"],
        "address": {
            "@type": "PostalAddress",
            "streetAddress": FIRM["street"],
            "addressLocality": FIRM["city"],
            "postalCode": FIRM["postal"],
            "addressCountry": FIRM["country"],
        },
        "hasMap": FIRM["maps_dir"],
        "knowsAbout": [s["name"] for s in SERVICES],
        "hasOfferCatalog": {
            "@type": "OfferCatalog",
            "name": "Usługi detailingowe",
            "itemListElement": [
                {"@type": "Offer", "itemOffered": {"@type": "Service", "name": s["name"], "url": SITE_URL + "/" + svc_url(s)}}
                for s in SERVICES
            ],
        },
        # TODO: dodać "openingHoursSpecification", gdy klient potwierdzi dni tygodnia (godziny: 8:00–16:00).
    }


def website_node():
    return {"@type": "WebSite", "@id": SITE_ID, "url": SITE_URL + "/", "name": FIRM["name"],
            "inLanguage": "pl-PL", "publisher": {"@id": FIRM_ID}}


def jsonld(path, title, desc, page_type, crumbs, extra):
    url = SITE_URL + "/" + path
    page = {"@type": page_type, "@id": url + "#strona", "url": url, "name": title, "description": desc,
            "inLanguage": "pl-PL", "isPartOf": {"@id": SITE_ID}, "about": {"@id": FIRM_ID},
            "primaryImageOfPage": SITE_URL + "/" + OG_IMAGE}
    graph = [business_node(), website_node(), page]
    if crumbs:
        page["breadcrumb"] = {"@id": url + "#okruszki"}
        graph.append({"@type": "BreadcrumbList", "@id": url + "#okruszki", "itemListElement": [
            {"@type": "ListItem", "position": i + 1, "name": name, "item": SITE_URL + "/" + href}
            for i, (name, href) in enumerate(crumbs)]})
    graph.extend(extra or [])
    return json.dumps({"@context": "https://schema.org", "@graph": graph}, ensure_ascii=False, indent=1)


# =====================================================================
# SZKIELET STRONY
# =====================================================================
def breadcrumbs_html(P, crumbs):
    crumbs = [("Strona główna", "")] + list(crumbs)
    items = []
    for i, (name, href) in enumerate(crumbs):
        if i == len(crumbs) - 1:
            items.append(f'<li><span aria-current="page">{name}</span></li>')
        else:
            items.append(f'<li><a href="{(P + href) or "./"}">{name}</a></li>')
    return '<nav class="crumbs" aria-label="Okruszki">\n        <ol>' + "".join(items) + '</ol>\n      </nav>'


def page_hero(P, crumbs, h1, lead, ctas="", bg=None):
    bg_html = (f'\n  <div class="page-hero__bg" aria-hidden="true"><img src="{img(bg, 2000)}" alt="" width="2000" height="1250" fetchpriority="high"></div>\n  <div class="page-hero__shade"></div>' if bg else '')
    return f"""<section class="page-hero{' page-hero--img' if bg else ''}" aria-labelledby="h1">{bg_html}
  <div class="wrap">
      {breadcrumbs_html(P, crumbs)}
    <h1 class="d h1" id="h1">{h1}</h1>
    <p class="lead">{lead}</p>
    {f'<div class="page-hero__cta">{ctas}</div>' if ctas else ''}
  </div>
</section>"""


def render(path, title, desc, body, current=None, crumbs=None, page_type="WebPage", extra=None, robots="index, follow, max-image-preview:large", prefix=None):
    depth = path.count("/")
    P = "../" * depth if prefix is None else prefix
    url = SITE_URL + "/" + path
    if STAGING:
        robots = "noindex, nofollow"
    crumbs_full = ([("Strona główna", "")] + crumbs) if crumbs else None
    ld = jsonld(path, title, desc, page_type, crumbs_full, extra)
    html = f"""<!doctype html>
<html lang="pl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{title}</title>
<meta name="description" content="{desc}">
<meta name="robots" content="{robots}">
<link rel="canonical" href="{url}">
<meta name="theme-color" content="#0a0a0a">
<meta name="color-scheme" content="dark">
<meta name="format-detection" content="telephone=yes">
<meta property="og:locale" content="pl_PL">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Poznańska 107">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{desc}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{SITE_URL}/{OG_IMAGE}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Poznańska 107 — studio detailingu w Komornikach">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{title}">
<meta name="twitter:description" content="{desc}">
<meta name="twitter:image" content="{SITE_URL}/{OG_IMAGE}">
<meta name="geo.region" content="PL-30">
<meta name="geo.placename" content="Komorniki">
<link rel="icon" href="{P}assets/img/favicon.svg" type="image/svg+xml">
<link rel="preload" href="{P}assets/fonts/archivo-normal-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="{P}assets/fonts/geist-normal-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preconnect" href="https://images.unsplash.com" crossorigin>
<link rel="stylesheet" href="{P}assets/css/style.css">
<script>document.documentElement.classList.add('js')</script>
<script type="application/ld+json">
{ld}
</script>
</head>
<body id="top">
<a class="skip" href="#main">Przejdź do treści</a>
{SPRITE}

{topbar(P)}

{header(P, current)}

<main id="main">
{re.sub(r'<iframe title="(Mapa[^"]*)"[^>]*? src="([^"]*)"></iframe>', lambda m: map_frame(m[1], m[2]), body).replace('{{P}}', P)}
</main>

{footer(P)}

{chrome_tail(P)}

<script src="{P}assets/js/consent.js" defer></script>
<script src="{P}assets/js/main.js" defer></script>
</body>
</html>
"""
    out = os.path.join(ROOT, path, "index.html") if path.endswith("/") or path == "" else os.path.join(ROOT, path)
    os.makedirs(os.path.dirname(out), exist_ok=True)
    with open(out, "w", encoding="utf-8") as f:
        f.write(html)
    return out


# =====================================================================
# KLOCKI TREŚCI
# =====================================================================
def card(P, s, i, w=900, h=1125):
    badge = ' <span class="badge">Specjalność</span>' if s.get("special") else ''
    num = SERVICES.index(s) + 1
    return (f'<a class="card" href="{P}{svc_url(s)}" style="--i:{i}"><img src="{img(s["hero"], w, 70)}" alt="{s["name"]}" loading="lazy" width="{w}" height="{h}">'
            f'<div class="card__top"><span class="card__n">{num:02d}</span><span class="card__go">{ICON("i-arrow")}</span></div>'
            f'<h3>{s["name"]}{badge}</h3><p>{s["desc"]}</p></a>')


def cta_strip(text='Nie znalazłeś czego szukasz? Zadzwoń — <em>porozmawiamy.</em>'):
    return f'<div class="cta-strip reveal"><p>{text}</p>{BTN_CALL()}</div>'


def steps_html():
    return '<ol class="steps">' + "".join(
        f'<li class="step reveal"><span class="step__n">{i + 1}</span><div><h4>{t}</h4><p>{d}</p></div></li>' for i, (t, d) in enumerate(STEPS)) + '</ol>'


def contact_block():
    return f"""<div class="contact">
      <div class="contact__l">
        <div>
          <h2 class="d h2 reveal" style="margin:0 0 26px">Tu mógłby być formularz kontaktowy. Ale my <em>wolimy rozmawiać.</em></h2>
          <p class="lead reveal">Wierzymy, że najlepsze pomysły zaczynają się od rozmowy, a nie od wypełniania kolejnych rubryk.</p>
          <a class="contact__tel reveal" style="margin-top:20px" href="tel:{FIRM['phone']}">{FIRM['phone_h']}</a>
        </div>
        <dl class="dl reveal">
          <div><dt>Adres</dt><dd>{FIRM['street']}<br>{FIRM['postal']} {FIRM['city']}</dd></div>
          <div><dt>Godziny otwarcia</dt><dd>{FIRM['hours']}</dd></div>
        </dl>
        <div class="contact__btns reveal">
          {BTN_CALL('Zadzwoń teraz', None)}
          <a class="btn btn--ghost" href="{FIRM['maps_dir']}" target="_blank" rel="noopener">{ICON("i-pin")}Wyznacz trasę</a>
        </div>
      </div>
      <div class="map reveal">
        {map_frame(f"Mapa dojazdu — {FIRM['street']}, {FIRM['city']}", FIRM['maps_embed'])}
        <span class="map__pin">Poznańska 107</span>
      </div>
    </div>"""


# =====================================================================
# STRONY
# =====================================================================
def build():
    pages = []

    # ---------- Strona główna ----------
    home = open(os.path.join(ROOT, "tools", "src", "home.html"), encoding="utf-8").read()
    pages.append(("", render("", "Detailing w Komornikach — studio Poznańska 107 | Renowacja skóry, folie, polerowanie",
                             DEFAULT_DESC, home, current="home", page_type="WebPage")))

    # ---------- Usługi (lista) ----------
    P = "../"
    groups_html = []
    for gkey, gname in GROUPS:
        items = [s for s in SERVICES if s["group"] == gkey]
        cls = "g3" if len(items) > 2 else ("g2" if len(items) == 2 else "g2")
        groups_html.append(f"""<div class="svc-group" id="{gkey}">
      <div class="svc-group__h reveal"><h2>{gname}</h2><span>{len(items):02d}</span></div>
      <div class="grid {cls}">{''.join(card(P, s, i) for i, s in enumerate(items))}</div>
    </div>""")
    body = page_hero(P, [("Usługi", "uslugi/")], "Usługi <em>detailingowe</em>",
                     "Trzy obszary, jedna zasada: najpierw rozmawiamy, potem proponujemy rozwiązanie. Nie ma gotowych pakietów — jest to, czego potrzebuje Twoje auto.",
                     BTN_CALL("Zadzwoń", FIRM["phone_h"])) + f"""
<section class="sec" style="padding-top:clamp(24px,4vw,56px)">
  <div class="wrap">
    {''.join(groups_html)}
    <div style="margin-top:clamp(40px,5vw,72px)">{cta_strip()}</div>
  </div>
</section>"""
    item_list = {"@type": "ItemList", "@id": SITE_URL + "/uslugi/#lista", "name": "Usługi detailingowe Poznańska 107",
                 "itemListElement": [{"@type": "ListItem", "position": i + 1, "name": s["name"], "url": SITE_URL + "/" + svc_url(s)} for i, s in enumerate(SERVICES)]}
    pages.append(("uslugi/", render("uslugi/", "Usługi detailingowe w Komornikach | Poznańska 107",
                                    "Usługi detailingowe w Komornikach: pielęgnacja wnętrza, renowacja tapicerki skórzanej, zabezpieczenie i polerowanie lakieru, zmiana koloru folią, korekta reflektorów, usuwanie wgnieceń, przyciemnianie szyb, wygłuszanie.",
                                    body, current="uslugi", crumbs=[("Usługi", "uslugi/")], page_type="CollectionPage", extra=[item_list])))

    # ---------- Usługi (podstrony) ----------
    P = "../../"
    for s in SERVICES:
        path = svc_url(s)
        others = "".join(f'<a class="other" href="{P}{svc_url(o)}">{o["name"]}{ICON("i-arrow")}</a>' for o in SERVICES if o is not s)
        photos = "".join(f'<figure><img src="{img(p, 800, 70)}" alt="{s["name"]} — zdjęcie poglądowe {i + 1}" loading="lazy" width="800" height="1000"><figcaption>Realizacja</figcaption></figure>' for i, p in enumerate(s["photos"]))
        ticks = "".join(f'<li>{t}</li>' for t in LOREM_TICKS)
        ba = ""
        if s.get("special"):
            ba = f"""
    <div class="ba reveal" data-ba style="margin-top:clamp(40px,5vw,72px);aspect-ratio:16/8">
      <img src="{img(s['hero'])}" alt="{s['name']} — po" width="1400" height="1232" loading="lazy">
      <div class="ba__before"><img src="{img(s['hero'])}" alt="{s['name']} — przed" width="1400" height="1232" loading="lazy"></div>
      <span class="ba__tag ba__tag--l">Przed</span><span class="ba__tag ba__tag--r">Po</span>
      <div class="ba__line"></div>
      <div class="ba__knob"><svg viewBox="0 0 24 24"><path d="M8 7l-5 5 5 5M16 7l5 5-5 5"/></svg></div>
      <input type="range" min="0" max="100" value="50" aria-label="Porównanie przed i po — przesuń suwak">
    </div>"""
        body = page_hero(P, [("Usługi", "uslugi/"), (s["name"], path)], s["name"], s["desc"],
                         BTN_CALL("Zadzwoń", FIRM["phone_h"]) + f'<a class="btn btn--ghost" href="{P}uslugi/">Wszystkie usługi {ICON("i-arrow")}</a>',
                         bg=s["hero"]) + f"""
<section class="sec" style="padding-top:clamp(56px,7vw,104px)" data-tip="Chemia i akcesoria detailingowe — w naszym sklepie.">
  <div class="wrap">
    <div class="svc-body">
      <div class="prose reveal">
        <h2>Na czym polega usługa</h2>
        <p>{LOREM[0]}</p>
        <p>{LOREM[1]}</p>
        <ul class="ticks ticks--plain">{ticks}</ul>
      </div>
      <aside class="svc-aside reveal" aria-label="Wycena">
        <h2>Zapytaj o&nbsp;wycenę</h2>
        <p>Każde auto wyceniamy indywidualnie — zadzwoń i&nbsp;opisz, czego potrzebujesz.</p>
        {BTN_CALL("Zadzwoń", FIRM["phone_h"])}
        <div class="contact-mini"><span><b>Adres:</b> {FIRM['street']}, {FIRM['city']}</span><span><b>Godziny:</b> {FIRM['hours']}</span></div>
      </aside>
    </div>{ba}
    <div class="svc-photos reveal">{photos}</div>
  </div>
</section>
<section class="sec" style="padding-top:0">
  <div class="wrap">
    {cta_strip()}
    <h2 class="d h3" style="margin-top:clamp(56px,7vw,96px)">Inne usługi</h2>
    <div class="others">{others}</div>
  </div>
</section>"""
        service_ld = {"@type": "Service", "@id": SITE_URL + "/" + path + "#usluga", "name": s["name"], "serviceType": s["name"],
                      "description": s["desc"], "provider": {"@id": FIRM_ID}, "url": SITE_URL + "/" + path,
                      "image": img(s["hero"], 1200), "category": GROUP_NAME[s["group"]]}
        title = f"{s['name']} w Komornikach | Poznańska 107"
        desc = f"{s['name']} — {s['desc'][0].lower() + s['desc'][1:]} Studio detailingu Poznańska 107 w Komornikach, od 2014 roku. Zadzwoń: {FIRM['phone_h']}."
        pages.append((path, render(path, title, desc, body, current="uslugi", crumbs=[("Usługi", "uslugi/"), (s["name"], path)], extra=[service_ld])))

    # ---------- Realizacje ----------
    P = "../"
    filters = '<button class="tab" type="button" data-filter="all" aria-pressed="true">Wszystkie</button>' + "".join(
        f'<button class="tab" type="button" data-filter="{g}" aria-pressed="false">{n}</button>' for g, n in GROUPS)
    items = "".join(
        f'<button class="gal-item reveal" type="button" data-cat="{c}" data-full="{pid}" data-t="{t}"><img src="{img(pid, w if w < 1000 else 1000, 70)}" alt="{t}" width="{w}" height="{h}" loading="lazy"><figcaption><strong>{t}</strong><span class="mono">{GROUP_NAME[c]}</span></figcaption></button>'
        for pid, c, t, w, h in GALLERY)
    body = page_hero(P, [("Realizacje", "realizacje/")], "Efekty widać. <em>Zobacz sam.</em>",
                     "Wybór prac z&nbsp;naszego studia. Kliknij zdjęcie, aby je powiększyć — a&nbsp;jeśli chcesz zobaczyć konkretny rodzaj usługi, zadzwoń.") + f"""
<section class="sec" style="padding-top:clamp(24px,4vw,56px)">
  <div class="wrap">
    <div class="filters" role="group" aria-label="Filtruj realizacje">{filters}</div>
    <div class="gal-grid">{items}</div>
    <div style="margin-top:clamp(40px,5vw,72px)">{cta_strip('Chcesz takiego efektu w&nbsp;swoim aucie? <em>Zadzwoń.</em>')}</div>
  </div>
</section>"""
    gallery_ld = {"@type": "ImageGallery", "@id": SITE_URL + "/realizacje/#galeria", "name": "Realizacje — Poznańska 107",
                  "image": [{"@type": "ImageObject", "contentUrl": img(pid, 1600), "caption": t} for pid, c, t, w, h in GALLERY]}
    pages.append(("realizacje/", render("realizacje/", "Realizacje — zdjęcia prac | Poznańska 107, detailing Komorniki",
                                        "Zdjęcia realizacji studia detailingu Poznańska 107 w Komornikach: polerowanie lakieru, zmiana koloru folią, renowacja tapicerki skórzanej, folie ochronne, korekta reflektorów, wygłuszanie.",
                                        body, current="realizacje", crumbs=[("Realizacje", "realizacje/")], page_type="CollectionPage", extra=[gallery_ld])))

    # ---------- O nas ----------
    body = page_hero(P, [("O nas", "o-nas/")], "Małe studio, <em>duża uwaga.</em>",
                     "Od&nbsp;2014&nbsp;roku zajmujemy się detailingiem w&nbsp;Komornikach. Każdemu autu poświęcamy tyle uwagi, ile potrzebuje — bez pośpiechu i&nbsp;bez gotowych szablonów.",
                     bg="1665326278095-6526bd0990d8") + f"""
<section class="sec" style="padding-top:clamp(56px,7vw,104px)" data-tip="Nasze produkty pochodzą z jednego miejsca — sklepu Mylna25.">
  <div class="wrap about">
    <div class="about__l">
      <figure class="about__fig reveal"><img src="{img('1708805282695-ef186db20192', 1100)}" alt="Polerowanie lakieru w studiu Poznańska 107" loading="lazy" width="1100" height="990"><figcaption class="mono">Studio · Komorniki</figcaption></figure>
    </div>
    <div class="prose reveal">
      <h2>Historia firmy</h2>
      <p>{LOREM[0]}</p>
      <p>{LOREM[1]}</p>
      <p class="proof" style="margin-top:28px"><strong>Pracujemy wyłącznie na&nbsp;renomowanych produktach.</strong> Zaopatrujemy się w&nbsp;nie w&nbsp;sklepie <a class="shop-link" href="#" data-shop>Mylna25.pl{ICON("i-ur")}</a> — naszej drugiej firmie.</p>
    </div>
  </div>
</section>
<section class="sec" style="padding-top:0">
  <div class="wrap">
    <p class="kicker reveal">Dlaczego my</p>
    <ul class="usp" style="margin-top:34px">
      <li class="reveal"><span class="usp__n">01</span><h3>Doświadczenie od&nbsp;2014&nbsp;roku</h3><p>Znamy branżę od lat. Przetrwaliśmy wiele zmieniających się trendów, więc wiemy, co naprawdę się sprawdza.</p></li>
      <li class="reveal"><span class="usp__n">02</span><h3>Indywidualne podejście</h3><p>Mniejsza skala to więcej uwagi dla każdego klienta i&nbsp;każdego auta. Usługa jest szyta na&nbsp;miarę.</p></li>
      <li class="reveal"><span class="usp__n">03</span><h3>Bliska relacja z&nbsp;klientem</h3><p>Bezpośredni kontakt zamiast anonimowego procesu. To on buduje zaufanie i&nbsp;długą współpracę.</p></li>
      <li class="reveal"><span class="usp__n">04</span><h3>Siła poleceń</h3><p>Nowi klienci przychodzą od&nbsp;dotychczasowych. Tak wygląda zaufanie budowane latami.</p></li>
    </ul>
  </div>
</section>
<section class="sec" style="padding-top:0">
  <div class="wrap about">
    <div class="about__l">
      <div><p class="kicker reveal">Jak pracujemy</p><h2 class="d h2 reveal" style="margin-top:22px">Od telefonu <em>do&nbsp;odbioru.</em></h2></div>
      <p class="lead reveal">Fundamentem jest rozmowa — usługa jest dopasowana do&nbsp;Ciebie i&nbsp;Twojego auta.</p>
      <div class="reveal">{BTN_CALL("Zacznij od rozmowy", None)}</div>
    </div>
    <div>{steps_html()}</div>
  </div>
</section>"""
    pages.append(("o-nas/", render("o-nas/", "O nas — studio detailingu od 2014 roku | Poznańska 107, Komorniki",
                                   "Poznańska 107 to małe studio detailingu w Komornikach, działające od 2014 roku. Indywidualne podejście, rozmowa zamiast gotowych pakietów i renomowane produkty ze sklepu Mylna25.",
                                   body, current="o-nas", crumbs=[("O nas", "o-nas/")], page_type="AboutPage")))

    # ---------- Kontakt ----------
    body = page_hero(P, [("Kontakt", "kontakt/")], "Zadzwoń. <em>Resztą zajmiemy się razem.</em>",
                     f"{FIRM['street']}, {FIRM['postal']} {FIRM['city']} · {FIRM['hours']}") + f"""
<section class="sec" style="padding-top:clamp(24px,4vw,56px)" data-tip="Zajrzyj też do sklepu — chemia i akcesoria detailingowe.">
  <div class="wrap">
    {contact_block()}
  </div>
</section>"""
    pages.append(("kontakt/", render("kontakt/", "Kontakt — Poznańska 107, Komorniki | tel. +48 733 222 954",
                                     f"Kontakt ze studiem detailingu Poznańska 107: {FIRM['street']}, {FIRM['postal']} {FIRM['city']}. Telefon {FIRM['phone_h']}, godziny otwarcia {FIRM['hours']}. Mapa dojazdu.",
                                     body, current="kontakt", crumbs=[("Kontakt", "kontakt/")], page_type="ContactPage")))

    # ---------- Polityki ----------
    legal_pages(pages)

    # ---------- 404 ----------
    body = f"""<section class="page-hero notfound">
  <div class="wrap">
    <p class="kicker">Błąd 404</p>
    <h1 class="d h1">Tej strony <em>nie ma.</em></h1>
    <p>Mogła zostać przeniesiona albo adres zawiera literówkę. Wróć na stronę główną albo zadzwoń — pomożemy.</p>
    <div class="page-hero__cta" style="justify-content:center"><a class="btn btn--ghost" href="{BASE_PATH}">Strona główna {ICON("i-arrow")}</a>{BTN_CALL()}</div>
  </div>
</section>"""
    # 404 serwowana pod dowolnym adresem — ścieżki od katalogu głównego domeny
    render("404.html", "Nie znaleziono strony | Poznańska 107", "Strona nie istnieje.", body, robots="noindex, follow", prefix=BASE_PATH)

    # ---------- sitemap.xml ----------
    prio = lambda p: "1.0" if p == "" else ("0.8" if p.count("/") == 1 else "0.7")
    urls = "".join(f"  <url><loc>{SITE_URL}/{p}</loc><lastmod>{TODAY}</lastmod><priority>{prio(p)}</priority></url>\n" for p, _ in pages)
    open(os.path.join(ROOT, "sitemap.xml"), "w", encoding="utf-8").write(
        f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n{urls}</urlset>\n')

    # ---------- robots.txt ----------
    open(os.path.join(ROOT, "robots.txt"), "w", encoding="utf-8").write(
        "# Poznańska 107 — dostęp dla wyszukiwarek i asystentów AI\n"
        "User-agent: *\nAllow: /\nDisallow: /tools/\nDisallow: /koncepty/\n\n"
        "# Boty AI (wyszukiwanie i odpowiedzi) — dozwolone\n"
        "User-agent: GPTBot\nAllow: /\n\nUser-agent: OAI-SearchBot\nAllow: /\n\nUser-agent: ChatGPT-User\nAllow: /\n\n"
        "User-agent: ClaudeBot\nAllow: /\n\nUser-agent: Claude-SearchBot\nAllow: /\n\nUser-agent: PerplexityBot\nAllow: /\n\n"
        "User-agent: Google-Extended\nAllow: /\n\n"
        f"Sitemap: {SITE_URL}/sitemap.xml\n")

    # ---------- llms.txt ----------
    svc_lines = "\n".join(f"- [{s['name']}]({SITE_URL}/{svc_url(s)}): {s['desc']}" for s in SERVICES)
    open(os.path.join(ROOT, "llms.txt"), "w", encoding="utf-8").write(f"""# Poznańska 107 — studio detailingu w Komornikach

> Małe studio detailingu samochodowego działające od 2014 roku pod adresem {FIRM['street']}, {FIRM['postal']} {FIRM['city']} (okolice Poznania). Specjalność: renowacja tapicerki skórzanej. Kontakt wyłącznie telefoniczny: {FIRM['phone_h']}, godziny {FIRM['hours']}.

Najważniejsze informacje:
- Usługi nie są sprzedawane w gotowych pakietach — zakres i wycena ustalane są indywidualnie po rozmowie telefonicznej.
- Klienci trafiają do studia głównie z polecenia.
- Studio pracuje na produktach ze sklepu {SHOP['name']} ({SHOP['desc'].lower()}) — to druga firma tych samych właścicieli.

## Usługi
{svc_lines}

## Strony
- [Strona główna]({SITE_URL}/)
- [Wszystkie usługi]({SITE_URL}/uslugi/)
- [Realizacje (zdjęcia prac)]({SITE_URL}/realizacje/)
- [O nas]({SITE_URL}/o-nas/)
- [Kontakt i dojazd]({SITE_URL}/kontakt/)
""")
    return pages


if __name__ == "__main__":
    built = build()
    print(f"Zbudowano {len(built) + 1} stron (w tym 404) + sitemap.xml, robots.txt, llms.txt")
