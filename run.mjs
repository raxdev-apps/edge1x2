import fs from 'node:fs';
import path from 'node:path';

const MODEL_VERSION = '1.0.0';
const resolveDataPath = (name) => {
  const inPublic = path.join('public', name);
  if (fs.existsSync(inPublic)) return inPublic;
  return name;
};

const cfgPath = resolveDataPath('config.json');
const dataPath = resolveDataPath('data.json');
const read = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const cfg = read(cfgPath);
const mode = process.argv[2] || 'morning';
const {
  PROPLINE_API_KEY: PK = '',
  FOOTBALL_DATA_KEY: FK = '',
  ODDS_API_KEY: OK = '',
} = process.env;

if (!FK) {
  console.log('FOOTBALL_DATA_KEY še ni nastavljen, preskakujem.');
  process.exit(0);
}
if (mode === 'morning' && !PK && !OK) {
  console.log('PROPLINE_API_KEY (ali rezervni ODDS_API_KEY) še ni nastavljen, preskakujem jutranji sken.');
  process.exit(0);
}

// Edge 1X2 model (usklajen z src/lib/edgeEngine.ts)
const MK = ['1', '2', '1X', 'X2'];
const TAGS = ['AWAY_DOMINANCE', 'HOME_FORTRESS', 'UNBEATEN_VALUE', 'OPPONENT_SLUMP'];
const num = (v) => parseFloat(v) || 0;
const ppg = (s) => [...s].reduce((t, c) => t + (c === 'W' ? 3 : c === 'D' ? 1 : 0), 0) / (s.length || 1);
const wins = (s) => [...s].filter((c) => c === 'W').length / (s.length || 1);

// Pretvori ameriške (-135, +150) ali decimalne (2.15) kvote v decimalne
function toDecimalPrice(raw) {
  const val = typeof raw === 'number' ? raw : parseFloat(String(raw ?? '').replace(',', '.'));
  if (!Number.isFinite(val)) return 0;
  if (val < -10) return +(1 + 100 / Math.abs(val)).toFixed(2);
  if (val >= 100) return +(1 + val / 100).toFixed(2);
  if (val > 1) return +val.toFixed(2);
  return 0;
}

function odds(m, k) {
  const o = m.o;
  if (num(o[k])) return num(o[k]);
  const a = num(o[k === '1X' ? '1' : '2']);
  const x = num(o.X);
  return (k === '1X' || k === 'X2') && a && x ? +(1 / (1 / a + 1 / x)).toFixed(2) : 0;
}

function calc(m, k) {
  const home = k === '1' || k === '1X';
  const dc = k.length === 2;
  const o = odds(m, k);
  const g = home ? m.h : m.a;
  const sp = home ? m.hs : m.as;
  const og = home ? m.a : m.h;
  const os = home ? m.as : m.hs;
  const diff = (0.4 * ppg(g)) / 3 + (0.6 * ppg(sp)) / 3 - (0.4 * ppg(og)) / 3 - (0.6 * ppg(os)) / 3;
  const p = Math.min(0.78, Math.max(0.25, dc ? 0.6 + 0.3 * diff : 0.36 + 0.35 * diff));
  const pb = o ? 1 / o : 0;
  const edge = (p - pb) * 100;
  const ev = (p * o - 1) * 100;
  const sc = Math.round(
    (ppg(g) / 3) * 20 +
      (g.slice(0, 3).includes('L') ? 0 : 5) +
      (num(home ? m.gh : m.ga) > 0 ? 5 : 0) +
      (ppg(sp) / 3) * 25 +
      (ppg(sp) - ppg(os) >= 0.4 ? 10 : 0) +
      (ppg(og) <= 1 ? 12 : 0) +
      (ppg(os) < 1.2 ? 8 : 0) +
      (ev >= 15 ? 15 : ev >= 10 ? 11 : ev >= 5 ? 7 : ev > 0 ? 4 : 0)
  );
  const why = [];
  if (o < 2) why.push('kvota pod 2.00');
  if (Math.max(ppg(g), ppg(sp)) < 1.83) why.push('PPG pod 1.83');
  if ([...g.slice(0, 5)].filter((c) => c === 'L').length > 1) why.push('več kot 1 poraz v zadnjih 5');
  if (edge < 3) why.push('rob pod +3 %');
  if (sc < 68) why.push('score pod 68');
  const tags = [];
  if (!home && o >= 2 && (wins(sp) >= 0.65 || ppg(sp) >= 2.1)) tags.push(TAGS[0]);
  if (k === '1' && o >= 2 && (wins(sp) >= 0.7 || ppg(sp) >= 2.2)) tags.push(TAGS[1]);
  if (dc && o >= 2 && !g.includes('L')) tags.push(TAGS[2]);
  if (!og.slice(0, 4).includes('W')) tags.push(TAGS[3]);
  const ok = !why.length;
  const R = !ok
    ? 0
    : sc >= 86
      ? 1.25 + 0.25 * Math.min(1, (sc - 86) / 14)
      : sc >= 77
        ? 1 + (0.25 * (sc - 77)) / 8
        : 0.75 + (0.25 * (sc - 68)) / 8;
  return { k, o, p, pb, edge, ev, sc, why, tags, ok, R: Math.round(R * 100) / 100 };
}

