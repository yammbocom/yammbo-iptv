# yammbo-iptv

Cloudflare Worker serving two Stremio addons for Yammbo TV:

| Route | Addon |
| --- | --- |
| `/iptv/*` | Live TV from the public iptv-org list |
| `/extras/*` | YouTube films, documentaries and complete series, classic films and fallback streams for CO-MX ids |

The video plays in the viewer's browser. The Worker serves JSON; only provider
HLS is proxied (to inject `Referer`/`Origin`). No VPS is involved.

## Live TV data

`scripts/build.mjs` downloads the iptv-org API and probes candidates the way a
browser would: HTTPS only, playlist + highest HLS variant + first segment,
open CORS, no required UA/Referer. It records the effective height and emits
quality/height/`hd`/`full_hd`. Up to 3 working streams per channel, best first.

Catalogs include `iptv-fullhd` (1080p+) and `iptv-hd` (720p+). Featured and
type catalogs rank higher resolution first.

## YouTube data

`scripts/build-youtube.mjs` writes `youtube.json` (`version: 2`) without an API
key. Films and documentaries come from the channels listed in the script; series
and anime from the playlists in `scripts/youtube-series.mjs`, grouped as one show
with numbered episodes. Every film and every episode is checked on
the embed page as `yammbo.tv`; what YouTube does not let us embed is left out.
Films use their 16:9 thumbnail, series the poster of their IMDb id.

If a run finds too little, the previous file is published again.

## Extras addon

- `GET /extras/manifest.json`
- Catalogs: `extra-yt-movies`, `extra-yt-anime`, `extra-yt-series`,
  `extra-yt-docs`, `extra-archive` (`src/extras/classics.ts`, picked by hand)
- `GET /extras/official.json`: `comx:<tmdb>` or IMDb id -> our own series or
  classic (`src/extras/tmdb.ts` holds the TMDB ids: add new titles there)
- `GET /extras/meta/(movie|series)/<id>.json`
- `GET /extras/stream/(movie|series)/<id>.json`
- `GET /extras/hls?u=<b64url>&r=<b64 referer>&o=<b64 origin>`

ID prefixes: `extras:` (`yt:`, `ytlist:`, `archive:`, `comx:`).
Provider order for `comx`: PelisPlus, LaMovie, Latanime, Cuevana. They run in
parallel with a 22 s cap and Range/video validation; up to 24 streams.

HLS proxy rewrites playlists, variants, keys, maps and I-FRAMES, passes Range
and content headers, and only allows http(s) upstreams. It is not signed yet.

## Data branch / environment

`.github/workflows/build-data.yml` runs both builders twice daily and
force-pushes `dist/` (channels, report, youtube) to the orphan `data` branch.

Worker vars:

- `DATA_URL` — `.../data/channels.json`
- `YT_DATA_URL` — `.../data/youtube.json`

Provider code and GPL-3.0 credits: `NOTICE.md`.

## Local test

```sh
LIMIT=400 UV_THREADPOOL_SIZE=128 node scripts/build.mjs
node scripts/build-youtube.mjs
npx wrangler dev --port 8798
curl 'http://127.0.0.1:8798/iptv/manifest.json'
curl 'http://127.0.0.1:8798/extras/manifest.json'
```

## Deploy

```sh
git pull --ff-only
npm install
./deploy.sh
```

`wrangler.toml` routes `/iptv/*` and `/extras/*` on `yammbo.tv`,
`www.yammbo.tv` and `tv.yammbo.com`.

## Known limits

- Provider quality depends on each source; the main provider has no quality
  parameter.
- Cuevana/VOE can return 403 by network; PelisPlus is first.
- Proxy has no URL signing, host allowlist, segment cache or per-IP limits.
- YouTube applies its own country blocks; the build only sees the runner's.
- Some classics are only available in 480p.
