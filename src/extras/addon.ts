// @ts-nocheck
// Extra sources addon: YouTube official catalogs, Archive.org classics, legal
// free-service links and fallback streams for CO-MX ids from Spanish providers.
// Video always goes straight to the client; this Worker serves tiny JSON.
import { extractStreams as cuevanaStreams } from './cuevana/extractor.js';
import { extraer as lamovieStreams } from './lamovie/extractor.js';
import { extractStreams as pelisplusStreams } from './pelisplus/extractor.js';
import { extraer as latanimeStreams } from './latanime/extractor.js';
import { withWorkingStreams } from './shared/validate.js';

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
  { id: 'extra-yt-movies', name: 'Películas gratis (YouTube)', type: 'movie', yt: 'movies' },
  { id: 'extra-yt-anime', name: 'Anime oficial', type: 'series', yt: 'anime' },
  { id: 'extra-yt-series', name: 'Series y telenovelas', type: 'series', yt: 'series' },
  { id: 'extra-yt-docs', name: 'Documentales', type: 'movie', yt: 'docs' },
  { id: 'extra-archive', name: 'Cine clásico de dominio público', type: 'movie', archive: true },
  { id: 'extra-legal', name: 'Servicios gratis legales', type: 'movie', legal: true },
];

const favicon = (domain) => `https://www.google.com/s2/favicons?domain=${domain}&sz=256`;

const LEGAL = [
  { id: 'legal-pluto', name: 'Pluto TV', url: 'https://pluto.tv/latam/movies/', desc: 'Películas y series gratis con anuncios (Latinoamérica).', poster: favicon('pluto.tv') },
  { id: 'legal-tubi', name: 'Tubi', url: 'https://www.tubi.tv', desc: 'Películas y series gratis con anuncios (México y otros países).', poster: favicon('tubi.tv') },
  { id: 'legal-vix', name: 'ViX', url: 'https://vix.com', desc: 'Películas, series y TV gratis con anuncios en español.', poster: favicon('vix.com') },
  { id: 'legal-plex', name: 'Plex gratis', url: 'https://www.plex.tv/watch-free/', desc: 'Películas y canales gratis con anuncios.', poster: favicon('plex.tv') },
  { id: 'legal-rtve', name: 'RTVE Play', url: 'https://www.rtve.es/play/', desc: 'Catálogo público gratis de RTVE (España).', poster: favicon('rtve.es') },
  { id: 'legal-retina', name: 'Retina Latina', url: 'https://retinalatina.org', desc: 'Cine latinoamericano público y gratuito.', poster: favicon('retinalatina.org') },
  { id: 'legal-rakuten', name: 'Rakuten TV (gratis)', url: 'https://www.rakuten.tv', desc: 'Sección gratuita con anuncios.', poster: favicon('rakuten.tv') },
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
  const key = new Request(env.YT_DATA_URL);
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

function ytMeta(item: any, type: string) {
  return {
    id: pump(item.id),
    type,
    name: item.title,
    poster: item.thumb,
    posterShape: 'landscape',
    background: item.thumb,
    description: ['YouTube · oficial', durationLabel(item.duration), 'Gratis con anuncios'].filter(Boolean).join(' · '),
    releaseInfo: item.published ? String(item.published).slice(0, 10) : 'YouTube',
    genres: ['YouTube'],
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
      return {
        id: pump(videoId), type, name: m.title || 'YouTube', poster: m.thumbnail_url,
        posterShape: 'landscape', background: m.thumbnail_url, description: 'YouTube · oficial · Gratis con anuncios',
        releaseInfo: 'YouTube', genres: ['YouTube'],
      };
    }
  } catch {}
  return null;
}

async function ytCatalog(cat: string, extra: URLSearchParams) {
  const d = await ytData({ YT_DATA_URL: (globalThis as any).YT_DATA_URL });
  let items = d.items.filter((x: any) => x.category === cat);
  const search = (extra.get('search') || '').toLowerCase().trim();
  if (search) items = items.filter((x: any) => x.title.toLowerCase().includes(search));
  const skip = Math.max(0, parseInt(extra.get('skip') || '0', 10) || 0);
  return items.slice(skip, skip + PAGE_SIZE).map((x: any) => ytMeta(x, cat === 'movies' || cat === 'docs' ? 'movie' : 'series'));
}