function fair(m, k) {
  let p = m.pm;
  if (!p) {
    const i = ['1', 'X', '2'].map((x) => (num(m.o[x]) ? 1 / num(m.o[x]) : 0));
    const t = i[0] + i[1] + i[2];
    if (!i.every(Boolean)) return 0;
    p = { '1': i[0] / t, X: i[1] / t, '2': i[2] / t };
  }
  return k === '1X' ? p['1'] + p.X : k === 'X2' ? p['2'] + p.X : p[k];
}

function rankCandidate(m) {
  const best = MK.map((k) => {
    const c = calc(m, k);
    const f = fair(m, k) || c.pb;
    const v = (0.4 * c.p + 0.6 * f) * c.o - 1;
    return { c, v, f };
  }).sort(
    (a, b) =>
      Number(b.c.ok) - Number(a.c.ok) ||
      b.v - a.v ||
      b.c.sc - a.c.sc
  )[0];
  return { m, best };
}

function pick(ms, max) {
  return ms
    .map((m) =>
      MK.map((k) => {
        const c = calc(m, k);
        const f = fair(m, k);
        const v = (0.4 * c.p + 0.6 * f) * c.o - 1;
        return c.ok && f && v >= 0.02 ? { m, c, v, f } : null;
      })
        .filter(Boolean)
        .sort((a, b) => b.v - a.v)[0]
    )
    .filter(Boolean)
    .sort((a, b) => b.v - a.v)
    .slice(0, max);
}

const SPORT = {
  PL: 'soccer_epl',
  ELC: 'soccer_efl_champ',
  PD: 'soccer_spain_la_liga',
  SA: 'soccer_italy_serie_a',
  BL1: 'soccer_germany_bundesliga',
  FL1: 'soccer_france_ligue_one',
  DED: 'soccer_netherlands_eredivisie',
  PPL: 'soccer_portugal_primeira_liga',
};

const sleep = (t) => new Promise((r) => setTimeout(r, t));
const get = async (u, h = {}) => {
  const r = await fetch(u, { headers: h });
  if (!r.ok) throw Error(`${r.status} ${u.split('?')[0]}`);
  return r.json();
};

const unwrapEvents = (res) => {
  if (Array.isArray(res)) return res;
  if (Array.isArray(res?.data)) return res.data;
  if (Array.isArray(res?.events)) return res.events;
  return [];
};

