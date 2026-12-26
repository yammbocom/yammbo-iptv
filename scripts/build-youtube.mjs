// Builds dist/youtube.json: curated official YouTube channels only.
// No API key: channel RSS feeds + watch-page duration + oEmbed embed check.
import { mkdir, writeFile } from 'node:fs/promises';

const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const TIMEOUT_MS = 15000;
const MAX_PER_CHANNEL = 8;
const MIN_ITEMS = 40;

// Official/licensed channels. Keep only channels that post full content here;
// add a category only after checking a few of its videos play embedded.
const CHANNELS = [
  { id: 'UCU4BHh9Dwfd7-I_xTZ5037Q', category: 'movies', min: 1200 }, // FilmRise Movies
  { id: 'UCSUMyPPmunaDKk0YHxCK-cw', category: 'movies', min: 1200 }, // Free Movies by Cineverse
  { id: 'UC2u3R3pjOiPZu4LtTlKkxdw', category: 'movies', min: 1200 }, // Maverick Movies
  { id: 'UCX1nchEcBshItKBeJvH-YMw', category: 'movies', min: 1200 }, // FREE MOVIES
  { id: 'UCpHaAKu74UHvcYCi2g_PvBQ', category: 'movies', min: 1200 }, // Shout! Studios
  { id: 'UCJ4_4IS-Xs-vFGTEY1rcY7Q', category: 'movies', min: 1200 }, // Gravitas free movies
  { id: 'UCzGf0DdUJVrsbcWL3e_tK1Q', category: 'anime', min: 600 }, // TMS Anime Latino
  { id: 'UCGbshtvS9t-8CW11W7TooQg', category: 'anime', min: 600 }, // Muse Asia
  { id: 'UC45ONEZZfMDZCnEhgYmVu-A', category: 'anime', min: 600 }, // Ani-One Asia
  { id: 'UCsDG_lFhRcvC14XRYVLeIfA', category: 'series', min: 900 }, // Telemundo Series
  { id: 'UChWnoLaxm7JDzbCTm7aidbw', category: 'series', min: 900 }, // Tlnovelas
  { id: 'UCjm3nNauNoMFxEoIJxRxbmg', category: 'docs', min: 1200 }, // Free Documentary
  { id: 'UCQ1GpKa15ulyoQuxz7H4rng', category: 'docs', min: 1200 }, // DW Documentary
];

const CATEGORY_NAMES = {
  movies: 'Películas gratis (YouTube)',
  anime: 'Anime oficial',
  series: 'Series y telenovelas',
  docs: 'Documentales',
};

async function get(url, asJson = false) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      signal: ctl.signal,
      redirect: 'follow',
      headers: {
        'User-Agent': UA,
        'Accept-Language': 'en-US,en;q=0.9,es;q=0.8',
        // Skipping YouTube's EU consent page from datacenter runners.
        Cookie: 'SOCS=CAI',
      },
    });
    if (!res.ok) return null;
    return asJson ? res.json() : res.text();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function xmlValue(xml, tag) {
  const m = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`).exec(xml);
  if (!m) return '';
  return m[1]
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function entries(xml) {
  const out = [];
  const re = /<entry>([\s\S]*?)<\/entry>/g;
  let m;
  while ((m = re.exec(xml)) !== null) {
    const block = m[1];
    const videoId = xmlValue(block, 'yt:videoId');
    const title = xmlValue(block, 'title').replace(/\s+/g, ' ').trim();
    const published = xmlValue(block, 'published');
    if (!videoId || !title) continue;
    out.push({ videoId, title, published });
  }
  return out;
}

async function duration(videoId) {
  if (process.env.SKIP_DURATION) return 0;
  const html = await get(`https://www.youtube.com/watch?v=${videoId}`);
  if (html) {
    const m = /"lengthSeconds":"(\d+)"/.exec(html);
    if (m) return parseInt(m[1], 10);
  }
  // Datacenter runners get a consent/limited watch page without lengthSeconds.
  // The player endpoint still returns videoDetails even when playability is
  // limited, so it is used only for the duration.
  try {
    const res = await fetch('https://www.youtube.com/youtubei/v1/player?key=AIzaSyAO_FJ2SlqU8Q4STEHLGCilw_Y9_11qcW8', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'User-Agent': UA, Cookie: 'SOCS=CAI' },
      body: JSON.stringify({
        context: { client: { clientName: 'WEB', clientVersion: '2.20240101.00.00', hl: 'es', gl: 'US' } },
        videoId,
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) return 0;
    const d = await res.json();
    return parseInt(d?.videoDetails?.lengthSeconds || '0', 10) || 0;
  } catch {
    return 0;
  }
}

const EXTRA_TITLE = /\b(trailer|teaser|featurette|behind the scenes|interview|first look|clip|short|promo|preview)\b/i;

async function embeddable(videoId) {
  const url =
    'https://www.youtube.com/oembed?format=json&url=' +
    encodeURIComponent(`https://www.youtube.com/watch?v=${videoId}`);
  const json = await get(url, true);
  return !!(json && json.title);
}

async function main() {
  const all = [];
  for (const ch of CHANNELS) {
    const xml = await get(`https://www.youtube.com/feeds/videos.xml?channel_id=${ch.id}`);
    if (!xml) {
      console.warn(`feed vacio: ${ch.id}`);
      continue;
    }
    let kept = 0;
    for (const entry of entries(xml)) {
      if (kept >= MAX_PER_CHANNEL) break;
      if (EXTRA_TITLE.test(entry.title)) continue;
      const secs = await duration(entry.videoId);
      // Datacenter runners usually cannot read duration; only reject a short
      // video when the duration was actually known.
      if (secs && secs < ch.min) continue;
      if (!(await embeddable(entry.videoId))) continue;
      const thumb = `https://i.ytimg.com/vi/${entry.videoId}/hqdefault.jpg`;
      all.push({
        id: entry.videoId,
        category: ch.category,
        title: entry.title,
        channel: ch.id,
        duration: secs,
        published: entry.published,
        thumb,
      });
      kept++;
    }
    console.log(`${ch.category} ${ch.id}: ${kept}`);
  }

  // Deduplicate (some channels re-post the same video).
  const seen = new Set();
  const items = all.filter((x) => (seen.has(x.id) ? false : (seen.add(x.id), true)));
  if (items.length < MIN_ITEMS) {
    throw new Error(`solo ${items.length} videos (< ${MIN_ITEMS}); no se publica`);
  }
  const counts = {};
  for (const x of items) counts[x.category] = (counts[x.category] || 0) + 1;
  const data = {
    generated_at: new Date().toISOString(),
    source: 'youtube-official-curated',
    categories: CATEGORY_NAMES,
    counts,
    items,
  };
  await mkdir('dist', { recursive: true });
  await writeFile('dist/youtube.json', JSON.stringify(data));
  console.log(`OK: ${items.length} videos`, JSON.stringify(counts));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
