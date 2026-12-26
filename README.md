# yammbo-iptv

Cloudflare Worker with two Stremio addons for the Yammbo TV web app:

- `/iptv/*`: live TV channels listed by [iptv-org](https://github.com/iptv-org/iptv).
- `/extras/*`: free official sources (curated YouTube official channels,
  Archive.org public-domain classics and legal free-service links) plus
  fallback streams for CO-MX ids from Cuevana, PelisPlus, LaMovie and Latanime.

The video goes straight from the source to the viewer. Provider HLS is proxied
through this Worker only to inject the Referer/Origin the hosters require; no
video touches the VPS. The service itself only serves small JSON.

## How the data is generated

`scripts/build.mjs` (Node 20, no dependencies) downloads the iptv-org API and
probes every candidate stream the way a browser would: HTTPS only, playlist,
first variant and first segment must answer with open CORS
(`*` or `https://tv.yammbo.com`), and the stream must not need a custom
User-Agent or Referer. It keeps up to 3 working streams per channel and writes
`dist/channels.json` and `dist/report.json` (failure counts by reason).

A daily GitHub Action (`.github/workflows/build-data.yml`) runs it and
force-pushes `dist/` as a single commit to the orphan branch `data`; the Worker
reads `channels.json` from there (`DATA_URL` in `wrangler.toml`).

The same Action runs `scripts/build-youtube.mjs`: curated official channels
(RSS + oEmbed, duration when available) → `youtube.json` (`YT_DATA_URL`). No
YouTube API key is used. Only videos that allow embedding are kept.

Third-party provider code and licenses are listed in `NOTICE.md`.

Env vars: `LIMIT=N` probes N random candidates (local tests),
`PROBE_CONCURRENCY` (default 48).

## Local testing

```sh
LIMIT=400 node scripts/build.mjs
python3 -m http.server 8799 --bind 127.0.0.1 --directory dist &
npx wrangler dev --port 8798 --var DATA_URL:http://127.0.0.1:8799/channels.json
curl http://127.0.0.1:8798/iptv/manifest.json
```

Routes work with or without the `/iptv` prefix. The route
`tv.yammbo.com/iptv/*` is not configured yet.
