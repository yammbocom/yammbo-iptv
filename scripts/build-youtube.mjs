// Builds dist/youtube.json: full films, documentaries and complete series that
// their distributors publish on their own YouTube channels.
// Reads public pages: channel/playlist pages + embed page as the playability check.
import { mkdir, writeFile } from 'node:fs/promises';
import { SERIES } from './youtube-series.mjs';

const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const TIMEOUT_MS = 20000;
const CONCURRENCY = 6;
const MIN_MOVIES = 30;
const MIN_DOCS = 15;
const MIN_SERIES = 15;
const MAX_PAGES = 8;
// A failed run republishes the last file, so it never holds back channels.json.
const PREVIOUS_URL =
  process.env.PREVIOUS_YOUTUBE_URL ||
  `https://raw.githubusercontent.com/${process.env.GITHUB_REPOSITORY || 'yammbocom/yammbo-iptv'}/data/youtube.json`;

const CHANNELS = [
  { id: 'UCLIPxE1nQC-mv3Mx3HusUoA', category: 'movies', min: 3600, max: 45 }, // NetMovies
  { id: 'UCLRuGl3bcIjOW7c-XswPBwQ', category: 'movies', min: 3600, max: 45 }, // Film Plus Español
  { id: 'UCcLzwVXQXSFlWYzhnYTaWqw', category: 'movies', min: 3600, max: 35 }, // Romance Channel
  { id: 'UCQ1GpKa15ulyoQuxz7H4rng', category: 'docs', min: 1200, max: 40 }, // DW Documental
  { id: 'UC1zLDoKL-eKmd_K7qkUZ-ow', category: 'docs', min: 1200, max: 25 }, // Canal Encuentro
];

const CATEGORY_NAMES = {
  movies: 'Películas gratis en español',
  anime: 'Anime',
  series: 'Series y telenovelas',
  docs: 'Documentales',
};

const EXTRA_TITLE =
  /\b(tr[aá]iler|teaser|avance|promo|clip|short|resumen|entrevista|detr[aá]s de c[aá]maras|preview|en vivo|marat[oó]n|recopilaci[oó]n|mejores momentos)\b/i;
const EPISODE_TITLE = /\bT\d+\s*[:x-]?\s*E\d+\b|\b\d+x\d+\b|cap[ií]tulo\s*\d+|episodio\s*\d+/i;

async function request(url, init = {}) {
  for (let i = 0; i < 3; i++) {
    try {
      const res = await fetch(url, {
        ...init,
        signal: AbortSignal.timeout(TIMEOUT_MS),
        headers: {
          'User-Agent': UA,
          'Accept-Language': 'es-MX,es;q=0.9,en;q=0.5',
          // Skips YouTube's EU consent page from datacenter runners.
          Cookie: 'SOCS=CAI',
          ...init.headers,
        },
      });
      if (res.ok) return await res.text();
      if (res.status === 404) return null;
    } catch {}
    await new Promise((r) => setTimeout(r, 1000 * (i + 1)));
  }
  return null;
}

async function pool(list, fn) {
  const queue = list.map((x, i) => [x, i]);
  const out = new Array(list.length);
  await Promise.all(
    Array.from({ length: CONCURRENCY }, async () => {
      for (let job; (job = queue.shift()); ) out[job[1]] = await fn(job[0]);
    }),
  );
  return out;
}

function* walk(node, key) {
  if (!node || typeof node !== 'object') return;
  if (!Array.isArray(node) && key in node) yield node[key];
  for (const v of Object.values(node)) yield* walk(v, key);
}

function seconds(label) {
  return /^\d+(:\d\d){1,2}$/.test(label) ? label.split(':').reduce((a, b) => a * 60 + Number(b), 0) : 0;
}

function videosIn(data) {
  const out = [];
  for (const v of walk(data, 'lockupViewModel')) {
    if (!/^[\w-]{11}$/.test(v.contentId || '')) continue;
    let duration = 0;
    for (const b of walk(v.contentImage, 'text')) duration = duration || seconds(String(b));
    out.push({ id: v.contentId, title: v.metadata?.lockupMetadataViewModel?.title?.content || '', duration });
  }
  for (const v of walk(data, 'playlistVideoRenderer')) {
    if (v.isPlayable === false) continue;
    out.push({ id: v.videoId, title: v.title?.runs?.[0]?.text || '', duration: Number(v.lengthSeconds) || 0 });
  }
  return out.filter((v) => v.title && v.duration);
}

