// @ts-nocheck
// Extra sources addon: YouTube films, documentaries and complete series, classic
// films and fallback streams for CO-MX ids from Spanish providers.
// Video always goes straight to the client; this Worker serves tiny JSON.
import { extractStreams as cuevanaStreams } from './cuevana/extractor.js';
import { extraer as lamovieStreams } from './lamovie/extractor.js';
import { extractStreams as pelisplusStreams } from './pelisplus/extractor.js';
import { extraer as latanimeStreams } from './latanime/extractor.js';
import { withWorkingStreams } from './shared/validate.js';
import { CLASSICS, type Classic } from './classics';
import { TMDB } from './tmdb';
import { FILMS, FILM_CHANNEL, CLASSIC_ROWS, HIDDEN_SERIES, SLIDES } from './home';

interface Env {
  YT_DATA_URL: string;
}

const ID_PREFIX = 'extras:';
const CACHE_TTL = 3600;
const PAGE_SIZE = 40;
const WORKER_TIMEOUT = 22000;
const MAX_TOTAL_STREAMS = 24;

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': '*',
};

const CATALOGS = [
  { id: 'extra-yt-movies', name: 'Películas gratis en español', type: 'movie', yt: 'movies' },
  { id: 'extra-yt-anime', name: 'Anime', type: 'series', yt: 'anime' },
  { id: 'extra-yt-series', name: 'Series y telenovelas', type: 'series', yt: 'series' },
  { id: 'extra-yt-docs', name: 'Documentales', type: 'movie', yt: 'docs' },
  { id: 'extra-archive', name: 'Cine clásico', type: 'movie' },
];

const EXTRACTORS = [
  { id: 'pelisplus', label: 'PelisPlus', fn: pelisplusStreams },
  { id: 'lamovie', label: 'LaMovie', fn: lamovieStreams },
  { id: 'latanime', label: 'Latanime', fn: latanimeStreams },
  { id: 'cuevana', label: 'Cuevana', fn: cuevanaStreams },
];

let memo = { data: null as any, at: 0 };

function json(body: unknown, status = 200, maxAge?: number): Response {
  const headers: Record<string, string> = { ...CORS, 'Content-Type': 'application/json; charset=utf-8' };
  if (maxAge !== undefined) headers['Cache-Control'] = `public, max-age=${maxAge}`;
  return new Response(JSON.stringify(body), { status, headers });
}

function isData(d: any): boolean {
  return !!d && Array.isArray(d.items) && d.items.length > 0;
}

async function ytData(env: Env): Promise<any> {
  if (memo.data && Date.now() - memo.at < 10 * 60 * 1000) return memo.data;
  const cache = caches.default;
  // Bump with the file format, so a new Worker never reads the old shape.
  const key = new Request(`${env.YT_DATA_URL}?format=2`);
  const hit = await cache.match(key);
  if (hit) {
    const d = await hit.json().catch(() => null);
    if (isData(d)) {
      memo = { data: d, at: Date.now() };
      return d;
    }
  }
  const res = await fetch(env.YT_DATA_URL, { headers: { 'User-Agent': 'yammbo-extras' } });
  if (!res.ok) throw new Error(`yt data: ${res.status}`);
  const d = await res.json();
  if (!isData(d)) throw new Error('yt data vacia');
  await cache.put(key, new Response(JSON.stringify(d), {
    headers: { 'Content-Type': 'application/json', 'Cache-Control': `public, max-age=${CACHE_TTL}` },
  }));
  memo = { data: d, at: Date.now() };
  return d;
}

function durationLabel(secs: number): string {
  if (!secs) return '';
  const h = Math.floor(secs / 3600);
  const m = Math.floor((secs % 3600) / 60);
  return h > 0 ? `${h} h ${m} min` : `${m} min`;
}

// Accents and case never decide a search: "pequena" finds "La pequeña tienda".
function fold(text: string): string {
  return String(text).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}

function pageOf(list: any[], extra: URLSearchParams): any[] {
  const words = fold(extra.get('search') || '').split(/\s+/).filter(Boolean);
  const found = list.filter((x) => {
    const name = fold(x.title || x.name);
    return words.every((w) => name.includes(w));
  });
  const skip = Math.max(0, parseInt(extra.get('skip') || '0', 10) || 0);
  return found.slice(skip, skip + PAGE_SIZE);
}

