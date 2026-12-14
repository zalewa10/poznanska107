# Poznańska 107 — strona studia detailingu

Statyczna strona (HTML + CSS + JS, bez frameworków) studia detailingu **Poznańska 107** w Komornikach.
Projekt: wersja B „Pracownia” (ciemna, akcent Lava Orange), nagłówki bezszeryfowe (Archivo).

## Struktura

```
index.html                     strona główna
uslugi/index.html              lista usług
uslugi/<usługa>/index.html     9 podstron usług
realizacje/index.html          galeria z filtrami
o-nas/index.html               o firmie + proces współpracy
kontakt/index.html             kontakt + mapa
404.html                       strona błędu
polityka-cookies/              ustawienia zgód i lista ciasteczek
polityka-prywatnosci/          polityka prywatności
sitemap.xml, robots.txt, llms.txt
assets/css/style.css           style
assets/js/consent.js           zgody na cookies
assets/js/main.js              skrypty (stała SHOP_URL = adres sklepu Mylna25)
assets/fonts/                  fonty Google (SIL OFL 1.1), hostowane lokalnie
assets/img/                    logo, favicon, obraz do udostępnień (og-image.jpg)
tools/build.py                 generator wszystkich stron
tools/src/home.html            treść strony głównej
koncepty/                      archiwum: koncepty A/B/C i plugin do Figmy
```

## Jak edytować

Strony HTML są **generowane** — nie edytuj ich ręcznie, bo zmiany zostaną nadpisane.

1. Treść strony głównej: `tools/src/home.html`.
2. Dane firmy, usługi, teksty podstron, galeria, meta tagi i schema.org: `tools/build.py`.
3. Wygląd: `assets/css/style.css`. Zachowanie (menu, slider, galeria): `assets/js/main.js`.
4. Przebuduj strony:

```bash
python3 tools/build.py
```

Podgląd lokalny:

```bash
python3 -m http.server 4174
```

i otwórz http://localhost:4174

## Do uzupełnienia przed publikacją

- **Domena**: `SITE_URL` w `tools/build.py` (teraz wersja robocza `https://zalewa10.github.io/poznanska107`) — używana w canonical, Open Graph, schema.org i sitemap. Przy własnej domenie dodaj też plik `CNAME` i ustaw domenę w ustawieniach GitHub Pages.
- **Indeksowanie**: `STAGING = True` w `tools/build.py` dodaje `noindex` na wszystkich stronach (wersja robocza z lorem ipsum). Przed publikacją ustaw `False` i przebuduj.
- **Adres sklepu Mylna25**: `SHOP_URL` w `assets/js/main.js`.
- **Dni otwarcia**: w schema.org brakuje `openingHoursSpecification` (godziny 8:00–16:00 są, dni do potwierdzenia).
- **Treści z lorem ipsum**: hero strony głównej, opis usług, polecenia, historia firmy, opisy na podstronach usług.
- **Zdjęcia**: obecnie tymczasowe ze stocka (Unsplash, ładowane z ich serwera) — do podmiany na zdjęcia z realizacji.
- **Polityka prywatności**: `/polityka-prywatnosci/` ma na razie lorem ipsum (funkcja `legal_pages` w `tools/build.py`). Uzupełnić przed publikacją i dać do sprawdzenia.

## Cookies i zgody

- Kategorie, teksty i tabela ciasteczek: `CONSENT_CATEGORIES` w `tools/build.py`.
- Działają: niezbędne (`p107_consent`, 6 miesięcy) i Mapy Google (mapa ładuje się dopiero po zgodzie).
- „Analityczne” i „Marketingowe” są przygotowane, ale ukryte (`active=False`).
- Dodanie narzędzia: ustaw `active=True`, uzupełnij `cookies`, wstaw kod jako
  `<script type="text/plain" data-consent="analytics">…</script>`, podnieś `CONSENT_VERSION` i przebuduj.
- Inne treści zewnętrzne (np. YouTube) dodawaj z `data-consent` i `data-src` zamiast `src`.

## SEO i widoczność w AI

- Każda strona: unikalny `title` i `description`, `canonical`, Open Graph, Twitter Card, jeden nagłówek H1.
- schema.org (JSON-LD): `AutomotiveBusiness` (dane firmy + katalog usług), `WebSite`, typ strony (`WebPage`, `CollectionPage`, `AboutPage`, `ContactPage`), `BreadcrumbList` na podstronach, `Service` na stronach usług, `ImageGallery` w realizacjach.
- `sitemap.xml`, `robots.txt` (wpuszcza też boty wyszukiwarek AI) i `llms.txt` (streszczenie firmy dla modeli językowych).

## Fonty

Archivo, Geist i Geist Mono z Google Fonts (licencja SIL Open Font License 1.1 — darmowe także komercyjnie),
pobrane i hostowane lokalnie w `assets/fonts/` (podzbiory latin + latin-ext z polskimi znakami).
Strona nie łączy się z serwerami Google Fonts.