function nextToken(data) {
  for (const key of ['continuationItemRenderer', 'continuationItemViewModel']) {
    for (const item of walk(data, key)) {
      for (const c of walk(item, 'continuationCommand')) if (c.token) return c.token;
    }
  }
  return null;
}

async function listVideos(url, pages = MAX_PAGES) {
  let html, data;
  // YouTube sometimes answers 200 with an empty shell: ask again.
  for (let i = 0; i < 4 && !(data && videosIn(data).length); i++) {
    if (i) await new Promise((r) => setTimeout(r, 3000 * i));
    html = await request(`${url}${url.includes('?') ? '&' : '?'}hl=es&gl=MX`);
    const raw = html && /var ytInitialData = (\{.*?\});<\/script>/s.exec(html);
    if (raw) data = JSON.parse(raw[1]);
  }
  if (!data) return [];
  const version = /"INNERTUBE_CLIENT_VERSION":"([^"]+)"/.exec(html)?.[1] || '2.20261201.00.00';
  const out = videosIn(data);
  for (let i = 1; i < pages; i++) {
    const continuation = nextToken(data);
    if (!continuation) break;
    const body = await request('https://www.youtube.com/youtubei/v1/browse?prettyPrint=false', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        context: { client: { clientName: 'WEB', clientVersion: version, hl: 'es', gl: 'MX' } },
        continuation,
      }),
    });
    if (!body) throw new Error(`lista cortada en la página ${i + 1}: ${url}`);
    data = JSON.parse(body);
    out.push(...videosIn(data));
  }
  const seen = new Set();
  return out.filter((v) => !seen.has(v.id) && seen.add(v.id));
}