function ytMeta(item: any, type: string) {
  const film = FILMS[item.id];
  return {
    id: pump(item.id),
    type,
    name: item.title,
    poster: item.thumb,
    posterShape: 'landscape',
    background: item.thumb,
    description: film ? film.desc : item.category === 'docs' ? 'Documental completo en español.' : 'Película completa en español.',
    runtime: durationLabel(item.duration) || undefined,
    releaseInfo: film ? String(film.year) : undefined,
    genres: film ? film.genres : undefined,
  };
}

function seriesMeta(s: any) {
  return {
    id: `${ID_PREFIX}ytlist:${s.key}`,
    type: 'series',
    name: s.name,
    poster: s.poster,
    posterShape: 'poster',
    background: s.background,
    description: s.description,
    releaseInfo: String(s.year),
    genres: s.genres,
  };
}

function seriesFullMeta(s: any) {
  return {
    ...seriesMeta(s),
    videos: s.videos.map((v: any) => ({
      id: pump(v.id),
      title: `Capítulo ${v.e}`,
      season: v.s,
      episode: v.e,
      thumbnail: `https://i.ytimg.com/vi/${v.id}/mqdefault.jpg`,
    })),
  };
}

function pump(id: string): string {
  return ID_PREFIX + 'yt:' + id;
}

function unpump(raw: string): string {
  try {
    raw = decodeURIComponent(raw);
  } catch {}
  return raw.startsWith(ID_PREFIX) ? raw.slice(ID_PREFIX.length) : raw;
}

async function ytMetaById(videoId: string, type: string) {
  try {
    const d = await ytData({ YT_DATA_URL: (globalThis as any).YT_DATA_URL });
    const item = d.items.find((x: any) => x.id === videoId);
    if (item) return ytMeta(item, type);
  } catch {}
  try {
    const o = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent('https://www.youtube.com/watch?v=' + videoId)}`);
    if (o.ok) {
      const m = await o.json();
      const thumb = `https://i.ytimg.com/vi/${videoId}/mqdefault.jpg`;
      return { id: pump(videoId), type, name: m.title || 'YouTube', poster: thumb, posterShape: 'landscape', background: thumb };
    }
  } catch {}
  return null;
}

async function ytSeriesByKey(key: string) {
  const d = await ytData({ YT_DATA_URL: (globalThis as any).YT_DATA_URL });
  const s = (d.series || []).find((x: any) => x.key === key);
  return s ? seriesFullMeta(s) : null;
}

// General id (`comx:<tmdb>` or IMDb) -> our own copy, so the app can offer it.
// `fromStart` is false when we only have later seasons: the app won't jump there.
// The series' id is read from its poster: kept-over entries have no other field.
async function officialTitles() {
  const titles: Record<string, any> = {};
  const add = (tt: string, own: any) => {
    if (TMDB[tt]) titles[`comx:${TMDB[tt]}`] = own;
    titles[tt] = own;
  };
  for (const c of CLASSICS) add(c.tt, { type: 'movie', id: `${ID_PREFIX}archive:${c.item}` });
  const d = await ytData({ YT_DATA_URL: (globalThis as any).YT_DATA_URL });
  for (const s of d.series || []) {
    const tt = /tt\d+/.exec(s.poster || '')?.[0];
    if (!tt) continue;
    add(tt, {
      type: 'series',
      id: `${ID_PREFIX}ytlist:${s.key}`,
      episodes: s.videos.length,
      fromStart: s.videos.some((v: any) => v.s === 1 && v.e === 1),
    });
  }
  return titles;
}

async function ytCatalog(cat: string, extra: URLSearchParams) {
  const d = await ytData({ YT_DATA_URL: (globalThis as any).YT_DATA_URL });
  const inCat = (x: any) => x.category === cat;
  if (cat === 'series' || cat === 'anime') return pageOf((d.series || []).filter(inCat), extra).map(seriesMeta);
  return pageOf(d.items.filter(inCat), extra).map((x: any) => ytMeta(x, 'movie'));
}

function classicMeta(c: Classic) {
  return {
    id: `${ID_PREFIX}archive:${c.item}`,
    type: 'movie',
    name: c.name,
    poster: `https://images.metahub.space/poster/medium/${c.tt}/img`,
    posterShape: 'poster',
    background: `https://images.metahub.space/background/medium/${c.tt}/img`,
    description: `${c.desc} ${c.genres.includes('Cine mudo') ? 'Película muda.' : 'Versión original en inglés.'}`,
    releaseInfo: String(c.year),
    runtime: durationLabel(c.min * 60),
    genres: c.genres,
  };
}

