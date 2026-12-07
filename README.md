# Pat Plushies :3

A small, single-page fan project for patting and rubbing Blue Archive & Sensei plushies. Reworked with Vue 3, Vite and [Animate UI for Vue](https://animate-ui.com/docs/vue).

## Features

- All 13 original plushies in one thumbnail picker; no navigation or reload.
- Click/tap, Space or Enter to pat; hold and drag to rub using the original five-frame hand sprite and squish animation.
- Original squeak/rub sounds and four random Japanese voice lines per student (10 students); voices do not overlap.
- Independent persistent counters, saved character selection and mute setting; existing counter storage keys are unchanged.
- System light/dark and reduced-motion preferences.
- Old numbered links select the corresponding plushie and are normalized to the root URL when served with SPA fallback.
- All original local assets; no external audio or image service.

## Development

Node.js 22.12+ (22 LTS recommended).

```sh
npm install
npm run dev
npm test
npm run build
npm run preview
```

## Cloudflare Workers

The app is client-side only. Wrangler serves the built `dist` directory as Workers Static Assets; no custom Worker script, backend, KV or database is needed.

```sh
npx wrangler login
npm run deploy
```

For Git-based deployment, create a Workers application in Cloudflare, connect this repository, and configure:

| Setting | Value |
| --- | --- |
| Root directory | repository root |
| Build command | `npm run build` |
| Deploy command | `npx wrangler deploy` |
| Production branch | `main` (or your desired branch) |
| Node.js | 22.12+ |

Adjust `name` in `wrangler.jsonc` if needed. The application is not deployed automatically by this repository.

## Adding a plushie

Add an entry to `src/plushies.js`, an image to `public/assets`, and optional voice files under `public/assets/voices/<id>/`. Update the manifest tests when adding or removing characters. The original assets and their attribution remain with the upstream project. Blue Archive and associated artwork/voices belong to their respective owners.
