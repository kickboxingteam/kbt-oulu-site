# Ylläpito-ohje — kickboxingteam.com

Tämä ohje on sille, joka päivittää seuran sivuja: kuka tahansa, jolla on pääsy alla
lueteltuihin palveluihin, tai Claude. Lue tämä ennen kuin muutat mitään.
Teknisemmät yksityiskohdat ovat [README.md](README.md):ssä.

## Mikä on missä

| Asia | Missä | Miten muutos näkyy sivulla |
| --- | --- | --- |
| Viikkoaikataulu (vakiotreenit) | Google Sheet, jonka välilehti on **treeniaikataulu** | Itsestään ~10 minuutissa |
| Peruskurssit eli pekut | `content/peruskurssit.json` (tässä repossa) | Julkaisu (ks. alla) |
| Tekstit, hinnat, ajankohtaista, lehdistö, lajit, valmentajat | `content/site.json` | Julkaisu |
| Kuvat | `public/images/` | Julkaisu |
| Lähdekoodi | GitHub: `kickboxingteam/kbt-oulu-site` | — |
| Julkaisu | Vercel: seuran tili, projekti `kbt-oulu-site` | Julkaisee automaattisesti `master`-haarasta |
| Domain | `kickboxingteam.com`, DNS Vercelissä, rekisteröinti Zonerilla | — |

Tunnuksia ei säilytetä tässä repossa.

## 1. Viikkoaikataulu — Google Sheet

Sivu lukee Sheetin **ensimmäiseltä välilehdeltä** sarakkeet A–D:

| Päivä | Aika alkaa | Aika loppuu | Laji |
| --- | --- | --- | --- |
| Maanantai | 17:00 | 18:00 | Matto - puku |

- **Päivä** kirjoitetaan kokonaan: Maanantai, Tiistai … Sunnuntai. Rivit, joilla on muu
  päivän nimi tai lyhenne (Ma, Ti), eivät näy sivulla. Taulukon alle voi siksi kirjoittaa
  vapaasti muistiinpanoja.
- **Ajat** muodossa `17:00`.
- Rivien järjestyksellä ei ole väliä, sillä sivu järjestää treenit ajan mukaan.
- Poistettu rivi katoaa sivulta, lisätty ilmestyy. Muutos näkyy noin 10 minuutissa.
- Älä poista otsikkoriviä äläkä siirrä sarakkeita.

**Älä poista Sheetiä äläkä korvaa sitä uudella tiedostolla.** Sivu lukee juuri tämän Sheetin
julkaisulinkkiä. Jos sisällön haluaa vaihtaa kerralla, käytä nykyisessä Sheetissä
*Tiedosto → Tuo → Korvaa nykyinen taulukko*. Silloin linkki säilyy.

Jos Sheet on silti pakko vaihtaa uuteen:

1. Uudessa Sheetissä valitse *Tiedosto → Jaa → Julkaise verkkoon → koko dokumentti → CSV → Julkaise*
   ja kopioi linkki.
2. Avaa Vercel → projekti `kbt-oulu-site` → *Settings → Environment Variables* ja vaihda
   `NEXT_PUBLIC_SCHEDULE_CSV_URL`-muuttujan arvoksi uusi linkki.
3. Valitse Vercelissä *Deployments → uusin → Redeploy*.
4. Jos teet muutoksia omalla koneella, päivitä sama linkki myös `.env.local`-tiedostoon.

**Toimiiko yhteys?** Viikkoaikataulun alla pitää lukea "lähde: Google Sheets". Jos siinä
lukee muuta, sivu ei saa Sheetiä luettua ja näyttää vanhan varmuuskopion
(`content/schedule-fallback.json`). Syy on silloin yleensä poistettu tai julkaisematon Sheet.

## 2. Peruskurssit (pekut) — `content/peruskurssit.json`

Pekut eivät ole Sheetissä. Ne kestävät vain osan vuotta, ja niillä on aloituspäivä.
Tiedostossa olevat kurssit näkyvät sivulla kolmessa paikassa: Peruskurssit-osion kortit,
viikkoaikataulun "Laji - peruskurssi, alkaen pp.kk." -rivit ja lajikorttien
"Peruskurssi: pp.kk.vvvv" -rivi.

```json
{
  "kurssit": [
    {
      "laji": "MMA",
      "aloitus": "13.1.2027",
      "ajat": [
        { "paiva": "Maanantai", "alkaa": "20:00", "loppuu": "21:30" },
        { "paiva": "Keskiviikko", "alkaa": "19:30", "loppuu": "21:00" }
      ]
    }
  ]
}
```

- **laji** samalla nimellä kuin Lajit-osiossa: `MMA`, `Potkunyrkkeily` (KB), `BJJ`,
  `Lukkopaini` (SW). Muuten lajikortti ei löydä aloituspäivää.
- **aloitus** muodossa `pp.kk.vvvv`. Sivu laskee viikonpäivän itse.
- **paiva** kokonaan (Maanantai …), ajat muodossa `20:00`.
- Väärin kirjoitettu päivä tai aika kaataa julkaisun tarkoituksella. Vanha versio jää
  silloin sivulle, eikä rikkinäinen aikataulu päädy näkyviin. Virheilmoitus näkyy Vercelin
  *Deployments*-sivulla.