function classicStreams(c: Classic) {
  return c.files.map(([file, height]) => ({
    name: 'Cine clásico',
    title: `${height}p`,
    url: `https://archive.org/download/${encodeURIComponent(c.item)}/${encodeURIComponent(file)}`,
    behaviorHints: { yammboFree: true, yammboWatch: true, yammboQuality: `${height}p` },
  }));
}

// Front page of the web app: carousel slides plus one row per kind, and no title
// twice. `play` is the video "Watch now" opens (first episode in a series).
const ROW_SIZE = 30;

async function homePage() {
  const d = await ytData({ YT_DATA_URL: (globalThis as any).YT_DATA_URL });
  const series = (d.series || []).filter((s: any) => !HIDDEN_SERIES.includes(s.key));
  const used = new Set<string>();

  const hero = SLIDES.map((slide) => {
    let meta: any = null;
    let play = '';
    let episodes: number | undefined;
    if (slide.kind === 'series') {
      const s = series.find((x: any) => x.key === slide.ref);
      if (!s || !s.videos.length) return null;
      meta = seriesMeta(s);
      const first = s.videos.reduce((a: any, b: any) => (b.s - a.s || b.e - a.e) < 0 ? b : a);
      play = pump(first.id);
      episodes = s.videos.length;
    } else if (slide.kind === 'classic') {
      const c = classicByItem(slide.ref);
      if (!c) return null;
      meta = classicMeta(c);
      play = meta.id;
    } else {
      const item = d.items.find((x: any) => x.id === slide.ref);
      if (!item) return null;
      meta = ytMeta(item, 'movie');
      play = meta.id;
    }
    used.add(meta.id);
    return {
      id: meta.id,
      type: meta.type,
      name: meta.name,
      description: slide.desc || meta.description,
      releaseInfo: meta.releaseInfo,
      runtime: meta.runtime,
      genres: meta.genres,
      episodes,
      play,
      kind: slide.kind,
      image: slide.image,
      imageSmall: slide.imageSmall,
      focus: slide.focus,
    };
  }).filter(Boolean);

  const card = ({ id, type, name, poster, posterShape }: any) => ({ id, type, name, poster, posterShape });
  const row = (key: string, catalog: string | null, metas: any[]) => ({
    key,
    catalog,
    type: metas[0]?.type,
    items: metas.filter((m) => !used.has(m.id)).slice(0, ROW_SIZE).map(card),
  });

  // Documentaries come channel by channel: deal them out so the row mixes both.
  const byChannel = new Map<string, any[]>();
  for (const x of d.items) {
    if (x.category === 'docs') byChannel.set(x.channel, [...(byChannel.get(x.channel) || []), x]);
  }
  const piles = [...byChannel.values()];
  const docs: any[] = [];
  for (let i = 0; docs.length < ROW_SIZE * 2 && piles.some((p) => i < p.length); i++) {
    for (const p of piles) if (i < p.length) docs.push(p[i]);
  }

  const classics = new Map<string, any[]>();
  for (const c of CLASSICS) {
    const place = CLASSIC_ROWS.find(([, genres]) => genres.some((g) => c.genres.includes(g)));
    if (place) classics.set(place[0], [...(classics.get(place[0]) || []), classicMeta(c)]);
  }
  const classicRow = (key: string) => row(key, 'extra-archive', classics.get(key) || []);

  const rows = [
    row('films', null, d.items.filter((x: any) => x.category === 'movies' && x.channel === FILM_CHANNEL).map((x: any) => ytMeta(x, 'movie'))),
    row('series', 'extra-yt-series', series.filter((s: any) => s.category === 'series').map(seriesMeta)),
    classicRow('classicHorror'),
    row('docs', 'extra-yt-docs', docs.map((x) => ytMeta(x, 'movie'))),
    classicRow('classicComedy'),
    row('anime', 'extra-yt-anime', series.filter((s: any) => s.category === 'anime').map(seriesMeta)),
    classicRow('classicNoir'),
    classicRow('classicAdventure'),
    classicRow('classicDrama'),
  ].filter((r) => r.items.length > 0);

  return { hero, rows };
}

const classicByItem = (item: string) => CLASSICS.find((c) => c.item === item);

async function withTimeout<T>(p: Promise<T>, ms: number): Promise<T | []> {
  return Promise.race([p, new Promise<any>((resolve) => setTimeout(() => resolve([]), ms))]);
}

function parseComx(id: string): { type: 'movie' | 'series'; tmdb: string; season?: number; episode?: number } | null {
  let m = /^comx:(\d+)$/.exec(id);
  if (m) return { type: 'movie', tmdb: m[1] };
  m = /^comx:(\d+):(\d+):(\d+)$/.exec(id);
  if (m) return { type: 'series', tmdb: m[1], season: parseInt(m[2], 10), episode: parseInt(m[3], 10) };
  return null;
}

