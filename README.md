# Tristan Kennedy’s personal website

A personal archive built with Astro and Tailwind CSS.

```sh
pnpm install --frozen-lockfile
pnpm dev
pnpm build
```

Cloudflare Workers Builds runs `pnpm build` and serves `dist/` (see `wrangler.jsonc`), plus the
Open Court Worker on `/api/*`. The Typst résumé
in `resume/` is compiled to `/resume.pdf` during the build.

Each entry is a folder in `src/entries/`, with its metadata in `entry.json`:

```json
{
  "title": "Puerto Rico",
  "date": "2026-08",
  "keywords": ["Travel", "Scrapbook"]
}
```

- Product intent: [docs/PRODUCT.md](docs/PRODUCT.md)
- Visual system: [docs/DESIGN.md](docs/DESIGN.md)
- Code layout and conventions: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)