async function fetchOddsEvents(sportKey) {
  if (PK) {
    const hdrs = { Authorization: `Bearer ${PK}`, 'X-API-Key': PK };
    for (const url of [
      `https://api.prop-line.com/v1/sports/${sportKey}/odds?markets=h2h&oddsFormat=decimal`,
      `https://api.prop-line.com/v1/sports/${sportKey}/odds?markets=h2h`,
    ]) {
      try {
        const res = await get(url, hdrs);
        const events = unwrapEvents(res);
        if (events.length) return { events, source: 'PropLine' };
      } catch (e) {
        console.log('PropLine napaka:', sportKey, e.message);
      }
    }
  }
  if (OK) {
    try {
      const res = await get(
        `https://api.the-odds-api.com/v4/sports/${sportKey}/odds?apiKey=${OK}&regions=eu&markets=h2h&oddsFormat=decimal`
      );
      const events = unwrapEvents(res);
      if (events.length) return { events, source: 'The Odds API' };
    } catch (e) {
      console.log('Odds API napaka:', sportKey, e.message);
    }
  }
  return { events: [], source: PK ? 'PropLine' : 'The Odds API' };
}

let D = fs.existsSync(dataPath) ? read(dataPath) : {};
const maxPicks = cfg.maxPicks || 5;
const maxCandidates = cfg.maxCandidates || 10;
D = {
  start: cfg.start,
  unit: cfg.unit,
  maxPicks,
  maxCandidates,
  matches: [],
  bets: [],
  ...D,
};

// V načinu settle (urni cron) kličemo brezplačni football-data.org samo, če so odprte stave
const pendingBets = D.bets.filter((b) => b.res === 'pending' && b.fd);
if (mode === 'settle' && !pendingBets.length) {
  console.log('Ni odprtih stav za urni obračun — brez porabe API klicev.');
  process.exit(0);
}

const fd = {};
const leaguesToFetch =
  mode === 'settle'
    ? [...new Set(pendingBets.map((b) => b.lc).filter(Boolean))]
    : cfg.leagues;
const activeLeagues = leaguesToFetch.length ? leaguesToFetch : cfg.leagues;

for (let i = 0; i < activeLeagues.length; i++) {
  const c = activeLeagues[i];
  try {
    fd[c] = (
      await get(`https://api.football-data.org/v4/competitions/${c}/matches`, {
        'X-Auth-Token': FK,
      })
    ).matches;
  } catch (e) {
    console.log('football-data napaka:', c, e.message);
  }
  if (i < activeLeagues.length - 1) await sleep(6500);
}

// Brezplačni obračun rezultatov
let settledNow = 0;
const all = new Map(Object.values(fd).flat().map((m) => [m.id, m]));
for (const b of pendingBets) {
  const m = all.get(b.fd);
  if (!m) continue;
  if (['POSTPONED', 'CANCELLED', 'AWARDED'].includes(m.status)) {
    b.res = 'void';
    settledNow++;
  } else if (m.status === 'FINISHED') {
    const { home: h, away: a } = m.score.fullTime;
    if (h != null && a != null) {
      b.res = { '1': h > a, '2': a > h, '1X': h >= a, X2: a >= h }[b.k] ? 'won' : 'lost';
      b.settledMonth = new Date().toISOString().slice(0, 7);
      settledNow++;
    }
  }
}

