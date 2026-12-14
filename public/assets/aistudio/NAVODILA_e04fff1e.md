# Edge 1X2: navodila za nadaljevanje
Priloženo v novem chatu: ta datoteka, `edge-1x2-github.zip` in zip aplikacije GoalCompound (vzor za dizajn). Pogovor v slovenščini.

## Stanje (14. 12. 2026)
- `index.html`: skener, analizator, dnevnik, »Današnji izbor«. Brez `data.json` kaže demo.
- `run.mjs`: kvote (The Odds API, h2h, regija eu), forma in rezultati (football-data.org), izbor in obračun. Model bere neposredno iz `index.html` (del med `const ppg=` in `function stats(`), zato teh oznak ne spreminjaj.
- `.github/workflows/edge.yml`: 6.00 UTC izbor, 23.30 UTC obračun, objava na GitHub Pages.
- `config.json`: bankroll 1000, 1R = 1 %, največ 5 stav, 8 lig.
- Preverjena je le sintaksa. Z API-ji še ni teklo.

## Pravila izbora
Kvota >= 2.00, filtri forme, rob >= 3 %, Edge Score >= 68. Nato 40 % model + 60 % povprečje trga mora dati EV >= +2 %. Ena stava na tekmo. Podatkov o javnih stavah ni (povprečje trga je le nadomestilo).

## Naslednji koraki
1. Grafična nadgradnja: enak slog in postavitev kot GoalCompound, le z oranžno barvno shemo. Logika ostane enaka.
2. Pred testom v vsako stavo v `data.json` shraniti še verjetnost modela, verjetnost trga, prilagojen EV, score in različico modela, da bo mogoča kalibracija.
3. GitHub repozitorij, Pages (Source: GitHub Actions), secrets `ODDS_API_KEY` in `FOOTBALL_DATA_KEY`.
4. Ročni zagon in pregled izpisa: napake, »Brez kvot« (ujemanje imen ekip), pravilnost obračuna na nekaj tekmah.
5. Test na papirju nekaj mesecev. Med testom pravil ne spreminjati; če se, povečati različico modela.

## Odprto
- Ključ The Odds API: isti kot GoalCompound (skupaj 500 kreditov) ali drug račun. Glede drugega računa vprašati team@the-odds-api.com.
- `1X`/`X2` sta izračunani kvoti (dve ločeni stavi), ne ponudba stavnice.
- Model ni kalibriran. Presojati po več sto stavah: ROI, zadetost proti napovedani verjetnosti.
