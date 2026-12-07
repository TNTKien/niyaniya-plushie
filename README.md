# Pat Plushies :3

A single-page Blue Archive & Sensei plushie fan project, built with Vue 3, Vite, Bun and [Animate UI for Vue](https://animate-ui.com/docs/vue).

## Features

- Large, distraction-free interactive stage with a strip of 13 circular plushie avatars; no page reloads.
- Tap/click, Space or Enter to pat; hold and drag to rub using the original five-frame hand sprite and squish animation.
- Original two squeak sounds on taps and four random Japanese voice lines per student (10 students). Generic rub sound clips have been removed; rubbing can still trigger student voices, and plushies without voices rub silently.
- Independent persistent counters, saved character selection and mute setting; existing counter storage keys are unchanged.
- Light/dark toggle, system theme option, optional counter, fullscreen (with a focus-mode fallback) and reduced-motion support.
- Old numbered links select the corresponding plushie and normalize to the root URL.
- All remaining media is local.

## Development

Use Bun 1.4.4 or newer. Node.js 22.12+ is still required by the Vite/Wrangler CLI toolchain (Bun respects their Node shebangs).

```sh
bun install
bun run dev
bun test
bun run build
bun run preview
```

Commit the generated `bun.lock` after the first successful installation; then use `bun install --frozen-lockfile` for reproducible installs.

## Cloudflare Workers

The app is client-side only. Wrangler serves the built `dist` directory using Workers Static Assets, without a backend.

```sh
bunx wrangler login
bun run deploy
```

For an existing Git-based Workers deployment, update the build settings:

| Setting | Value |
| --- | --- |
| Root directory | repository root |
| Build command | `bun install && bun run build` |
| Deploy command | `bunx wrangler deploy` |
| Production branch | `main` |
| Build variable | `SKIP_DEPENDENCY_INSTALL=1` |
| Build variable (optional; also pinned in package.json) | `BUN_VERSION=1.4.4` |

The explicit install plus `SKIP_DEPENDENCY_INSTALL` avoids npm auto-install. Once `bun.lock` is committed, use `bun install --frozen-lockfile && bun run build`. See [Workers build image](https://developers.cloudflare.com/workers/ci-cd/builds/build-image/).

## Adding a plushie

Add an entry to `src/plushies.js`, an image to `public/assets`, and optional voice files under `public/assets/voices/<id>/`. Update manifest tests when adding or removing characters. Blue Archive and associated artwork/voices belong to their respective owners.