// The embed page answers for a third-party site, which is how the app plays it.
// The watch page asks datacenters to sign in, so it says nothing useful.
async function embedStatus(id) {
  const html = await request(`https://www.youtube.com/embed/${id}?hl=es`, {
    headers: { Referer: 'https://yammbo.tv/' },
  });
  const status = /\\?"previewPlayabilityStatus\\?":\{\\?"status\\?":\\?"([A-Z_]+)/.exec(html || '');
  return status?.[1] || '';
}

// 16:9 frames only: hqdefault.jpg is 4:3 with black bars.
async function thumbnail(id) {
  for (const name of ['maxresdefault', 'hq720']) {
    const url = `https://i.ytimg.com/vi/${id}/${name}.jpg`;
    try {
      const res = await fetch(url, { method: 'HEAD', signal: AbortSignal.timeout(TIMEOUT_MS) });
      if (res.ok) return url;
    } catch {}
  }
  return `https://i.ytimg.com/vi/${id}/mqdefault.jpg`;
}

const NOISE =
  /pel[ií]culas? (completas?|basada|dobladas?|de|del|en)\b|pelis? completas?|\bespa[ñn]ol\b|\blatino\b|\bgratis\b|\bfull movie\b|\b4K\b|\bestreno\b|netmovies|film ?plus|romance channel|^documental|^canal|^encuentro$|^co[mn]\s|basad[ao] en|historia real|subt[ií]tul/i;
const GENRE =
  /^(acci[oó]n|aventuras?|animaci[oó]n|ciencia ficci[oó]n|comedia|crimen|drama|familiar|fantas[ií]a|guerra|misterio|oeste|romance|suspens[eo]|terror|western)([\s,/y]+(acci[oó]n|aventuras?|animaci[oó]n|ciencia ficci[oó]n|comedia|crimen|drama|familiar|fantas[ií]a|guerra|misterio|oeste|romance|suspens[eo]|terror|western))*$/i;
// Longer than this is a clickbait sentence, not a film title.
const MAX_MOVIE_TITLE = 48;

function cleanTitle(title, category) {
  const parts = title
    .replace(/#\S+/g, ' ')
    .split(/\s*(?:\||\/\/|\p{Extended_Pictographic}\uFE0F?)\s*/u)
    .map((p) => p.replace(/\s[-–—]\s*con\s.*$/i, '').replace(/\s+CON\s+[A-ZÁÉÍÓÚÑ ]+$/, '').replace(/\s[-–—]\s/g, ': ').trim())
    .filter((p) => /\p{L}{2}|^\d+$/u.test(p) && !NOISE.test(p) && !GENRE.test(p));
  // Channels wrap the film title with a hook line; the title is the short one.
  if (category === 'movies') parts.sort((a, b) => a.length - b.length);
  const name = (parts[0] || '').replace(/\bTolerância\b/, 'Tolerancia').replace(/^["«“'\s]+|["»”'\s.:]+$/g, '').replace(/\s+/g, ' ');
  if (category === 'movies' && name.length > MAX_MOVIE_TITLE) return '';
  return name === name.toUpperCase() ? name.charAt(0) + name.slice(1).toLowerCase() : name;
}

async function channelItems(ch) {
  const videos = (await listVideos(`https://www.youtube.com/channel/${ch.id}/videos`, 6))
    .filter((v) => v.duration >= ch.min && !EXTRA_TITLE.test(v.title) && !EPISODE_TITLE.test(v.title))
    .map((v) => ({ ...v, name: cleanTitle(v.title, ch.category) }))
    .filter((v) => v.name)
    .slice(0, Math.round(ch.max * 1.6));
  const ok = await pool(videos, async (v) => (await embedStatus(v.id)) === 'OK');
  const picked = videos.filter((_, i) => ok[i]).slice(0, ch.max);
  const thumbs = await pool(picked, (v) => thumbnail(v.id));
  console.log(`${ch.category} ${ch.id}: ${picked.length} de ${videos.length}`);
  return picked.map((v, i) => ({
    id: v.id,
    category: ch.category,
    title: v.name,
    channel: ch.id,
    duration: v.duration,
    published: '',
    thumb: thumbs[i],
  }));
}

function episodeNumber(title) {
  const m =
    /(?:cap[iíì]tulos?|epis[oó]dios?)\s*(?:completo\s*)?(?:de\s+)?(?:pok[eé]mon\s*)?#?\s*(\d+)/i.exec(title) ||
    /\b\d+x(\d+)\b/i.exec(title) ||
    /\b(?:cap|EP)\.?\s*(\d+)/i.exec(title) ||
    /pok[eé]mon\s+(\d+)\b/i.exec(title) ||
    /#(\d+)\b/.exec(title);
  return m ? Number(m[1]) : 0;
}

// Channels skip or repeat a number now and then. A different video that
// carries a taken number gets the free one next to its neighbours in the list.
function numberEpisodes(eps) {
  const all = eps.map((v) => ({ ...v, n: episodeNumber(v.title) }));
  const known = all.filter((v) => v.n);
  if (known.length < all.length / 2) return all.map((v, i) => ({ ...v, n: i + 1 }));
  const count = new Map();
  for (const v of known) count.set(v.n, (count.get(v.n) || 0) + 1);
  const taken = new Set(count.keys());
  const placed = new Set();
  const out = [];
  known.forEach((v, i) => {
    const around = [known[i - 1], known[i + 1]].filter(Boolean).map((x) => x.n);
    const fits = (n) => around.some((x) => Math.abs(x - n) === 1);
    if (count.get(v.n) > 1 && (placed.has(v.n) || !fits(v.n))) {
      const step = Math.sign((known[i + 1]?.n ?? v.n) - (known[i - 1]?.n ?? v.n)) || 1;
      const free = [known[i - 1]?.n + step, known[i + 1]?.n - step].find((n) => n > 0 && !taken.has(n));
      if (free) {
        taken.add(free);
        out.push({ ...v, n: free });
        return;
      }
    }
    if (placed.has(v.n)) return;
    placed.add(v.n);
    out.push(v);
  });
  return out.sort((a, b) => a.n - b.n);
}

const MIN_EPISODES = 4;

async function seriesItem(s, blocked) {
  const videos = [];
  let unanswered = 0;
  for (const list of s.lists) {
    const eps = (await listVideos(`https://www.youtube.com/playlist?list=${list.pl}`)).filter(
      (v) =>
        v.duration >= s.min &&
        v.duration <= (s.max || 5400) &&
        !/marat[oó]n/i.test(v.title) &&
        (episodeNumber(v.title) || !EXTRA_TITLE.test(v.title)),
    );
    if (!eps.length) continue;
    // Single episodes get blocked inside a clean list, so each one is asked.
    // No answer keeps the episode: a network blip must not punch holes.
    const status = await pool(eps, (v) => embedStatus(v.id));
    eps.forEach((v, i) => {
      if (!status[i]) unanswered++;
      else if (status[i] !== 'OK') blocked.add(v.id);
    });
    // One list can hold several seasons, told apart by the video title.
    const seasons = new Map();
    for (const v of eps) {
      const season = list.split ? Number(/temporada\s*(\d+)/i.exec(v.title)?.[1]) || list.season : list.season;
      seasons.set(season, [...(seasons.get(season) || []), v]);
    }
    for (const [season, group] of seasons) {
      // Numbered with the blocked ones in place: their numbers stay taken.
      for (const v of numberEpisodes(group)) if (!blocked.has(v.id)) videos.push({ id: v.id, s: season, e: v.n, d: v.duration });
    }
  }
  console.log(`${s.category} ${s.name}: ${videos.length} capitulos (${blocked.size} bloqueados, ${unanswered} sin respuesta)`);
  if (videos.length < MIN_EPISODES) return null;
  return {
    key: s.key,
    category: s.category,
    name: s.name,
    description: s.desc,
    genres: s.genres,
    year: s.year,
    poster: `https://images.metahub.space/poster/medium/${s.imdb}/img`,
    background: `https://images.metahub.space/background/medium/${s.imdb}/img`,
    videos,
  };
}

async function build(before) {
  const items = [];
  const seen = new Set();
  for (const ch of CHANNELS) {
    for (const item of await channelItems(ch)) {
      const name = `${item.category}:${item.title.toLowerCase()}`;
      if (seen.has(item.id) || seen.has(name)) continue;
      seen.add(item.id).add(name);
      items.push(item);
    }
  }
  const series = [];
  for (const s of SERIES) {
    let old = before?.series.find((x) => x.key === s.key);
    let item = null;
    const blocked = new Set();
    try {
      item = await seriesItem(s, blocked);
    } catch (e) {
      console.log(`::warning::${s.name}: ${e.message}`);
    }
    // Blocked episodes are gone for good, not lost by this run.
    if (old) old = { ...old, videos: old.videos.filter((v) => !blocked.has(v.id)) };
    // A half-read list must not shrink a show that was complete last time.
    if (old?.videos.length >= MIN_EPISODES && (item?.videos.length || 0) < old.videos.length * 0.8) {
      console.log(`::warning::${s.name}: ${item?.videos.length || 0} de ${old.videos.length}; se conserva la anterior`);
      item = old;
    }
    if (item) series.push(item);
  }
  const counts = { series: 0, anime: 0 };
  for (const x of items) counts[x.category] = (counts[x.category] || 0) + 1;
  for (const x of series) counts[x.category]++;
  if (!(counts.movies >= MIN_MOVIES && counts.docs >= MIN_DOCS && series.length >= MIN_SERIES)) {
    throw new Error(`datos insuficientes ${JSON.stringify(counts)}`);
  }
  return {
    version: 2,
    generated_at: new Date().toISOString(),
    source: 'youtube',
    categories: CATEGORY_NAMES,
    counts,
    items,
    series,
  };
}

async function previous() {
  const text = await request(PREVIOUS_URL);
  const data = text ? JSON.parse(text) : null;
  return data?.version === 2 ? data : null;
}

async function main() {
  const before = await previous();
  let data;
  try {
    data = await build(before);
  } catch (e) {
    data = before;
    if (!data) throw e;
    console.log(`::warning::YouTube: ${e.message}; se publica el fichero del ${data.generated_at}`);
  }
  await mkdir('dist', { recursive: true });
  await writeFile('dist/youtube.json', JSON.stringify(data));
  console.log(`OK: ${data.items.length} videos, ${data.series.length} series`, JSON.stringify(data.counts));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