async function archiveCatalog(extra: URLSearchParams) {
  const skip = Math.max(0, parseInt(extra.get('skip') || '0', 10) || 0);
  const page = Math.floor(skip / 100) + 1;
  const search = (extra.get('search') || '').trim();
  const playable = 'AND (format:"MPEG4" OR format:"h.264" OR format:"WebM")';
  const q = search
    ? `mediatype:movies AND licenseurl:* ${playable} AND (title:(${search}) OR description:(${search}))`
    : `mediatype:movies AND licenseurl:* AND collection:feature_films ${playable}`;
  const params = new URLSearchParams({
    q,
    rows: '100',
    page: String(page),
    output: 'json',
    'sort[]': 'downloads desc',
  });
  for (const f of ['identifier', 'title', 'year', 'description', 'licenseurl']) params.append('fl[]', f);
  const res = await fetch('https://archive.org/advancedsearch.php?' + params.toString(), {
    headers: { 'User-Agent': 'yammbo-extras' },
  });
  if (!res.ok) throw new Error(`archive: ${res.status}`);
  const body = await res.json();
  const docs = body?.response?.docs || [];
  const localSkip = skip % 100;
  return docs.slice(localSkip, localSkip + PAGE_SIZE).filter((x: any) => x.identifier).map((x: any) => ({
    id: ID_PREFIX + 'archive:' + x.identifier,
    type: 'movie',
    name: x.title || x.identifier,
    poster: `https://archive.org/services/img/${encodeURIComponent(x.identifier)}`,
    posterShape: 'regular',
    description: [x.year, 'Dominio público / libre', 'Archive.org'].filter(Boolean).join(' · '),
    releaseInfo: x.year ? String(x.year) : 'Archivo',
    genres: ['Clásicos'],
  }));
}

function legalCatalog() {
  return LEGAL.map((x) => ({
    id: ID_PREFIX + x.id,
    type: 'movie',
    name: x.name,
    poster: x.poster || undefined,
    posterShape: 'regular',
    description: x.desc,
    releaseInfo: 'Gratis · web oficial',
    genres: ['Gratis'],
  }));
}

async function archiveMeta(identifier: string) {
  const res = await fetch('https://archive.org/metadata/' + encodeURIComponent(identifier), {
    headers: { 'User-Agent': 'yammbo-extras' },
  });
  if (!res.ok) return null;
  const m = await res.json();
  const md = m.metadata || {};
  return {
    id: ID_PREFIX + 'archive:' + identifier,
    type: 'movie',
    name: md.title || identifier,
    poster: `https://archive.org/services/img/${encodeURIComponent(identifier)}`,
    posterShape: 'regular',
    background: `https://archive.org/services/img/${encodeURIComponent(identifier)}`,
    description: [md.description, md.year, 'Dominio público / libre · Archive.org'].filter(Boolean).join(' · ').slice(0, 1200),
    releaseInfo: md.year ? String(md.year) : 'Archivo',
    genres: ['Clásicos'],
  };
}

