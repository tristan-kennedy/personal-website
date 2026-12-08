# AGENTS.md

Tristan Kennedy's personal archive: Astro, Tailwind CSS v4, static on Cloudflare Workers (static assets), plus one Durable Object for Open Court.

## Read first

- `docs/PRODUCT.md`: what the site is for, the content model, and constraints.
- `docs/DESIGN.md`: the visual system. Read it before any interface change.
- `docs/ARCHITECTURE.md`: file layout, packages, and styling conventions.

## Docs

- Docs describe how things are now, in as few words as possible. They are not a changelog or a feature tour.
- If a change makes a sentence in a doc false, fix or delete that sentence in the same change. Don't add sections, examples or detail while you're there.
- Anything else worth keeping (a lesson, the story behind a decision, a possible doc addition) goes as one dated line at the end of `docs/LOG.md`. Create it if it's missing. The owner folds the log into the docs from time to time.
- Product direction, business and marketing notes live in the owner's Obsidian vault at `~/Vault/Projects/Personal Website/`. Read them when they help and they're available; they won't exist on remote machines.

## Rules

- Style with inline Tailwind utilities. Extend `src/styles/global.css` only for shared tokens, variants, or utilities a class can't express.
- Keep comments to a minimum. Name things well instead.
- Personal details live in `src/lib/site.ts`. Never hard-code them elsewhere.
- Every dithered piece uses the shared threshold, sun, and `--dot`.
- Everything for one entry lives in `src/entries/<slug>/`. The top level holds only `entry.json`, `peek.ts`, and `Page.astro`. Files go in `assets/`, code the page or peek uses goes in `components/`, and each folder exists only when needed. See "Entry folders" in `docs/ARCHITECTURE.md`.
- Keep keyboard focus, reduced-motion paths, and content before JavaScript working.
- Don't design entry pages, restore rejected ideas, or change an entry's Index scene without working through it with the owner section by section.
- Call catalog records "entries" and their destinations "pages", never "worlds".
- Don't invent content (trips, photos, stories, metrics).
- Never add, remove, or change an entry's `featured` number unless the owner asks. It sets the homepage Favorites.
- No redirects for retired pages, compatibility aliases, route-existence checks, or publication filters.
- No tests unless asked. Run `pnpm build` and check the pages in a browser.
- Keep changes scoped and preserve unrelated work.
- Internal links end in a slash. Cloudflare treats bare `/index` as the homepage, so `public/_redirects` sends it to `/index/`.
- Commit subjects are public: the About log and the colophon show them. Keep them short and plain, and say what changed. No jokes, wordplay, or emoji. Examples: "Add resume", "Fix build", "New favicons and bug fixes".
