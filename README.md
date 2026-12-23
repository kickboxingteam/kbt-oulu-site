# Kickboxing Team Oulu — verkkosivu

Yhden sivun seuraesittely Next.js + Tailwind -pinolla. Tumma teema, mobile-first, ei evästeitä.

> **Sisällön päivittäjälle:** aloita [YLLAPITO.md](YLLAPITO.md):stä. Se kertoo, mistä mikin sisältö tulee (Sheet / repo) ja miten muutokset julkaistaan.

## Pikastartti

```bash
npm install
cp .env.example .env.local   # täytä NEXT_PUBLIC_SCHEDULE_CSV_URL myöhemmin
npm run dev
```

Avaa http://localhost:3000.

## Skriptit

| Komento | Mitä tekee |
| --- | --- |
| `npm run dev` | Käynnistää kehitysserverin |
| `npm run build` | Tuotantobuildi (Vercel ajaa tämän) |
| `npm run start` | Ajaa buildatun version paikallisesti |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript-tarkistus |

## Sisällön päivitys ilman koodia

### 1. Tekstit, hinnat, yhteystiedot — `content/site.json`

Yksi tiedosto, kaikki tekstit. Avaa, muokkaa, tallenna, committaa. Vercel buildaa automaattisesti.

Skeema:

- `brand` — seuran nimi, tagline, kuvaus
- `contact` — sähköposti, puhelin, IBAN, osoite, Maps-linkit
- `social` — Instagram-, Facebook-, Twitter-URL:t
- `lajit` — lajit (id, name, icon, description). `icon` voi olla `swords`, `shield`, `flame`, `users`
- `valmentajat` — nimi, rooli, bio (lisätään myöhemmin)
- `hinnasto` — kausimaksut. `featured: true` korostaa kortin
- `hinnastoNotes` — lisähuomiot hinnaston alle
- `lisamaksut` — Hinnaston "Muut maksut" -kortin sisältö (Jäsenmaksu, Kertamaksu, Yksityistunnit ym.)
- `peruskurssit` — Peruskurssit-osion tagline, intro, askeleet ja vaatimukset. `seasonNote` näyttää kausibannerin (jätä tyhjäksi piilottamiseen). `prices` näkyy Hinnaston Peruskurssi-kortissa.
- `aloita` — "Näin aloitat" 3-step näkyy omana osionaan ennen Hinnastoa. `aloita.payment` (IBAN, viestiformaatti, maksutavat) ja `aloita.goodToKnow` (tauotus, vakuutus + Suomisport-linkki) renderöityvät modaalissa joka aukeaa Hinnaston "Aloita harjoittelu" -napista.
- `media` — lehdistöjuttujen lista (otsikko, kuvaus, julkaisija, URL, kuva, julkaisupäivä). Renderöityy "Lehdistössä"-osion vasemmalla.
- `ajankohtaista` — pienet seurakuulumiset oikealla palstalla (date, title, body, url, kicker, image, imageAlt). Klikki avaa URL:n uuteen välilehteen — esim. IG-postaus tai -profiili. Pikkukuva näytetään 96×96 neliönä jos `image` on annettu. Tyhjä lista piilottaa palstan.

### 1b. Media-osio — uuden jutun lisääminen

1. Tallenna juttukuva `public/images/media/`-kansioon, esim. `lehti-2026-05.jpg`.
   Kuvasuhde 5:3 näyttää siisteimmältä (esim. 1000×600 px).
2. Avaa `content/site.json`, lisää `media`-listan alkuun uusi objekti:
   ```json
   {
     "title": "Jutun otsikko",
     "excerpt": "Lyhyt kuvaus 1–2 lausetta.",
     "publisher": "Lehden nimi",
     "url": "https://...",
     "image": "/images/media/lehti-2026-05.jpg",
     "imageAlt": "Kuvateksti",
     "publishedAt": "2026-05-15"
   }
   ```
3. Committaa, pushaa — Vercel deployaa automaattisesti

### 2. Treeniajat — Google Sheets

Aikataulu päivittyy automaattisesti ~10 minuutin välein (Next.js ISR).

**Sheetin asetukset:**

1. Luo Google Sheets, jossa sarakkeet järjestyksessä:
   `Päivä | Aika alkaa | Aika loppuu | Laji | Ohjaaja | Sali`
2. **Tiedosto → Jaa → Julkaise verkkoon**
3. Valitse koko dokumentti, muoto **CSV**, paina **Julkaise**
4. Kopioi annettu URL
5. Vie URL Vercelin ympäristömuuttujaan `NEXT_PUBLIC_SCHEDULE_CSV_URL`
6. Paikallisesti: lisää `.env.local`-tiedostoon

