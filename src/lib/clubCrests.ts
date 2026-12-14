const CLUB_COLORS: [RegExp, string, string][] = [
  [/manchester u|man u/, '#DA291C', '#FBE122'],
  [/manchester c|man c/, '#6CABDD', '#FFFFFF'],
  [/liverpool/, '#C8102E', '#FFFFFF'],
  [/arsenal/, '#EF0107', '#FFFFFF'],
  [/chelsea/, '#034694', '#FFFFFF'],
  [/tottenham|spurs/, '#132257', '#FFFFFF'],
  [/newcastle/, '#241F20', '#FFFFFF'],
  [/aston villa/, '#670E36', '#95BFE5'],
  [/west ham/, '#7A263A', '#1BB1E7'],
  [/everton/, '#003399', '#FFFFFF'],
  [/brighton/, '#0057B8', '#FFFFFF'],
  [/wolves|wolverhampton/, '#FDB913', '#231F20'],
  [/brentford/, '#E30613', '#FFFFFF'],
  [/inter|internazionale/, '#0068A8', '#111111'],
  [/milan/, '#FB090B', '#111111'],
  [/juventus/, '#111111', '#FFFFFF'],
  [/napoli/, '#12A0D7', '#FFFFFF'],
  [/roma/, '#8E1F2F', '#F0BC42'],
  [/atalanta/, '#1E71B8', '#111111'],
  [/bologna/, '#9E1B32', '#1B2E59'],
  [/barcelona/, '#A50044', '#004D98'],
  [/real madrid/, '#FFFFFF', '#FEBE10'],
  [/atletico/, '#CB3524', '#272E61'],
  [/athletic|bilbao/, '#EE2523', '#FFFFFF'],
  [/bayern/, '#DC052D', '#0066B2'],
  [/dortmund/, '#FDE100', '#111111'],
  [/leverkusen/, '#E32221', '#111111'],
  [/stuttgart/, '#FFFFFF', '#E32219'],
  [/psg|paris/, '#004170', '#DA291C'],
  [/lille/, '#E01E13', '#1B2C5B'],
  [/ajax/, '#D2122E', '#FFFFFF'],
  [/twente/, '#E30613', '#FFFFFF'],
  [/braga/, '#E2001A', '#FFFFFF'],
  [/sunderland/, '#EB172B', '#FFFFFF'],
  [/jezero|harbour|valdoro|sokol/, '#FF7A1A', '#1E2128'],
  [/rio alto|saint-clair|northbridge/, '#D95A00', '#F4F4F5'],
];

export function clubInitials(name: string): string {
  const w = String(name)
    .replace(/[^\p{L}\p{N} ]/gu, '')
    .split(/\s+/)
    .filter(Boolean);
  return (w.length > 1 ? w[0][0] + w[1][0] : (w[0] || '?').slice(0, 2)).toUpperCase();
}

export function clubHue(name: string): number {
  return [...String(name)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 360, 17);
}

export function getClubColors(name: string): [string, string] {
  const k = String(name)
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
  for (const [re, a, b] of CLUB_COLORS) {
    if (re.test(k)) return [a, b];
  }
  const h = clubHue(name);
  return [`hsl(${h} 58% 40%)`, `hsl(${(h + 150) % 360} 20% 90%)`];
}
