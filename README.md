# Tristan Kennedy’s personal website

A personal archive built with Astro and Tailwind CSS.

```sh
mise install   # Node 26 and pnpm 10.32.1, from mise.toml
mise run dev   # installs dependencies, then starts http://localhost:4321
mise run build
```

Without mise, use Node 22.13+ and `pnpm install --frozen-lockfile`, `pnpm dev`, `pnpm build`.

Cloudflare Workers Builds runs `pnpm build` and serves `dist/` (see `wrangler.jsonc`), plus one
Worker for Open Court and the AI agent routes. The Typst résumé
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