Jos muuttujaa ei ole, sivu näyttää `content/schedule-fallback.json` -tiedoston ja korostaa että automaattipäivitys ei ole käytössä.

**Sallitut päivien nimet:** Maanantai, Tiistai, Keskiviikko, Torstai, Perjantai, Lauantai, Sunnuntai. Muilla päivän nimillä olevat rivit eivät näy sivulla.

**Peruskurssit** eivät tule Sheetistä vaan tiedostosta `content/peruskurssit.json`: laji, aloituspäivä (`pp.kk.vvvv`) ja viikoittaiset ajat. Ne näkyvät Peruskurssit-korteissa ja viikkoaikataulussa ("Laji - peruskurssi, alkaen pp.kk."). Samassa tiedostossa `vakiomuutokset` kertoo, mitkä Sheetin vakiotreenit poistuvat tai minkä aika muuttuu pekujen ajaksi; muutokset tulevat voimaan aikaisimpana aloituspäivänä (`applyPekkuMuutokset` tiedostossa `lib/schedule.ts`). Kun pekut loppuvat, tyhjennä `kurssit`- ja `vakiomuutokset`-listat. Virheellinen päivä tai aika kaataa buildin, jolloin edellinen versio jää näkyviin. Tarkemmin: [YLLAPITO.md](YLLAPITO.md).

### 3. Logo & hero-tausta

- Logo: `public/images/logo.png` (käytetään Navissa ja footerissa)
- Hero-tausta: `public/images/hero-bg.jpg`

Korvaa tiedostot suoraan, säilytä samat tiedostonimet.

Jos uudessa logossa on valkoinen tausta, voit poistaa sen läpinäkyväksi:

```bash
node scripts/remove-white-bg.mjs public/images/logo.png public/images/logo.png 18
```

Toleranssi (viimeinen luku) säätää kuinka lähellä valkoista pikseli muuttuu läpinäkyväksi — 18 on hyvä oletus, nosta jos jotain valkeaa jää näkyviin.

## Hakemistorakenne

```
app/                Next.js App Router (layout, etusivu, globals.css)
components/         Sivun osiot (Nav, Hero, Lajit, ...)
content/            Sisältötiedostot (site.json, peruskurssit.json, schedule-fallback.json)
lib/                Tyypit ja Sheets-haku
public/images/      Kuvat
```

## Tekniikka

- Next.js 16 (App Router), React 19, TypeScript
- Tailwind CSS v4 (CSS-pohjainen `@theme`)
- Lucide-ikonit (SVG, ei Font Awesomea)
- Fontit `next/font` -kautta (Inter + Bebas Neue)
- ISR `revalidate: 600` — etusivu päivittyy 10 min välein
- Ei localStoragea, ei evästebanneria, ei kolmansien osapuolten skriptejä paitsi Google Mapsin iframe

## Saavutettavuus

- Suomenkielinen `<html lang="fi">`
- Skip-linkki sisältöön
- Semanttiset landmarkit (`header`, `nav`, `main`, `footer`, `address`, `table` + `caption`)
- Fokuskehys kaikilla interaktiivisilla elementeillä
- Kuvilla `alt`-tekstit, ikoneilla `aria-hidden`

## Tietosuoja

Sivut eivät kerää henkilötietoja eivätkä käytä evästeitä, joten evästebanneria ei tarvita.
Google Mapsin iframe latautuu kun kävijä vierittää sinne (`loading="lazy"`).

## Hakukoneindeksointi

Indeksointi on **päällä oletuksena** — `robots.txt` sallii kaikki hakukoneet ja
sivu lähettää `<meta name="robots" content="index, follow">`. Sivun
`canonical`-URL osoittaa `https://kickboxingteam.com`:iin, joten Google ei
indeksoi Vercelin esikatselu-URL:ia erikseen vaikka se olisikin saavutettavissa.

`/sitemap.xml` ja `/robots.txt` generoidaan automaattisesti buildissa.

## Deploy

Nykytila: repo `kickboxingteam/kbt-oulu-site` (GitHub), Vercel-projekti `kbt-oulu-site`
seuran tilillä, joka julkaisee automaattisesti jokaisen `master`-pushin. Domain
`kickboxingteam.com`: nimipalvelimet Vercelissä (`ns1/ns2.vercel-dns.com`),
rekisteröinti Zonerilla. Vercelin ympäristömuuttuja:

- `NEXT_PUBLIC_SCHEDULE_CSV_URL` — Google Sheetsin julkaistu CSV-URL (viikkoaikataulu)
