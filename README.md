# Vampe Collective — sito

Sito statico di Vampe Collective, costruito con [Astro](https://astro.build) e pubblicato su GitHub Pages.

- Online: <https://vampecollective.github.io/>
- Stack: Astro (output statico), CSS vanilla con custom properties, font self-hosted, nessun servizio di terze parti.

## Requisiti

- Node.js nella versione indicata in [`.nvmrc`](.nvmrc) (LTS corrente). Con nvm: `nvm use`.
- npm (incluso in Node).

## Sviluppo locale

```sh
npm install        # una volta sola, o dopo aver cambiato le dipendenze
npm run dev        # server locale su http://localhost:4321 con ricarica automatica
```

## Build

```sh
npm run build      # genera il sito statico in dist/
npm run preview    # serve dist/ in locale, per controllare la build finale
```

## Controlli prima di pubblicare

```sh
npm run check         # type-check di TypeScript e dei componenti Astro
npm run build
npm run check:terms   # cerca i termini vietati in dist/ e nei file del repository
```

`check:terms` legge i termini da un file locale `.forbidden-terms` (uno per riga, escluso da git) oppure dalla variabile d'ambiente `FORBIDDEN_TERMS` (separati da virgole). I termini non sono mai scritti nel repository. Se trova qualcosa, indica file e riga ed esce con errore.

## Topografia

Le curve di livello (hero e fascia del footer) sono SVG generati da [`scripts/generate-topo.mjs`](scripts/generate-topo.mjs) con rumore simplex a seme fisso: ogni esecuzione dà lo stesso risultato. Lo script gira da solo prima di ogni build (`prebuild`); per rigenerarle a mano:

```sh
npm run topo       # scrive src/assets/topo/hero.svg e strip.svg
```

Per cambiare la forma del territorio si modificano `SEED`, i solchi vallivi (`valleys`) o la funzione `elevation()` nello script. I colori non sono negli SVG ma nei token (`--line`, `--flame-edge`).

## Struttura

| Percorso | Contenuto |
|---|---|
| `src/config.ts` | `SITE_URL` (dominio canonico) e flag delle funzionalità (`FEATURES`) |
| `src/data/*.json` | Testi e dati del sito: si modificano senza toccare i componenti |
| `src/components/` | Componenti Astro (header, footer, sezioni, schede) |
| `src/layouts/BaseLayout.astro` | Head, meta, header e footer comuni a tutte le pagine |
| `src/styles/tokens.css` | Design tokens: colori, tipografia, spazi, movimento |
| `src/content/journal/` | Post del Journal in Markdown |
| `scripts/` | Script di build (generazione della topografia) |
| `.github/workflows/deploy.yml` | Build e deploy automatici su GitHub Pages |

## Deploy

Ogni push su `main` avvia il workflow [`deploy.yml`](.github/workflows/deploy.yml): build con `withastro/action`, poi pubblicazione su GitHub Pages. Si può lanciare anche a mano dalla scheda **Actions** (*Run workflow*).

### Prima configurazione (una volta sola)

1. Il repository si chiama `vampecollective.github.io`, è nell'account `vampecollective` ed è **pubblico**.
2. Su GitHub, in **Settings → Pages → Build and deployment → Source**, scegliere **GitHub Actions**.
3. Fare un push su `main` (o lanciare il workflow a mano). Il sito va online su <https://vampecollective.github.io/>.

## Dominio personalizzato

Il sito parte senza dominio personalizzato. Quando il dominio è deciso:

1. **Verificare il dominio** su GitHub (impostazioni dell'account o dell'organizzazione → *Pages* → *Add a domain*), così nessun altro può usarlo con il proprio repository.
2. Nei DNS del dominio:
   - dominio principale (apex), record `A` verso:
     `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`
   - e record `AAAA` verso:
     `2606:50c0:8000::153`, `2606:50c0:8001::153`, `2606:50c0:8002::153`, `2606:50c0:8003::153`
   - sottodominio `www`, record `CNAME` verso `vampecollective.github.io`.
3. Creare il file `public/CNAME` con il solo nome del dominio, per esempio:
   ```
   example.com
   ```
4. In `src/config.ts` aggiornare `SITE_URL` con il nuovo dominio (`https://example.com`). Sitemap, `robots.txt`, URL canonici e Open Graph si aggiornano da soli. `base` resta `/`.
5. Fare push su `main`. In **Settings → Pages** il dominio compare come *Custom domain*.
6. Dopo la propagazione dei DNS (da qualche minuto a 24 ore), attivare **Enforce HTTPS** in **Settings → Pages**.

Per cambiare dominio in futuro si ripetono i passi 1–6 con il nuovo nome. Per tornare a `vampecollective.github.io` si cancella `public/CNAME` e si rimette `SITE_URL = 'https://vampecollective.github.io'`.

## Journal (blog)

Il Journal è già predisposto ma è **spento**: con il flag spento la build non contiene nessuna pagina `/journal` e la voce non compare nella navigazione.

### Aggiungere un post

Creare un file Markdown in `src/content/journal/`, per esempio `src/content/journal/first-ride.md`. Il nome del file diventa l'indirizzo del post (`/journal/first-ride/`).

```md
---
title: First ride
date: 2026-12-04
summary: One or two sentences shown in the Journal index.
tags: [training]
draft: false
---

Text of the post, in Markdown.
```

| Campo | Obbligatorio | Note |
|---|---|---|
| `title` | sì | Titolo del post |
| `date` | sì | Data di pubblicazione, `AAAA-MM-GG` |
| `summary` | sì | Breve sommario per l'indice e i meta |
| `tags` | no | Lista di etichette, vuota se omessa |
| `draft` | no | Con `true` il post non viene pubblicato. Predefinito `false` |

### Attivare il Journal

1. Aggiungere almeno un post non in bozza (vedi sopra).
2. In `src/config.ts` impostare `FEATURES.journal = true`.
3. Fare push su `main`.

Compaiono automaticamente la voce `Journal` nell'header e nel footer, l'indice `/journal/`, una pagina per ogni post, il feed RSS (`/journal/rss.xml`) e le voci nella sitemap. Non serve modificare nient'altro.

Finché la cartella `src/content/journal/` non contiene post, la build mostra l'avviso `No files found matching "**/*.md"`: è atteso e non blocca nulla.

Il titolo e la descrizione del Journal sono in `src/data/site.json` (`journal`).

## Privacy

Il sito non usa cookie, analytics né risorse di terze parti (font inclusi, che sono serviti dal sito stesso). Per questo non serve un banner cookie.
