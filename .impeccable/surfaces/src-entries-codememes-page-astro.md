---
version: 1
slug: "src-entries-codememes-page-astro"
primary_target: "src/entries/codememes/Page.astro"
related_targets: ["src/entries/codememes"]
---

# Codememes

Scope: the entry page at `/index/codememes/` and its Index scene. Visitor mode: Read.
Status: first build 2026-11-16 from the owner's brief: say what the project is, then a
longer section on it being entirely vibe coded (he's a professional software engineer,
it's interesting how fast things get made now), then the future of the career as
questions only (no answers, and the owner leans pessimistic), then that it generated
assets he couldn't come close to making himself. Not yet reviewed section by section
with the owner.

## Direction contract

THESIS: A game-night project that turns into a question about the job. The page starts
light and ends on a question it doesn't answer.

OWN-WORLD: The game's own charcoal table with its two team colours, blue `#0badd7` and
coral `#ff6247`, used only on the title, the card outlines, and the Index scene. Barlow
Condensed title, Marcellus for headings and the questions, site body type for prose.

STORY: What the game is and how it's played, with links to play it and to the source.
Then "I didn't write any of it": the timeline from the commit history (Sunday October 4
to Tuesday October 6), what got built, and the scale. Then "So what's the job?", a
numbered list of questions only. Then "It drew the cards too": the generated cover art,
and a grid of eight of the 26 covers. It ends on one more question and `$ cd ..`.

FIRST VIEWPORT: Charcoal. `$ cd ..` and the date line, a split blue and coral
CODEMEMES, and a one-line Marcellus lede.

INDEX SCENE: A five-by-five board drawn behind the title. Cards start as dim dithered
faces and flip one at a time to red, blue, neutral, or the black assassin, then the board
resets. The key is shuffled per row seed.

## Facts and sources

Everything on the page comes from the public repository: commit times, line counts
(`src/` and `worker/`), documentation word count, the clue rule, the 72-card deck, the
26 covers and their prompts in `docs/assets/shipping-art.json` (including the Doge
"absolutely no clothes" correction), and the live game at
codememes.tristan-kennedy.workers.dev. Covers are image-model edits of the original
game's card art; the meme pictures in the deck and the background faces were sourced,
not generated, and the page doesn't claim otherwise.
