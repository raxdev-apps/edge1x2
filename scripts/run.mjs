import fs from 'node:fs';
import path from 'node:path';

const MODEL_VERSION = '2.9.0';
const TRACK_MIN_SCORE = 68; // spremljajo se samo tekme z zahtevanim Score (enako kot prag za igro)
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
} = process.env;

if (!FK) {
  console.log('FOOTBALL_DATA_KEY še ni nastavljen, preskakujem.');
  process.exit(0);
}
if (mode === 'morning' && !PK) {
  console.log('PROPLINE_API_KEY še ni nastavljen, preskakujem jutranji sken.');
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
  // Fiksni vložek: vsaka kvalificirana stava je 1R (od v2.12.0).
  const R = ok ? 1 : 0;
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

const ESPN_LEAGUE = {
  PL: 'eng.1',
  ELC: 'eng.2',
  PD: 'esp.1',
  SA: 'ita.1',
  BL1: 'ger.1',
  FL1: 'fra.1',
  DED: 'ned.1',
  PPL: 'por.1',
};

const sleep = (t) => new Promise((r) => setTimeout(r, t));
const get = async (u, h = {}, timeoutMs = 12000) => {
  const r = await fetch(u, { headers: h, signal: AbortSignal.timeout(timeoutMs) });
  if (!r.ok) throw Error(`${r.status} ${u.split('?')[0]}`);
  return r.json();
};

const unwrapEvents = (res) => {
  if (Array.isArray(res)) return res;
  if (Array.isArray(res?.data)) return res.data;
  if (Array.isArray(res?.events)) return res.events;
  return [];
};

// Filter izključno za evropske in britanske (EU/UK) stavnice — izloči ameriške/Vegas/AU stavnice
const BLOCKED_US_AU_BOOKS = [
  'betmgm', 'mgm', 'vegas', 'draftkings', 'fanduel', 'caesars', 'betrivers', 'pointsbet',
  'bovada', 'betus', 'mybookie', 'betonline', 'lowvig', 'wynnbet', 'barstool', 'espnbet',
  'hardrock', 'fliff', 'fanatics', 'superbook', 'circa', 'betanysports', 'sugarhouse',
  'foxbet', 'twinspires', 'sisportsbook', 'ballybet', 'playup', 'sportsbet', 'tab', 'neds',
  'bluebet', 'topsport', 'boom', 'playr', 'underdog', 'prizepicks', 'kalshi', 'polymarket',
  'novig', 'prophetx', 'rebet', 'thrillzz', 'betparx', 'betfred_us', 'tipico_us',
  'unibet_us', 'williamhill_us', 'bet365_us', 'betway_us', 'ladbrokes_au', 'unibet_au',
  'betfair_ex_au', 'pointsbetau', 'betr', 'dabble', 'bookmaker_eu_us', 'heritage', 'gtbets',
];

const ALLOWED_EU_UK_BOOKS = [
  'pinnacle', 'bet365', 'williamhill', 'unibet', 'betfair', 'marathonbet', '1xbet', 'onexbet',
  'betsson', 'nordicbet', 'bwin', '888sport', 'sport888', 'tipico', 'betclic', 'winamax',
  'coolbet', 'matchbook', 'smarkets', 'paddypower', 'skybet', 'coral', 'ladbrokes', 'betway',
  'betvictor', 'boylesports', 'virginbet', 'livescorebet', 'casumo', 'leovegas', 'grosvenor',
  'kwiff', 'netbet', 'parimatch', 'betfred', 'betuk', 'mrgreen', 'betano', 'superbet',
  'admiral', 'fortuna', 'tipsport', 'efbet', 'favbet', '22bet', 'melbet', 'codere', 'sisal',
  'snai', 'eurobet', 'goldbet', 'lottomatica', 'pmu', 'fdj', 'parionssport', 'zebet',
  'interwetten', 'stoiximan', 'novibet', 'mozzart', 'meridianbet', 'maxbet', 'betathome',
  'sportium', 'luckia', 'kirolbet', 'versus', 'suprabets', 'expekt', 'betsafe', 'rizk',
  'comeon', 'paf', 'veikkaus', 'svenskaspel', 'atg', 'norsktipping', 'danskespil', 'toto',
  'hollandcasino', 'circus', 'betcity', 'starsports', 'tote', 'spreadex', 'quinnbet',
  'midnite', 'akbets', 'fitzdares', 'sbk', '10bet', 'dafabet', 'vbet', 'tonybet', 'ivibet',
  'rabona', 'fezbet', 'sportaza', 'powbet', 'wazamba', 'mystake', 'stake', 'cloudbet',
  'betwinner', 'linebet', 'megapari', 'mostbet', 'sportingbet', 'betonline_eu', 'bet99',
  'betnacional', 'betsson_eu', 'unibet_nl', 'unibet_se', 'unibet_fr', 'unibet_it', 'unibet_uk',
  'unibet_eu', 'winamax_fr', 'winamax_de', 'betclic_fr', 'betfair_ex_eu', 'betfair_ex_uk',
  'betfair_sb_uk', 'williamhill_uk', 'tipico_de', 'paddypower_uk',
];

function isAllowedEuUkBookmaker(bk) {
  const rawKey = String(bk?.key || '').toLowerCase().trim();
  const rawTitle = String(bk?.title || '').toLowerCase().trim();
  const normKey = rawKey.replace(/[^a-z0-9]/g, '');
  const normTitle = rawTitle.replace(/[^a-z0-9]/g, '');
  const region = String(bk?.region || bk?.country || '').toLowerCase().trim();

  if (region && !['eu', 'uk', 'gb', 'europe'].includes(region)) return false;
  if (rawKey.endsWith('_us') || rawKey.endsWith('_au') || rawTitle.includes('(us)') || rawTitle.includes('(au)')) {
    return false;
  }
  for (const bad of BLOCKED_US_AU_BOOKS) {
    const nb = bad.replace(/[^a-z0-9]/g, '');
    if (rawKey === bad || normKey === nb || normKey.includes(nb) || normTitle.includes(nb)) {
      return false;
    }
  }
  if (region && ['eu', 'uk', 'gb', 'europe'].includes(region)) return true;
  return ALLOWED_EU_UK_BOOKS.some((ok) => {
    const nk = ok.replace(/[^a-z0-9]/g, '');
    return rawKey === ok || normKey === nk || normKey.startsWith(nk) || normTitle.includes(nk);
  });
}

async function fetchOddsEvents(sportKey) {
  if (!PK) return { events: [], source: 'PropLine (EU)' };
  const hdrs = { Authorization: `Bearer ${PK}`, 'X-API-Key': PK };
  const primaryUrl = `https://api.prop-line.com/v1/sports/${sportKey}/odds?regions=eu&markets=h2h&oddsFormat=decimal`;
  try {
    const res = await get(primaryUrl, hdrs);
    return { events: unwrapEvents(res), source: 'PropLine (EU)' };
  } catch (e) {
    const msg = String(e?.message || '');
    console.log('PropLine napaka:', sportKey, msg);
    // Fallback samo če API zavrne parameter regions=eu (400/422), sicer ne trošimo dodatnih klicev
    if (msg.startsWith('400 ') || msg.startsWith('422 ')) {
      try {
        const res = await get(
          `https://api.prop-line.com/v1/sports/${sportKey}/odds?markets=h2h&oddsFormat=decimal`,
          hdrs
        );
        return { events: unwrapEvents(res), source: 'PropLine (EU)' };
      } catch (e2) {
        console.log('PropLine fallback napaka:', sportKey, e2.message);
      }
    }
  }
  return { events: [], source: 'PropLine (EU)' };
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
const settledResults = [];
const all = new Map(Object.values(fd).flat().map((m) => [m.id, m]));
for (const b of pendingBets) {
  const m = all.get(b.fd);
  if (!m) continue;
  const parts = String(b.name || '').split(' : ');
  const home = parts[0] || b.name || '';
  const away = parts[1] || '';
  if (['POSTPONED', 'CANCELLED', 'AWARDED'].includes(m.status)) {
    b.res = 'void';
    settledNow++;
    settledResults.push({
      id: b.id,
      fd: b.fd,
      home,
      away,
      lg: b.lg,
      k: b.k,
      result: 'void',
      r: 0,
      trackedOnly: Boolean(b.trackedOnly),
    });
  } else if (m.status === 'FINISHED') {
    const { home: h, away: a } = m.score.fullTime;
    if (h != null && a != null) {
      b.res = { '1': h > a, '2': a > h, '1X': h >= a, X2: a >= h }[b.k] ? 'won' : 'lost';
      b.score = `${h}–${a}`;
      b.settledMonth = new Date().toISOString().slice(0, 7);
      settledNow++;
      const rNet = b.res === 'won' ? +(b.R * (b.odds - 1)).toFixed(2) : +(-b.R).toFixed(2);
      settledResults.push({
        id: b.id,
        fd: b.fd,
        home,
        away,
        lg: b.lg,
        k: b.k,
        score: `${h}–${a}`,
        result: b.res,
        r: rNet,
        trackedOnly: Boolean(b.trackedOnly),
      });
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

function buildLeagueTable(ms) {
  const map = new Map();
  const ensureTeam = (team) => {
    if (!map.has(team.id)) {
      map.set(team.id, {
        id: team.id,
        name: team.shortName || team.name,
        played: 0,
        gf: 0,
        ga: 0,
        gd: 0,
        pts: 0,
      });
    }
    return map.get(team.id);
  };
  for (const m of ms) {
    if (m.status !== 'FINISHED') continue;
    const hG = m.score?.fullTime?.home;
    const aG = m.score?.fullTime?.away;
    if (hG == null || aG == null) continue;
    const ht = ensureTeam(m.homeTeam);
    const at = ensureTeam(m.awayTeam);
    ht.played++;
    at.played++;
    ht.gf += hG;
    ht.ga += aG;
    at.gf += aG;
    at.ga += hG;
    ht.gd = ht.gf - ht.ga;
    at.gd = at.gf - at.ga;
    if (hG > aG) ht.pts += 3;
    else if (aG > hG) at.pts += 3;
    else {
      ht.pts += 1;
      at.pts += 1;
    }
  }
  const rows = [...map.values()].sort(
    (a, b) => b.pts - a.pts || b.gd - a.gd || b.gf - a.gf || a.name.localeCompare(b.name)
  );
  const byId = new Map();
  rows.forEach((r, idx) => byId.set(r.id, { ...r, rank: idx + 1 }));
  return byId;
}

function teamGoalMetrics(ms, id, venueSide) {
  const finished = ms
    .filter((m) => m.status === 'FINISHED' && m.score?.fullTime?.home != null && m.score?.fullTime?.away != null)
    .sort((a, b) => b.utcDate.localeCompare(a.utcDate));
  const all6 = finished.filter((m) => m.homeTeam.id === id || m.awayTeam.id === id).slice(0, 6);
  const ven6 = finished.filter((m) => m[venueSide + 'Team'].id === id).slice(0, 6);

  const avgStats = (list) => {
    if (!list.length) return { gfAvg: 0, gaAvg: 0, cs: 0, btts: 0 };
    let gf = 0;
    let ga = 0;
    let cs = 0;
    let btts = 0;
    for (const m of list) {
      const isHome = m.homeTeam.id === id;
      const gFor = isHome ? m.score.fullTime.home : m.score.fullTime.away;
      const gAg = isHome ? m.score.fullTime.away : m.score.fullTime.home;
      gf += gFor;
      ga += gAg;
      if (gAg === 0) cs++;
      if (gFor > 0 && gAg > 0) btts++;
    }
    return {
      gfAvg: +(gf / list.length).toFixed(2),
      gaAvg: +(ga / list.length).toFixed(2),
      csPct: Math.round((cs / list.length) * 100),
      bttsPct: Math.round((btts / list.length) * 100),
    };
  };

  const overall = avgStats(all6);
  const venue = avgStats(ven6);
  return {
    gfAvg: overall.gfAvg,
    gaAvg: overall.gaAvg,
    venueGfAvg: venue.gfAvg,
    venueGaAvg: venue.gaAvg,
    csPct: overall.csPct || 0,
    bttsPct: overall.bttsPct || 0,
    n: all6.length,
  };
}

function recentDetails(ms, id, limit = 5) {
  return ms
    .filter(
      (m) =>
        m.status === 'FINISHED' &&
        (m.homeTeam.id === id || m.awayTeam.id === id) &&
        m.score?.fullTime?.home != null &&
        m.score?.fullTime?.away != null
    )
    .sort((a, b) => b.utcDate.localeCompare(a.utcDate))
    .slice(0, limit)
    .map((m) => {
      const isHome = m.homeTeam.id === id;
      const gf = isHome ? m.score.fullTime.home : m.score.fullTime.away;
      const ga = isHome ? m.score.fullTime.away : m.score.fullTime.home;
      const oppTeam = isHome ? m.awayTeam : m.homeTeam;
      return {
        date: m.utcDate,
        opp: oppTeam.shortName || oppTeam.name,
        score: `${m.score.fullTime.home}–${m.score.fullTime.away}`,
        res: gf > ga ? 'W' : gf < ga ? 'L' : 'D',
        home: isHome,
      };
    });
}

function h2hHistory(ms, homeId, awayId, limit = 4) {
  return ms
    .filter(
      (m) =>
        m.status === 'FINISHED' &&
        ((m.homeTeam.id === homeId && m.awayTeam.id === awayId) ||
          (m.homeTeam.id === awayId && m.awayTeam.id === homeId)) &&
        m.score?.fullTime?.home != null &&
        m.score?.fullTime?.away != null
    )
    .sort((a, b) => b.utcDate.localeCompare(a.utcDate))
    .slice(0, limit)
    .map((m) => ({
      date: m.utcDate,
      home: m.homeTeam.shortName || m.homeTeam.name,
      away: m.awayTeam.shortName || m.awayTeam.name,
      score: `${m.score.fullTime.home}–${m.score.fullTime.away}`,
      ...(m.matchday ? { matchday: m.matchday } : {}),
    }));
}

const espnTeamsCache = new Map();
const espnTeamMetricsCache = new Map();

async function fetchEspnLeagueTeams(leagueCode) {
  const slug = ESPN_LEAGUE[leagueCode];
  if (!slug) return [];
  if (espnTeamsCache.has(slug)) return espnTeamsCache.get(slug);
  try {
    const res = await get(`https://site.api.espn.com/apis/site/v2/sports/soccer/${slug}/teams?limit=40`, {}, 5000);
    const list = (res?.sports?.[0]?.leagues?.[0]?.teams || []).map((x) => x.team).filter(Boolean);
    espnTeamsCache.set(slug, list);
    return list;
  } catch {
    espnTeamsCache.set(slug, []);
    return [];
  }
}

async function fetchEspnTeamRecentMetrics(leagueCode, teamName) {
  const slug = ESPN_LEAGUE[leagueCode];
  if (!slug) return null;
  const cacheKey = `${slug}:${teamName}`;
  if (espnTeamMetricsCache.has(cacheKey)) return espnTeamMetricsCache.get(cacheKey);
  try {
    const teams = await fetchEspnLeagueTeams(leagueCode);
    const matched = teams
      .map((t) => ({ t, score: Math.max(sim(t.displayName, teamName), sim(t.shortDisplayName, teamName), sim(t.name, teamName)) }))
      .sort((a, b) => b.score - a.score)[0];
    if (!matched || matched.score <= 0) {
      espnTeamMetricsCache.set(cacheKey, null);
      return null;
    }
    const sched = await get(`https://site.api.espn.com/apis/site/v2/sports/soccer/${slug}/teams/${matched.t.id}/schedule`, {}, 5000);
    const completed = (sched?.events || [])
      .filter((ev) => ev?.competitions?.[0]?.status?.type?.completed)
      .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')))
      .slice(0, 3);
    if (!completed.length) {
      espnTeamMetricsCache.set(cacheKey, null);
      return null;
    }

    let shots = 0;
    let onTarget = 0;
    let poss = 0;
    let corners = 0;
    let games = 0;

    for (const ev of completed) {
      try {
        const sumRes = await get(`https://site.api.espn.com/apis/site/v2/sports/soccer/${slug}/summary?event=${ev.id}`, {}, 5000);
        const boxTeam = (sumRes?.boxscore?.teams || []).find((bt) => String(bt?.team?.id) === String(matched.t.id));
        const st = boxTeam?.statistics || [];
        const val = (name) => parseFloat(st.find((x) => x.name === name)?.displayValue) || 0;
        if (st.length) {
          shots += val('totalShots');
          onTarget += val('shotsOnTarget');
          poss += val('possessionPct');
          corners += val('wonCorners');
          games++;
        }
      } catch {
        // skip failed event summary
      }
    }

    const result = games
      ? {
          shots: +(shots / games).toFixed(1),
          onTarget: +(onTarget / games).toFixed(1),
          poss: Math.round(poss / games),
          corners: +(corners / games).toFixed(1),
          games,
        }
      : null;
    espnTeamMetricsCache.set(cacheKey, result);
    return result;
  } catch {
    espnTeamMetricsCache.set(cacheKey, null);
    return null;
  }
}

if (mode === 'morning') {
  const now = Date.now();
  const HORIZON_MS = 864e5;
  const scannedMatches = [];
  const noOddsFormMatches = [];
  let usedSource = 'PropLine (EU)';
  const diag = { leaguesWithFixtures: 0, fixtures: 0, oddsEvents: 0, noMatch: 0, noBooks: 0, shortForm: 0, filteredNonEuBooks: 0 };

  const tablesByLeague = {};

  for (const c of cfg.leagues) {
    if (!fd[c] || !SPORT[c]) continue;
    const next = fd[c]
      .filter((m) => {
        const t = Date.parse(m.utcDate);
        return t > now && t < now + HORIZON_MS;
      })
      .sort((a, b) => Date.parse(a.utcDate) - Date.parse(b.utcDate));
    if (next.length) diag.leaguesWithFixtures++;
    diag.fixtures += next.length;
    if (!next.length) continue;

    tablesByLeague[c] = buildLeagueTable(fd[c]);

    const { events: ev, source } = await fetchOddsEvents(SPORT[c]);
    if (source) usedSource = source;
    diag.oddsEvents += ev.length;
    if (!ev.length) {
      console.log('Brez dogodkov kvot za ligo (spremljanje po pošteni kvoti):', c, SPORT[c]);
    }

    for (const m of next) {
      const h = m.homeTeam.id;
      const a = m.awayTeam.id;
      const F = [form(fd[c], h), form(fd[c], h, 'home'), form(fd[c], a), form(fd[c], a, 'away')];
      if (F.some((f) => f.s.length < 4)) {
        diag.shortForm++;
        continue;
      }

      const baseMatch = {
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
      };

      const e = ev.length
        ? ev
            .filter((evItem) => Math.abs(Date.parse(evItem.commence_time) - Date.parse(m.utcDate)) < 72e5)
            .map((evItem) => ({
              e: evItem,
              n: Math.min(sim(evItem.home_team, m.homeTeam.name), sim(evItem.away_team, m.awayTeam.name)),
            }))
            .sort((a, b) => b.n - a.n)[0]
        : null;

      if (!e || !e.n) {
        diag.noMatch++;
        noOddsFormMatches.push(baseMatch);
        console.log('Brez ujemanja kvot (spremljam po pošteni kvoti):', m.homeTeam.name, 'vs', m.awayTeam.name);
        continue;
      }

      const sum = { '1': 0, X: 0, '2': 0 };
      const rawBooks = { '1': [], X: [], '2': [], '1X': [], X2: [] };
      const seenBook = new Set();
      let vigSum = 0;
      let n = 0;

      for (const bk of e.e.bookmakers || []) {
        if (!isAllowedEuUkBookmaker(bk)) {
          diag.filteredNonEuBooks++;
          continue;
        }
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
        vigSum += (tot - 1) * 100;
        ['1', 'X', '2'].forEach((k, i) => {
          sum[k] += 1 / v[i] / tot;
        });
        rawBooks['1'].push({ b: bName, o: v[0] });
        rawBooks.X.push({ b: bName, o: v[1] });
        rawBooks['2'].push({ b: bName, o: v[2] });
        rawBooks['1X'].push({ b: bName, o: +(1 / (1 / v[0] + 1 / v[1])).toFixed(2) });
        rawBooks['X2'].push({ b: bName, o: +(1 / (1 / v[2] + 1 / v[1])).toFixed(2) });
        n++;
      }
      if (n < 1) {
        diag.noBooks++;
        noOddsFormMatches.push(baseMatch);
        continue;
      }

      const books = {};
      const spread = {};
      const best = { '1': 0, X: 0, '2': 0, '1X': '', X2: '' };
      for (const k of ['1', 'X', '2', '1X', 'X2']) {
        const sorted = rawBooks[k].sort((a, b) => b.o - a.o);
        const mid = sorted[Math.floor(sorted.length / 2)]?.o || 0;
        const flagged = sorted.map((row) =>
          sorted.length >= 3 && mid > 0 && row.o > mid * 1.25 ? { ...row, sus: true } : row
        );
        const valid = flagged.filter((x) => !x.sus);
        const pool = valid.length ? valid : flagged;
        if (pool.length) {
          spread[k] = {
            high: pool[0].o,
            avg: +(pool.reduce((s, x) => s + x.o, 0) / pool.length).toFixed(2),
            low: pool[pool.length - 1].o,
            count: pool.length,
          };
        }
        if (MK.includes(k)) {
          books[k] = flagged.slice(0, 10);
          const topValid = flagged.find((x) => !x.sus) || flagged[0];
          if (topValid) best[k] = topValid.o;
        }
      }
      best.X = +(1 / (sum.X / n)).toFixed(2);

      const table = tablesByLeague[c];
      const hTab = table?.get(h);
      const aTab = table?.get(a);
      const h2hList = h2hHistory(fd[c], h, a, 4);

      scannedMatches.push({
        ...baseMatch,
        o: best,
        pm: { '1': sum['1'] / n, X: sum.X / n, '2': sum['2'] / n },
        books,
        oddsAt: new Date().toISOString(),
        stats: {
          ...(m.matchday ? { matchday: m.matchday } : {}),
          ...(hTab ? { homeRank: hTab.rank, homePts: hTab.pts, homePlayed: hTab.played, homeGd: hTab.gd } : {}),
          ...(aTab ? { awayRank: aTab.rank, awayPts: aTab.pts, awayPlayed: aTab.played, awayGd: aTab.gd } : {}),
          homeGoals: teamGoalMetrics(fd[c], h, 'home'),
          awayGoals: teamGoalMetrics(fd[c], a, 'away'),
          recentHome: recentDetails(fd[c], h, 5),
          recentAway: recentDetails(fd[c], a, 5),
          ...(h2hList.length ? { h2h: h2hList } : {}),
          avgVigPct: +(vigSum / n).toFixed(2),
          spread,
        },
      });
    }
  }

  console.log('Diagnostika (24h):', JSON.stringify(diag), 'ujetih z EU/UK kvotami:', scannedMatches.length, 'brez kvot (fair):', noOddsFormMatches.length);

  // Najprej izberemo do 10 najboljših kandidatov (kvalificirani, najvišji EVadj in Score), nato jih razvrstimo po uri začetka
  const limitedCandidates = scannedMatches
    .map(rankCandidate)
    .sort(
      (a, b) =>
        Number(b.best.c.ok) - Number(a.best.c.ok) ||
        b.best.v - a.best.v ||
        b.best.c.sc - a.best.c.sc
    )
    .slice(0, maxCandidates)
    .map((x) => x.m)
    .sort((a, b) => Date.parse(a.t) - Date.parse(b.t));

  // Neobvezna brezplačna ESPN statistika (streli, v okvir, posest, koti) samo za končne kandidate
  for (const cand of limitedCandidates) {
    if (!cand.lc) continue;
    const [espnHome, espnAway] = await Promise.all([
      fetchEspnTeamRecentMetrics(cand.lc, cand.home),
      fetchEspnTeamRecentMetrics(cand.lc, cand.away),
    ]);
    if (espnHome || espnAway) {
      cand.stats = {
        ...cand.stats,
        espn: {
          ...(espnHome ? { home: espnHome } : {}),
          ...(espnAway ? { away: espnAway } : {}),
        },
      };
    }
  }

  const qualifiedList = pick(limitedCandidates, maxPicks);
  const qualifiedCount = qualifiedList.length;

  D.matches = limitedCandidates;
  D.maxPicks = maxPicks;
  D.maxCandidates = maxCandidates;
  D.oddsSource = usedSource;
  D.scanSummary = {
    mode: 'morning',
    scannedAt: new Date().toISOString(),
    windowHours: 24,
    leaguesScanned: activeLeagues.length,
    leagueCodes: cfg.leagues,
    leaguesWithFixtures: diag.leaguesWithFixtures,
    fixtures24h: diag.fixtures,
    oddsEvents: diag.oddsEvents,
    matchedRaw: scannedMatches.length,
    transferred: limitedCandidates.length,
    qualified: qualifiedCount,
    noMatch: diag.noMatch,
    noBooks: diag.noBooks,
    shortForm: diag.shortForm,
    settledNow,
  };

  // Avtomatsko beleženje Edge 1X2 (javni rezultati modela):
  // 1) Kvalificirano -> Edge ODIGRA po najvišji najdeni EU/UK kvoti (do maxPicks/dan)
  // 2) Nekvalificirano z EU/UK kvotami, a Score >= 68 -> Edge SPREMLJA po najvišji najdeni EU/UK kvoti
  // 3) Brez najdenih EU/UK kvot, Score >= 68 -> Edge SPREMLJA po pošteni kvoti modela (1 / p)
  //    Tekme pod zahtevanim Score (68) se od v2.15.0 sploh ne beležijo.
  const day = new Date().toISOString().slice(0, 10);
  const profit = D.bets
    .filter((b) => !b.trackedOnly)
    .reduce((s, b) => s + b.R * b.ur * (b.res === 'won' ? b.odds - 1 : b.res === 'lost' ? -1 : 0), 0);
  const currentUnitEur = +((D.start + profit) * (D.unit / 100)).toFixed(2);
  let playedLeft = maxPicks - D.bets.filter((b) => !b.trackedOnly && String(b.at || '').startsWith(day)).length;

  const upsertSystemBet = (record) => {
    const idx = D.bets.findIndex((b) => b.fd === record.fd);
    if (idx === -1) {
      D.bets.unshift(record);
      return;
    }
    const existing = D.bets[idx];
    if (existing.res !== 'pending') return;
    // Nadgradi obstoječ spremljani zapis, če je tekma zdaj kvalificirana ali je dobila prave EU/UK kvote
    const upgradingToPlayed = existing.trackedOnly && !record.trackedOnly;
    const upgradingFromFair = existing.oddsType === 'fair' && record.oddsType === 'bookmaker';
    if (upgradingToPlayed || upgradingFromFair) {
      D.bets[idx] = { ...record, at: existing.at };
    }
  };

  const qualifiedFdSet = new Set();
  for (const { m, c, v, f } of qualifiedList) {
    const alreadyPlayed = D.bets.some((b) => b.fd === m.fd && !b.trackedOnly);
    if (alreadyPlayed) {
      qualifiedFdSet.add(m.fd);
      continue;
    }
    if (playedLeft <= 0) continue;
    const bestBook = m.books?.[c.k]?.find((x) => !x.sus)?.b || m.books?.[c.k]?.[0]?.b;
    upsertSystemBet({
      id: `b-${m.fd}-${c.k}`,
      mid: m.id,
      fd: m.fd,
      lc: m.lc,
      lg: m.lg,
      name: m.home + ' : ' + m.away,
      k: c.k,
      odds: c.o,
      R: c.R,
      ur: currentUnitEur,
      ...(bestBook ? { bk: bestBook } : {}),
      oddsType: 'bookmaker',
      trackedOnly: false,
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
    qualifiedFdSet.add(m.fd);
    playedLeft--;
  }

  // 2) Ostale pregledane tekme z EU/UK kvotami -> spremljano po najvišji najdeni EU/UK kvoti
  for (const m of scannedMatches) {
    if (qualifiedFdSet.has(m.fd)) continue;
    const { best } = rankCandidate(m);
    if (!best?.c || !(best.c.o > 1)) continue;
    if (best.c.sc < TRACK_MIN_SCORE) continue; // pod zahtevanim Score: ne spremljamo
    const bestBook = m.books?.[best.c.k]?.find((x) => !x.sus)?.b || m.books?.[best.c.k]?.[0]?.b;
    const reasons = [...best.c.why];
    if (best.c.ok && best.v < 0.02) reasons.push('prilag. EV pod +2 %');
    upsertSystemBet({
      id: `t-${m.fd}-${best.c.k}`,
      mid: m.id,
      fd: m.fd,
      lc: m.lc,
      lg: m.lg,
      name: m.home + ' : ' + m.away,
      k: best.c.k,
      odds: best.c.o,
      R: 1,
      ur: currentUnitEur,
      ...(bestBook ? { bk: bestBook } : {}),
      oddsType: 'bookmaker',
      trackedOnly: true,
      ...(reasons.length ? { missReasons: reasons } : {}),
      tags: best.c.tags,
      res: 'pending',
      at: new Date().toISOString(),
      p: +best.c.p.toFixed(4),
      pm: +(best.f || best.c.pb).toFixed(4),
      evModel: +best.c.ev.toFixed(2),
      evAdj: +best.v.toFixed(4),
      edge: +best.c.edge.toFixed(2),
      sc: best.c.sc,
      modelVersion: MODEL_VERSION,
    });
  }

  // 3) Tekme brez najdenih EU/UK kvot -> spremljano po pošteni kvoti modela (1 / p)
  for (const m of noOddsFormMatches) {
    const evals = MK.map((k) => {
      const dummy = { ...m, o: { '1': '', X: '', '2': '', '1X': '', X2: '' } };
      const c0 = calc(dummy, k);
      const fairO = +(1 / Math.max(0.25, c0.p)).toFixed(2);
      const withFair = calc({ ...m, o: { '1': '', X: '', '2': '', '1X': '', X2: '', [k]: fairO } }, k);
      return { c: withFair, fairO };
    }).sort((a, b) => b.c.sc - a.c.sc || b.c.p - a.c.p);
    const top = evals[0];
    if (!top || top.c.sc < TRACK_MIN_SCORE) continue; // pod zahtevanim Score: ne spremljamo
    upsertSystemBet({
      id: `f-${m.fd}-${top.c.k}`,
      mid: m.id,
      fd: m.fd,
      lc: m.lc,
      lg: m.lg,
      name: m.home + ' : ' + m.away,
      k: top.c.k,
      odds: top.fairO,
      R: 1,
      ur: currentUnitEur,
      bk: 'Poštena kvota',
      oddsType: 'fair',
      trackedOnly: true,
      missReasons: ['brez EU/UK kvot — spremljano po pošteni kvoti'],
      tags: top.c.tags,
      res: 'pending',
      at: new Date().toISOString(),
      p: +top.c.p.toFixed(4),
      pm: +top.c.p.toFixed(4),
      evModel: 0,
      evAdj: 0,
      edge: 0,
      sc: top.c.sc,
      modelVersion: MODEL_VERSION,
    });
  }

  const candidatesSummary = limitedCandidates.map((m) => {
    const ranked = rankCandidate(m);
    return {
      id: m.id,
      fd: m.fd,
      lg: m.lg,
      home: m.home,
      away: m.away,
      t: m.t,
      k: ranked.best.c.k,
      odds: ranked.best.c.o,
      sc: ranked.best.c.sc,
      ok: ranked.best.c.ok,
      evAdj: +(ranked.best.v * 100).toFixed(1),
    };
  });

  const morningLog = {
    at: new Date().toISOString(),
    mode: 'morning',
    leaguesScanned: activeLeagues.length,
    fixtures24h: diag.fixtures,
    oddsEvents: diag.oddsEvents,
    candidatesCount: limitedCandidates.length,
    qualifiedCount,
    openCount: D.bets.filter((b) => b.res === 'pending').length,
    settledCount: settledResults.length,
    wonCount: settledResults.filter((r) => r.result === 'won').length,
    lostCount: settledResults.filter((r) => r.result === 'lost').length,
    voidCount: settledResults.filter((r) => r.result === 'void').length,
    noMatch: diag.noMatch,
    noBooks: diag.noBooks,
    shortForm: diag.shortForm,
    candidates: candidatesSummary,
    results: settledResults,
  };
  D.updateLog = [morningLog, ...(Array.isArray(D.updateLog) ? D.updateLog : [])].slice(0, 20);
} else if (settledNow > 0) {
  if (D.scanSummary) {
    D.scanSummary = {
      ...D.scanSummary,
      lastSettleAt: new Date().toISOString(),
      settledNow,
    };
  }
  const settleLog = {
    at: new Date().toISOString(),
    mode: 'settle',
    leaguesScanned: D.scanSummary?.leaguesScanned ?? cfg.leagues.length,
    fixtures24h: D.scanSummary?.fixtures24h ?? 0,
    candidatesCount: D.matches.length,
    qualifiedCount: pick(D.matches, maxPicks).length,
    openCount: D.bets.filter((b) => b.res === 'pending').length,
    settledCount: settledResults.length,
    wonCount: settledResults.filter((r) => r.result === 'won').length,
    lostCount: settledResults.filter((r) => r.result === 'lost').length,
    voidCount: settledResults.filter((r) => r.result === 'void').length,
    results: settledResults,
  };
  D.updateLog = [settleLog, ...(Array.isArray(D.updateLog) ? D.updateLog : [])].slice(0, 20);
}

if (mode === 'morning' || settledNow > 0 || !D.updated) {
  D.updated = new Date().toISOString();
  fs.writeFileSync(dataPath, JSON.stringify(D, null, 2));
}
console.log(
  mode,
  'vir kvot:',
  D.oddsSource || 'PropLine (EU)',
  'kandidatov:',
  D.matches.length,
  'obračunanih zdaj:',
  settledNow,
  'vseh stav:',
  D.bets.length
);
