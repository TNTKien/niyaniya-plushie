# Pat Plushies :3

A cozy little web app for patting Blue Archive plushies. Pick a plushie, click or drag to pet it, and hear its voice.

Built with Vue, Vite, Bun and [Animate UI](https://animate-ui.com/docs/vue).

## Development

Requires Bun 1.4.4+ and Node.js 22.12+.

```sh
bun install
bun run dev
```

Run `bun test` to test, or `bun run build` to build.

## Deploy

Deploy to Cloudflare Workers:

```sh
bunx wrangler login
bun run deploy
```

For Workers Builds, set `SKIP_DEPENDENCY_INSTALL=1`, use `bun install && bun run build` as the build command and `bunx wrangler deploy` as the deploy command.

Blue Archive artwork and voices belong to their respective owners.