const PROXY_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

function b64(s: string): string {
  return btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function unb64(s: string): string {
  const p = s.replace(/-/g, '+').replace(/_/g, '/');
  return decodeURIComponent(escape(atob(p + '='.repeat((4 - (p.length % 4)) % 4))));
}

function proxied(url: string, referer: string, origin: string, base: string): string {
  return `${base}/hls?u=${b64(url)}&r=${b64(referer || '')}&o=${b64(origin || '')}`;
}

async function hlsProxy(request: Request): Promise<Response> {
  const q = new URL(request.url).searchParams;
  let url = '';
  let referer = '';
  let origin = '';
  try {
    url = unb64(q.get('u') || '');
    referer = unb64(q.get('r') || '');
    origin = unb64(q.get('o') || '');
  } catch {
    return json({ error: 'bad url' }, 400);
  }
  if (!/^https?:\/\//i.test(url)) return json({ error: 'bad url' }, 400);
  const headers: Record<string, string> = { 'User-Agent': PROXY_UA, Accept: '*/*' };
  if (referer) headers.Referer = referer;
  if (origin) headers.Origin = origin;
  const range = request.headers.get('Range');
  if (range) headers.Range = range;
  try {
    const res = await fetch(url, { headers, redirect: 'follow' });
    const ct = String(res.headers.get('content-type') || '');
    const base = new URL(request.url).origin + '/extras';
    if (/mpegurl|\.m3u8|\.txt|\.urlset/i.test(ct) || /\.(m3u8|txt|urlset)(\?|$)/i.test(url)) {
      const text = await res.text();
      if (text.includes('#EXTM3U')) {
        const finalUrl = res.url || url;
        const out = text.split(/\r?\n/).map((line) => {
          const t = line.trim();
          if (!t) return line;
          if (t.startsWith('#') && t.includes('URI="')) {
            return line.replace(/URI="([^"]+)"/g, (match, u) => {
              try { return `URI="${proxied(new URL(u, finalUrl).href, referer, origin, base)}"`; } catch { return match; }
            });
          }
          if (t.startsWith('#')) return line;
          try { return proxied(new URL(t, finalUrl).href, referer, origin, base); } catch { return line; }
        }).join('\n');
        return new Response(out, {
          headers: { ...CORS, 'Content-Type': 'application/vnd.apple.mpegurl', 'Cache-Control': 'no-store' },
        });
      }
    }
    const h: Record<string, string> = {
      ...CORS,
      'Content-Type': ct || 'application/octet-stream',
      'Accept-Ranges': res.headers.get('accept-ranges') || 'bytes',
      'Cache-Control': 'no-store',
    };
    const cr = res.headers.get('content-range');
    if (cr) h['Content-Range'] = cr;
    const cl = res.headers.get('content-length');
    if (cl) h['Content-Length'] = cl;
    return new Response(res.body, { status: res.status, headers: h });
  } catch (e) {
    return json({ error: 'upstream failed' }, 502);
  }
}

async function comxStreams(parsed: any, requestOrigin: string) {
  const calls = EXTRACTORS.map((p) => withTimeout(
    withWorkingStreams(
      Promise.resolve()
        .then(() => p.fn(parsed.tmdb, parsed.type, parsed.season || 1, parsed.episode || 1))
        .catch(() => []),
    ),
    WORKER_TIMEOUT,
  ).then((list: any) => [p, list]).catch(() => [p, []]));
  const results = await Promise.all(calls);
  const out: any[] = [];
  const seen = new Set<string>();
  for (const [provider, list] of results) {
    for (const s of list || []) {
      if (!s || !s.url || seen.has(s.url)) continue;
      seen.add(s.url);
      const ref = s.headers?.Referer || '';
      const orig = s.headers?.Origin || '';
      out.push({
        name: provider.label,
        title: (s.title || s.quality || 'Fuente') + ' · Gratis',
        // The web app has no local streaming server, so proxyHeaders alone
        // never applies. HLS goes through this Worker, which injects the
        // Referer/Origin the hosters require.
        url: proxied(s.url, ref, orig, requestOrigin + '/extras'),
        behaviorHints: {
          yammboFree: true,
          yammboQuality: s.quality || null,
        },
      });
      if (out.length >= MAX_TOTAL_STREAMS) return out;
    }
  }
  return out;
}

