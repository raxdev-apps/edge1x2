/* Edge 1X2 · obvestila o novih kandidatih (08:08 / 14:14) in obračunu rezultatov */
const EDGE_STATE_CACHE = 'edge-state-v1';

async function readSwState() {
  try {
    const c = await caches.open(EDGE_STATE_CACHE);
    const r = await c.match('state');
    return r ? await r.json() : {};
  } catch {
    return {};
  }
}

async function writeSwState(obj) {
  try {
    const c = await caches.open(EDGE_STATE_CACHE);
    await c.put(
      'state',
      new Response(JSON.stringify(obj), {
        headers: { 'content-type': 'application/json' },
      })
    );
  } catch {
    // ignore storage failures
  }
}

async function checkEdgeUpdates() {
  if (!self.Notification || Notification.permission !== 'granted') return;
  let feed;
  try {
    const res = await fetch('data.json?ts=' + Date.now(), { cache: 'no-store' });
    if (!res.ok) return;
    feed = await res.json();
  } catch {
    return;
  }
  const run = feed && feed.updated ? String(feed.updated) : '';
  if (!run) return;
  const st = await readSwState();
  if (run === st.lastRun) return;
  const isFirst = !st.lastRun;
  st.lastRun = run;
  await writeSwState(st);
  if (isFirst) return;

  const tx = st.texts || {};
  const hourUtc = new Date(run).getUTCHours();
  const isMorningWindow =
    hourUtc === 6 || hourUtc === 7 || hourUtc === 8 || hourUtc === 12 || hourUtc === 13 || hourUtc === 14;
  const hasMatches = Array.isArray(feed.matches) && feed.matches.length > 0;
  const isPicks = isMorningWindow && hasMatches;

  await self.registration.showNotification(
    isPicks ? tx.picksT || 'Novi 1X2 kandidati za danes' : tx.setT || 'Rezultati so obračunani',
    {
      body: isPicks
        ? tx.picksB || 'Edge 1X2 je pripravil sveže kandidate za naslednjih 24 ur.'
        : tx.setB || 'Preveri posodobljeno stanje dnevnika in rezultatov.',
      icon: 'icons/icon-192.png',
      badge: 'icons/badge-96.png',
      tag: 'edge1x2-run',
      data: { url: './' },
    }
  );
}

self.addEventListener('message', (e) => {
  const m = e.data || {};
  if (m.type === 'edge-texts') {
    e.waitUntil(readSwState().then((s) => writeSwState(Object.assign(s, { texts: m.texts }))));
  }
  if (m.type === 'edge-seen') {
    e.waitUntil(readSwState().then((s) => writeSwState(Object.assign(s, { lastRun: m.lastRun || '' }))));
  }
  if (m.type === 'edge-check') {
    e.waitUntil(checkEdgeUpdates());
  }
});

self.addEventListener('periodicsync', (e) => {
  if (e.tag === 'edge-check') {
    e.waitUntil(checkEdgeUpdates());
  }
});

self.addEventListener('push', (e) => {
  let d = {};
  try {
    d = e.data ? e.data.json() : {};
  } catch {
    d = {};
  }
  e.waitUntil(
    self.registration.showNotification(d.title || 'Edge 1X2', {
      body: d.body || '',
      icon: 'icons/icon-192.png',
      badge: 'icons/badge-96.png',
      data: { url: d.url || './' },
    })
  );
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const targetUrl = (e.notification.data && e.notification.data.url) || './';
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((cs) => {
      const client = cs[0];
      return client ? client.focus() : self.clients.openWindow(targetUrl);
    })
  );
});
