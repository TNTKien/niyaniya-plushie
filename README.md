# Pat Plushies :3

A cozy little web app for patting Blue Archive plushies. Pick a plushie, click or drag to pet it, and hear its voice.

## Development

Requires Bun 1.4.4+ and Node.js 22.12+.

```sh
bun install
bun run dev
```

Run `bun test` to test, or `bun run build` to build.

## Add a plushie

Add a lowercase kebab-case PNG to `public/assets/<id>-plushie.png` and any number of optional MP3s to `public/assets/voices/<id>/`. For example, `aris-plushie.png` and `voices/aris/0.mp3`.

The name is derived from the ID. Existing characters keep their order; new ones are appended alphabetically. Restart the dev server or rebuild to discover changes. No code or test edits needed.

## Deploy

Deploy to Cloudflare Workers:

```sh
bunx wrangler login
bun run deploy
```

For Workers Builds, set `SKIP_DEPENDENCY_INSTALL=1`, use `bun install && bun run build` as the build command and `bunx wrangler deploy` as the deploy command.

Blue Archive artwork and voices belong to their respective owners.
