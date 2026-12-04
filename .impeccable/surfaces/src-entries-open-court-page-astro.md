---
version: 1
slug: "src-entries-open-court-page-astro"
primary_target: "src/entries/open-court/Page.astro"
related_targets: ["src/entries/open-court"]
---

# Open Court

Scope: the entry page at `/index/open-court`. Visitor mode: Play or watch, then a short
Read. Status: first build 2026-11-16 on the owner's go-ahead. Not yet reviewed section by
section with the owner.

## Direction contract

THESIS: One shared tennis court for everyone with the page open. You play the computer
alone; a second visitor takes the computer's place; everyone after that sits in the
stands, cheers, and waits. Winner stays on.

OWN-WORLD: A public park court at night. Near-black sky and trees, a blue and green hard
court with worn paint, chain-link fence, four floodlights. The light pools are dithered on
the shared threshold, and the game pixel is a whole multiple of `--dot`. Tennis-ball
yellow `#e8f23c` is the one loud accent (buttons, score, banners). One pixel face, a
hand-drawn 3×5 font in `components/sprites.ts`.

REFERENCES: Gameplay follows the feel of the GameDesign Flash tennis game at
freetennis.org (manual swing timing, arrows to aim at contact, first to three games).
The pixel-arcade mood is close to rally.seth-towe.com, but the setting, palette, crowd,
and name are deliberately different. Don't copy its stadium, sponsor boards, or name.

REAL CROWD: Every figure in the stands is a connected visitor, never filler. Empty
bleachers mean nobody is watching.

FIRST VIEWPORT: The court fills the screen. `← Index` and the date sit above it; Play,
Cheer, Step off, and Sound sit below. On touch screens a d-pad and a Swing button follow.

## Sections

- **Court.** `components/game.ts` (loop, input, rules, CPU control), `draw.ts` (projection,
  the lit scene, sprites, HUD), `physics.ts`, `cpu.ts`, `sound.ts`.
- **Server.** The site Worker (`src/worker.ts`) routes `/api/court` to the `Court` Durable Object (`court.ts`),
  which wraps `room.ts`: seats, the line, winner-stays rotation, cheers, and the score
  (`tennis.ts`). Clients send hits and positions; the player the ball is heading toward
  calls the point, and the room keeps score.
- **Copy.** Two short blocks: what the court is, and how to play. Placeholder voice;
  the owner should rewrite it.

## Accessibility

The canvas is focusable and keys only act while focus is on the court (or you're
seated). An `aria-live` line describes your seat and the score. Without JavaScript the
rules still read. Under reduced motion the court stays still until you interact, cheers
don't jump, and figures don't walk in.