async function archiveStreams(identifier: string) {
  const res = await fetch('https://archive.org/metadata/' + encodeURIComponent(identifier), {
    headers: { 'User-Agent': 'yammbo-extras' },
  });
  if (!res.ok) return [];
  const m = await res.json();
  const files = (m.files || [])
    .filter((f: any) => f.name && /^(h\.264|mpeg4|webm|matroska|ogg video)$/i.test(String(f.format || '')))
    .map((f: any) => ({
      name: f.name,
      format: String(f.format || '').toLowerCase(),
      height: parseInt(f.height || '0', 10) || 0,
      size: parseInt(f.size || '0', 10) || 0,
    }))
    .filter((f: any) => f.size > 20 * 1024 * 1024)
    .sort((a: any, b: any) => b.height - a.height || (a.format === 'mpeg4' ? -1 : 1));
  const out: any[] = [];
  for (const f of files.slice(0, 4)) {
    const url = `https://archive.org/download/${encodeURIComponent(identifier)}/${encodeURIComponent(f.name)}`;
    try {
      const r = await fetch(url, { headers: { Range: 'bytes=0-2047', 'User-Agent': 'yammbo-extras' }, redirect: 'follow' });
      const ct = String(r.headers.get('content-type') || '');
      if (!r.ok && r.status !== 206 && r.status !== 416) continue;
      if (!ct.startsWith('video/') && !/\.(mp4|webm|mkv|ogv)(\?|$)/i.test(f.name)) continue;
      out.push({
        name: 'Archive.org',
        title: `${f.height ? f.height + 'p' : 'SD'} · Dominio público`,
        url,
        behaviorHints: { yammboFree: true, yammboQuality: f.height ? `${f.height}p` : 'SD' },
      });
    } catch {}
  }
  return out;
}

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
    title: 'YouTube · oficial · Gratis',
    url: `https://www.youtube-nocookie.com/embed/${videoId}?${params.toString()}`,
    behaviorHints: { yammboEmbed: true, yammboFree: true },
  }];
}

function legalStreams(id: string) {
  const item = LEGAL.find((x) => x.id === id);
  return item ? [{ name: item.name, title: 'Abrir en la web oficial · Gratis', externalUrl: item.url }] : [];
}

export async function handleExtras(request: Request, env: Env, path: string): Promise<Response> {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  if (request.method !== 'GET' && request.method !== 'HEAD') return json({ error: 'method not allowed' }, 405);
  (globalThis as any).YT_DATA_URL = env.YT_DATA_URL;

  if (path === '/hls') return hlsProxy(request);

  if (path === '/manifest.json') {
    return json({
      id: 'com.yammbo.extras',
      version: '1.0.0',
      name: 'Yammbo Extras',
      description: 'YouTube oficial, clásicos de dominio público y servicios gratis legales. El vídeo se reproduce en tu navegador; no pasa por el VPS.',
      logo: 'https://yammbo.tv/images/yambo-icon.png',
      resources: ['catalog', 'meta', 'stream'],
      types: ['movie', 'series'],
      idPrefixes: ['extras:', 'yt', 'archive', 'legal', 'comx'],
      catalogs: CATALOGS.map((c) => ({ type: c.type, id: c.id, name: c.name, extra: [{ name: 'search' }, { name: 'skip' }] })),
      behaviorHints: { configurable: false, configurationRequired: false },
    }, 200, CACHE_TTL);
  }

  let m = /^\/catalog\/(movie|series)\/(.+?)(?:\/([^/]+))?\.json$/.exec(path);
  if (m) {
    const cat = CATALOGS.find((c) => c.id === m[2] && c.type === m[1]);
    if (!cat) return json({ metas: [] }, 404);
    const extra = new URLSearchParams(m[3] || '');
    try {
      let metas = [];
      if (cat.yt) metas = await ytCatalog(cat.yt, extra);
      else if (cat.archive) metas = await archiveCatalog(extra);
      else if (cat.legal) metas = legalCatalog();
      return json({ metas }, 200, CACHE_TTL);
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
    if (raw.startsWith('archive:')) {
      const meta = await archiveMeta(raw.slice(8));
      return meta ? json({ meta }, 200, CACHE_TTL) : json({ meta: null }, 404);
    }
    if (raw.startsWith('legal:')) {
      const item = LEGAL.find((x) => x.id === raw);
      return item ? json({ meta: { id: ID_PREFIX + raw, type: 'movie', name: item.name, description: item.desc, releaseInfo: 'Gratis', genres: ['Gratis'] } }) : json({ meta: null }, 404);
    }
    return json({ meta: null }, 404);
  }

  m = /^\/stream\/(movie|series)\/(.+)\.json$/.exec(path);
  if (m) {
    const raw = unpump(m[2]);
    try {
      if (raw.startsWith('yt:')) return json({ streams: await ytStreams(raw.slice(3), new URL(request.url).origin) }, 200, 600);
      if (raw.startsWith('archive:')) return json({ streams: await archiveStreams(raw.slice(8)) }, 200, 600);
      if (raw.startsWith('legal:')) return json({ streams: legalStreams(raw) }, 200, 600);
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