### Vakiotreenit pekujen aikana — `vakiomuutokset`

Pekujen ajaksi vakiotreeneistä jää pois se osa, jonka peku vie: kokonaan pekun alle jäävä
treeni poistuu, ja osittain päällekkäinen lyhenee tai alkaa myöhemmin. Kevään 2027 pekujen
aikana:
- ma Pysty ja ti Pysty – ylemmät loppuvat klo 20, kun peku alkaa
- pe nogi-tekniikka 18–19 jää pois
- pe nogi-sparri on 19.30–20, kun peku loppuu

Näitä **ei muuteta Sheetiin**, koska Sheet on ympärivuotinen aikataulu. Muutokset merkitään
samaan tiedostoon:

```json
"vakiomuutokset": [
  { "paiva": "Maanantai", "alkaa": "19:00", "laji": "Pysty", "uusiLoppu": "20:00" },
  { "paiva": "Perjantai", "alkaa": "18:00", "laji": "Matto - nogi, tekniikka", "poistuu": true },
  { "paiva": "Perjantai", "alkaa": "19:00", "laji": "Matto - nogi, sparri", "uusiAlku": "19:30" }
]
```

- Rivi tunnistetaan Sheetin **päivästä, alkamisajasta ja lajista**, joten kirjoita ne
  samoin kuin Sheetissä.
- `"poistuu": true` piilottaa treenin. `"uusiAlku"` ja `"uusiLoppu"` (`"hh:mm"`) vaihtavat
  alkamis- tai loppumisajan.
- Muutokset tulevat voimaan **aikaisimpana pekujen aloituspäivänä** automaattisesti.
  Sitä ennen poistuvissa treeneissä näkyy merkintä "pp.kk. asti" (viimeinen kerta).
- Syksyn 2026 pekujen aikana Sheetiä muutettiin käsin samalla tavalla: ma ja ti pysty
  19–20 ja pe nogi-sparri pois.

**Kun pekut loppuvat**, tyhjennä molemmat listat: `"kurssit": []` ja
`"vakiomuutokset": []`. Pekut katoavat kaikista kolmesta paikasta, ja vakiotreenit palaavat
Sheetin mukaisiksi.

Pekujen alkaessa tehdään yleensä myös ajankohtaista-postaus (ks. seuraava kohta).

## 3. Tekstit ja ajankohtaista — `content/site.json`

Kaikki sivun tekstit ovat tässä yhdessä tiedostossa. Osioiden kuvaus on README:ssä.

**Ajankohtaista** (`ajankohtaista`-lista):

- Uusin postaus lisätään listan **alkuun**.
- `date` on aina **julkaisupäivä** eli päivä, jona postaus lisätään. Se ei ole tapahtuman
  päivä. Tapahtuman päivä kirjoitetaan otsikkoon tai tekstiin.
- `url` avautuu klikattaessa, esimerkiksi Instagram-postaus. `image` on valinnainen pikkukuva.

## 4. Kuvat

- Lajigallerioiden kuvat ovat kansiossa `public/images/photos/`, ja niihin viitataan
  `site.json`:ssa lajin `images`-listassa.
- Alkuperäiset isot kuvat pidetään `kuvia/`-kansiossa. Kansio ei ole repossa, vaan vain
  ylläpitäjän koneella.
- Pienennä kuvat ennen lisäämistä (leveys 2000 px, JPEG-laatu 80). Mallina käyvät
  `scripts/resize-bjj-photos.mjs` ja `scripts/resize-kb-photos.mjs`.
- Logo, hero-kuva ja jakokuva: ks. README.

## 5. Julkaisu

Kaikki muutokset repon tiedostoihin (kohdat 2–4) julkaistaan näin:

1. Tee muutos ja tarkista se omalla koneella komennolla `npm run dev`
   (avaa http://localhost:3000).
2. Varmista, että `npm run build` menee läpi.
3. Tee commit ja push `master`-haaraan.
4. Vercel julkaisee muutoksen noin minuutissa. Tarkista lopuksi kickboxingteam.com.

Omalle koneelle tarvitaan Node.js, `npm install` ja `.env.local`-tiedosto. Mallina on
`.env.example`, ja oikea `NEXT_PUBLIC_SCHEDULE_CSV_URL`-arvo löytyy Vercelin
ympäristömuuttujista.

## 6. Clauden kanssa

Avaa Claude Code tämän repon kansiossa. Repon `CLAUDE.md` ohjaa Clauden lukemaan tämän
ohjeen. Kerro sen jälkeen, mitä muutetaan, esimerkiksi:

> Kevään pekut: MMA ma 20–21.30 ja ke 19.30–21, KB ti ja to 20–21.30, alkaa 13.1.

Claude päivittää tiedostot, testaa sivun esikatselussa ja kysyy luvan ennen julkaisua.
Viikkoaikataulun Sheetiä muokkaat itse, ellei Claudella ole pääsyä siihen.
