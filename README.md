# Edge 1X2

Statistični skener tekem za trge **1, 2, 1X in X2**, primerjalnik **Top 10 stavnic** za vsak trg, analizator forme W/D/L, dnevnik stav z mesečnim 1R rebalansom in sledenjem za kalibracijo modela.

## Arhitektura virov (100 % brezplačni sloji)

- **Forma, priprava tekem in rezultati (0 €):** [football-data.org](https://www.football-data.org/) – brezplačni API ključ za zadnjih 6 tekem (doma/gostje, gol razlika) in **urni brezplačni obračun rezultatov**.
- **Kvote in 10 najboljših stavnic (0 €):** [PropLine](https://prop-line.com/) – brezplačni API ključ (**1.000 zahtevkov na dan** brez kreditne kartice) prinese do **10 različnih stavnic z najvišjimi kvotami** za vsakega kandidata in vsako stavo, z zaznavo sumljivo odstopajočih cen.
- **Rezerva (neobvezno):** `ODDS_API_KEY` (The Odds API) se uporabi le, če `PROPLINE_API_KEY` ni nastavljen ali začasno ne vrne dogodkov.
- **Omejitve:** največ **10 kandidatov na dan** (`maxCandidates: 10`), največ **5 samodejnih dnevnih stav** (`maxPicks: 5`) ter do **10 stavnic** na trg.

## Povezava in testiranje korak za korak

1. **Pridobi brezplačne API ključe:**
   - Na [prop-line.com](https://prop-line.com/) ustvari račun z e-pošto in kopiraj svoj `PROPLINE_API_KEY` (1.000 klicev/dan brezplačno).
   - Na [football-data.org](https://www.football-data.org/client/register) registriraj brezplačen API ključ `FOOTBALL_DATA_KEY`.
2. **Naloži na GitHub:**
   - Ustvari repozitorij na GitHubu (veja `main`) in vanj naloži projekt (vključno z mapo `.github/workflows/edge.yml`).
3. **Nastavi GitHub Pages in dovoljenja:**
   - **Settings → Pages → Source:** izberi **GitHub Actions**.
   - **Settings → Actions → General → Workflow permissions:** izberi **Read and write permissions** (da bot lahko zapiše `public/data.json`).
4. **Dodaj ključe v GitHub Secrets:**
   - Odpri **Settings → Secrets and variables → Actions** in dodaj:
     - `PROPLINE_API_KEY`
     - `FOOTBALL_DATA_KEY`
     - *(neobvezno)* `ODDS_API_KEY`
5. **Prvi ročni test (`morning`):**
   - Odpri **Actions → Edge 1X2 → Run workflow**, izberi `morning` in poženi.
   - Preveri log zagona: izpisati mora `vir kvot: PropLine kandidatov: <= 10`, posodobiti `public/data.json` in objaviti spletno stran na GitHub Pages.
6. **Test urnega obračuna (`settle`):**
   - Ko je vsaj ena stava v `pending` in se tekma konča, lahko ročno poženeš `settle` (ali počakaš na samodejni urni cron ob `:15`). Če ni odprtih stav, se skript takoj zaključi brez porabe API klicev.

## Urnik samodejnih zagonov (UTC)

- `06:00 UTC` (`morning`): brezplačna priprava tekem (`football-data.org`) + kvote **PropLine** (Top 10 stavnic, največ 10 kandidatov na dan, do 5 dnevnih stav) + obračun končanih tekem.
- `Vsako uro ob :15` (`15 * * * *`, `settle`): **brezplačni urni obračun** odprtih stav prek `football-data.org` (brez kakršne koli porabe PropLine kreditov).

Nastavitve bankrolla, deleža 1R, omejitev (`maxPicks: 5`, `maxCandidates: 10`) in lig so v `public/config.json`.

> Stave so na papirju. Samo za polnoletne (18+). Model ne zagotavlja dobička.