const words = (s) =>
  String(s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .split(/[^a-z]+/)
    .filter((w) => w.length > 2 && !['afc', 'sfc', 'cfc', 'club', 'the', 'real', 'sporting'].includes(w));

const sim = (a, b) =>
  words(a).filter((x) => words(b).some((y) => x.startsWith(y) || y.startsWith(x))).length;

function form(ms, id, side) {
  const l = ms
    .filter(
      (m) =>
        m.status === 'FINISHED' &&
        (side ? m[side + 'Team'].id === id : m.homeTeam.id === id || m.awayTeam.id === id)
    )
    .sort((a, b) => b.utcDate.localeCompare(a.utcDate))
    .slice(0, 6);
  let gd = 0;
  const s = l
    .map((m) => {
      const h = m.homeTeam.id === id;
      const d = (m.score.fullTime.home - m.score.fullTime.away) * (h ? 1 : -1);
      gd += d;
      return d > 0 ? 'W' : d < 0 ? 'L' : 'D';
    })
    .join('');
  return { s, gd };
}

if (mode === 'morning') {
  const now = Date.now();
  const HORIZON_MS = 7 * 864e5;
  const NEAR_MS = 36 * 3600e3;
  const scannedMatches = [];
  let usedSource = PK ? 'PropLine' : 'The Odds API';
  const diag = { fixtures: 0, oddsEvents: 0, noMatch: 0, noBooks: 0, shortForm: 0 };

  for (const c of cfg.leagues) {
    if (!fd[c] || !SPORT[c]) continue;
    const next = fd[c]
      .filter((m) => {
        const t = Date.parse(m.utcDate);
        return t > now && t < now + HORIZON_MS;
      })
      .sort((a, b) => Date.parse(a.utcDate) - Date.parse(b.utcDate));
    diag.fixtures += next.length;
    if (!next.length) continue;

    const { events: ev, source } = await fetchOddsEvents(SPORT[c]);
    if (source) usedSource = source;
    diag.oddsEvents += ev.length;
    if (!ev.length) {
      console.log('Brez dogodkov kvot za ligo:', c, SPORT[c]);
      continue;
    }

    for (const m of next) {
      const e = ev
        .filter((evItem) => Math.abs(Date.parse(evItem.commence_time) - Date.parse(m.utcDate)) < 24 * 3600e3)
        .map((evItem) => ({
          e: evItem,
          n: Math.min(sim(evItem.home_team, m.homeTeam.name), sim(evItem.away_team, m.awayTeam.name)),
        }))
        .sort((a, b) => b.n - a.n)[0];
      if (!e || !e.n) {
        diag.noMatch++;
        console.log('Brez ujemanja kvot:', m.homeTeam.name, 'vs', m.awayTeam.name);
        continue;
      }

      const sum = { '1': 0, X: 0, '2': 0 };
      const rawBooks = { '1': [], '2': [], '1X': [], X2: [] };
      const seenBook = new Set();
      let n = 0;

      for (const bk of e.e.bookmakers || []) {
        const o = bk.markets?.find((x) => x.key === 'h2h')?.outcomes;
        if (!o || o.length < 3) continue;
        const pickOut = (names, teamRef) => {
          const exact = o.find((x) => names.includes(x.name));
          if (exact) return toDecimalPrice(exact.decimal ?? exact.price);
          if (teamRef) {
            const fuzzy = o.find((x) => sim(x.name, teamRef) > 0);
            if (fuzzy) return toDecimalPrice(fuzzy.decimal ?? fuzzy.price);
          }
          return 0;
        };
        const v = [
          pickOut([e.e.home_team, m.homeTeam.name, m.homeTeam.shortName], e.e.home_team),
          pickOut(['Draw', 'Tie', 'X', 'Remi'], null),
          pickOut([e.e.away_team, m.awayTeam.name, m.awayTeam.shortName], e.e.away_team),
        ];
        if (!v.every((x) => x > 1)) continue;
        const bName = (bk.title || bk.key || 'Bookmaker').trim();
        if (seenBook.has(bName)) continue;
        seenBook.add(bName);

        const tot = v.reduce((s, x) => s + 1 / x, 0);
        ['1', 'X', '2'].forEach((k, i) => {
          sum[k] += 1 / v[i] / tot;
        });
        rawBooks['1'].push({ b: bName, o: v[0] });
        rawBooks['2'].push({ b: bName, o: v[2] });
        rawBooks['1X'].push({ b: bName, o: +(1 / (1 / v[0] + 1 / v[1])).toFixed(2) });
        rawBooks['X2'].push({ b: bName, o: +(1 / (1 / v[2] + 1 / v[1])).toFixed(2) });
        n++;
      }
      if (n < 1) {
        diag.noBooks++;
        continue;
      }

      const books = {};
      const best = { '1': 0, X: 0, '2': 0, '1X': '', X2: '' };
      for (const k of MK) {
        const sorted = rawBooks[k].sort((a, b) => b.o - a.o);
        const mid = sorted[Math.floor(sorted.length / 2)]?.o || 0;
        const flagged = sorted.map((row) =>
          sorted.length >= 3 && mid > 0 && row.o > mid * 1.25 ? { ...row, sus: true } : row
        );
        books[k] = flagged.slice(0, 10);
        const topValid = flagged.find((x) => !x.sus) || flagged[0];
        if (topValid) best[k] = topValid.o;
      }
      best.X = +(1 / (sum.X / n)).toFixed(2);

      const h = m.homeTeam.id;
      const a = m.awayTeam.id;
      const F = [form(fd[c], h), form(fd[c], h, 'home'), form(fd[c], a), form(fd[c], a, 'away')];
      if (F.some((f) => f.s.length < 4)) {
        diag.shortForm++;
        continue;
      }

      scannedMatches.push({
        id: 'f' + m.id,
        fd: m.id,
        lc: c,
        lg: m.competition.name,
        home: m.homeTeam.shortName || m.homeTeam.name,
        away: m.awayTeam.shortName || m.awayTeam.name,
        t: m.utcDate,
        h: F[0].s,
        hs: F[1].s,
        a: F[2].s,
        as: F[3].s,
        gh: F[0].gd,
        ga: F[2].gd,
        o: best,
        pm: { '1': sum['1'] / n, X: sum.X / n, '2': sum['2'] / n },
        books,
        oddsAt: new Date().toISOString(),
      });
    }
  }

  console.log('Diagnostika:', JSON.stringify(diag), 'ujetih:', scannedMatches.length);

  // Omejimo kandidate na največ 10 najboljših (prednost najbližjim 48h in kvalificiranim)
  const limitedCandidates = scannedMatches
    .map(rankCandidate)
    .sort(
      (a, b) =>
        Number(b.best.c.ok) - Number(a.best.c.ok) ||
        Number(Date.parse(b.m.t) < now + 48 * 3600e3) - Number(Date.parse(a.m.t) < now + 48 * 3600e3) ||
        b.best.v - a.best.v ||
        b.best.c.sc - a.best.c.sc ||
        Date.parse(a.m.t) - Date.parse(b.m.t)
    )
    .slice(0, maxCandidates)
    .map((x) => x.m);

  D.matches = limitedCandidates;
  D.maxPicks = maxPicks;
  D.maxCandidates = maxCandidates;
  D.oddsSource = usedSource;

  const day = new Date().toISOString().slice(0, 10);
  const profit = D.bets.reduce(
    (s, b) => s + b.R * b.ur * (b.res === 'won' ? b.odds - 1 : b.res === 'lost' ? -1 : 0),
    0
  );
  const left = maxPicks - D.bets.filter((b) => b.at.startsWith(day)).length;
  const fresh = limitedCandidates.filter(
    (m) => Date.parse(m.t) <= now + NEAR_MS && !D.bets.some((b) => b.fd === m.fd)
  );
  for (const { m, c, v, f } of pick(fresh, Math.max(0, left))) {
    const bestBook = m.books?.[c.k]?.find((x) => !x.sus)?.b;
    D.bets.unshift({
      id: `b-${m.fd}-${c.k}`,
      mid: m.id,
      fd: m.fd,
      lc: m.lc,
      lg: m.lg,
      name: m.home + ' : ' + m.away,
      k: c.k,
      odds: c.o,
      R: c.R,
      ur: (D.start + profit) * (D.unit / 100),
      ...(bestBook ? { bk: bestBook } : {}),
      tags: c.tags,
      res: 'pending',
      at: new Date().toISOString(),
      p: +c.p.toFixed(4),
      pm: +f.toFixed(4),
      evModel: +c.ev.toFixed(2),
      evAdj: +v.toFixed(4),
      edge: +c.edge.toFixed(2),
      sc: c.sc,
      modelVersion: MODEL_VERSION,
    });
  }
}

if (mode === 'morning' || settledNow > 0 || !D.updated) {
  D.updated = new Date().toISOString();
  fs.writeFileSync(dataPath, JSON.stringify(D, null, 2));
}
console.log(
  mode,
  'vir kvot:',
  D.oddsSource || (PK ? 'PropLine' : 'The Odds API'),
  'kandidatov:',
  D.matches.length,
  'obračunanih zdaj:',
  settledNow,
  'vseh stav:',
  D.bets.length
);
