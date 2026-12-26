// Builds dist/youtube.json: curated official YouTube channels only.
// No API key: channel RSS feeds + watch-page duration + oEmbed embed check.
import { mkdir, writeFile } from 'node:fs/promises';

const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const TIMEOUT_MS = 15000;
const MAX_PER_CHANNEL = 8;
const MIN_ITEMS = 80;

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
      headers: { 'User-Agent': UA, 'Accept-Language': 'es-MX,es;q=0.9,en;q=0.8' },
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
  const html = await get(`https://www.youtube.com/watch?v=${videoId}`);
  if (!html) return 0;
  const m = /"lengthSeconds":"(\d+)"/.exec(html);
  return m ? parseInt(m[1], 10) : 0;
}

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
      const secs = await duration(entry.videoId);
      if (!secs || secs < ch.min) continue;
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