async function ytStreams(videoId: string, origin: string) {
  const params = new URLSearchParams({
    autoplay: '1',
    playsinline: '1',
    rel: '0',
    hl: 'es',
    cc_load_policy: '1',
    cc_lang_pref: 'es',
    enablejsapi: '1',
    origin,
  });
  return [{
    name: 'YouTube',
    title: 'Gratis',
    url: `https://www.youtube-nocookie.com/embed/${videoId}?${params.toString()}`,
    behaviorHints: { yammboEmbed: true, yammboFree: true },
  }];
}

export async function handleExtras(request: Request, env: Env, path: string): Promise<Response> {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  if (request.method !== 'GET' && request.method !== 'HEAD') return json({ error: 'method not allowed' }, 405);
  (globalThis as any).YT_DATA_URL = env.YT_DATA_URL;

  if (path === '/hls') return hlsProxy(request);

  if (path === '/manifest.json') {
    return json({
      id: 'com.yammbo.extras',
      version: '1.1.0',
      name: 'Yammbo Extras',
      description: 'Películas, series, anime y documentales gratis en español, y cine clásico.',
      logo: 'https://yammbo.tv/images/yambo-icon.png',
      resources: ['catalog', 'meta', 'stream'],
      types: ['movie', 'series'],
      idPrefixes: ['extras:', 'yt', 'archive', 'comx'],
      catalogs: CATALOGS.map((c) => ({ type: c.type, id: c.id, name: c.name, extra: [{ name: 'search' }, { name: 'skip' }] })),
      behaviorHints: { configurable: false, configurationRequired: false },
    }, 200, CACHE_TTL);
  }

  if (path === '/official.json') {
    try {
      return json({ titles: await officialTitles() }, 200, CACHE_TTL);
    } catch (e) {
      console.error('extras official', e);
      return json({ titles: {} }, 503);
    }
  }

  if (path === '/home.json') {
    try {
      return json(await homePage(), 200, CACHE_TTL);
    } catch (e) {
      console.error('extras home', e);
      return json({ hero: [], rows: [] }, 503);
    }
  }

  let m = /^\/catalog\/(movie|series)\/(.+?)(?:\/([^/]+))?\.json$/.exec(path);
  if (m) {
    const cat = CATALOGS.find((c) => c.id === m[2] && c.type === m[1]);
    if (!cat) return json({ metas: [] }, 404);
    const extra = new URLSearchParams(m[3] || '');
    try {
      const metas = cat.yt ? await ytCatalog(cat.yt, extra) : pageOf(CLASSICS, extra).map(classicMeta);
      return json({ metas }, 200, metas.length ? CACHE_TTL : 60);
    } catch (e) {
      console.error('extras catalog', e);
      return json({ metas: [] }, 200);
    }
  }

  m = /^\/meta\/(movie|series)\/(.+)\.json$/.exec(path);
  if (m) {
    const type = m[1];
    const raw = unpump(m[2]);
    if (raw.startsWith('yt:')) {
      const meta = await ytMetaById(raw.slice(3), type);
      return meta ? json({ meta }, 200, CACHE_TTL) : json({ meta: null }, 404);
    }
    if (raw.startsWith('ytlist:')) {
      const meta = await ytSeriesByKey(raw.slice(7)).catch(() => null);
      return meta ? json({ meta }, 200, CACHE_TTL) : json({ meta: null }, 404);
    }
    if (raw.startsWith('archive:')) {
      const classic = classicByItem(raw.slice(8));
      return classic ? json({ meta: classicMeta(classic) }, 200, CACHE_TTL) : json({ meta: null }, 404);
    }
    return json({ meta: null }, 404);
  }

  m = /^\/stream\/(movie|series)\/(.+)\.json$/.exec(path);
  if (m) {
    const raw = unpump(m[2]);
    try {
      if (raw.startsWith('yt:')) return json({ streams: await ytStreams(raw.slice(3), new URL(request.url).origin) }, 200, 600);
      if (raw.startsWith('archive:')) {
        const classic = classicByItem(raw.slice(8));
        return json({ streams: classic ? classicStreams(classic) : [] }, 200, 600);
      }
      if (raw.startsWith('comx:')) {
        const parsed = parseComx(raw);
        const origin = new URL(request.url).origin;
        return parsed ? json({ streams: await comxStreams(parsed, origin) }, 200, 600) : json({ streams: [] });
      }
      return json({ streams: [] });
    } catch (e) {
      console.error('extras stream', e);
      return json({ streams: [] }, 200);
    }
  }

  return json({ error: 'not found' }, 404);
}
