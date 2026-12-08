# Design

The visual system for the shared pages: the homepage, About, the Index, the 404, and
the footer. Entry pages own their own visual systems and are designed with the owner
one section at a time, so nothing here binds them beyond the shared dither and an
obvious way back.

Exact values live in `src/styles/global.css` (tokens, variables, variants, utilities)
and `docs/ARCHITECTURE.md` explains how to use them. This file explains what the system
is for and why, so a new piece fits without being copied from another page. When this
file and the CSS disagree, the CSS is right; fix this file.

## Character

A printed archive. Typography carries the identity: heavy condensed caps and an upright
serif give ordinary titles their own compositions, while quiet body copy and small
labels keep the reading path clear. Warm charcoal and paper sit beneath dramatic changes
in scale and alignment. Character comes from the material Tristan publishes, a few
dithered images, and printed-matter details such as a colophon, a ruled frame, and a
terminal listing. It never comes from a themed costume (a newspaper, a museum, a
scrapbook, or a subject like coastlines or travel), because the archive holds every
kind of material and no one subject should own it.

Each page gets its own composition. Borrow the system, not another page's layout.

## Colour

Two surfaces, charcoal and paper, and nothing else at rest.

- **Charcoal** `#292824`: the default surface, and text on paper.
- **Paper** `#f2f0e9`: the light surface, and text on charcoal.
- **Muted** (`muted`): supporting text. `#b8b5aa` on charcoal (also the globe's ink),
  `#67645b` on paper.
- **Rule** (`rule`): structural hairlines. `#55534b` on charcoal, `#c9c6bb` on paper.
- **Dim** (`dim`, `#6c6a62`): the dithered echo behind the Favorites and Index titles,
  and their hover dimming.

The `paper` utility flips a section to the light surface and swaps `muted` and `rule`
for their on-paper values, so always use the tokens rather than hex values. Each page
fixes its own surface order: the homepage alternates, About stays mostly on paper, the
Index stays on charcoal, and the footer is always charcoal. Visitors don't choose a
theme.

**Colour belongs to entries.** The only colour on a shared page is an entry's `colour`
from its `entry.json`. It appears on the Index while that entry's row is active and
carries through the sweep into its page, led by up to three `accents` taken from the
entry's own Index scene. Keeping everything else monochrome is what makes that moment
land.

## Typography

- **Display:** Barlow Condensed 800, caps.
- **Serif:** Marcellus 400, always upright. It has no italic, so emphasis switches face
  instead (the quote's "experience itself" is set in Barlow caps).
- **Body and labels:** Arial, Helvetica, sans-serif.
- **Mono:** the ui-monospace stack, for terminal voices: About's log, Recents, Index
  row dates, the colophon label, quote marks.
- **Script:** Mrs Saint Delafield, only as a signature: Douglas in the hero,
  "briefly" in About's heading, and the colophon's "Tristan". Its rarity is what makes
  it read as handwriting, so don't add more.

The three webfonts load from `@fontsource` at the needed weights, with no preloads or
manual copies. This website's entry page also loads Inter, Oswald, and Nunito Sans for
its chapters on the site's old versions; nothing else uses them.

Scale contrast between Barlow caps and Marcellus is the main tool:

- **Display** (`calc(23 * var(--vw))`, line height 0.8): INDEX. The hero name runs
  larger, at 27 `--vw`, shrinking to fit one screen height but never below 21 `--vw`;
  the globe and Douglas scale with it.
- **Headline** (`max(76px, calc(12 * var(--vw)))`): FAVORITES. Poster titles size
  themselves from their character count to fill most of the row.
- **Lead** (`clamp(28px, 2.9vw, 50px)`, Marcellus): About's two-sentence line.
- **Index titles** (Barlow and Marcellus, alternating): 14% of the list's width on every
  desktop row, never set by a title's length, so long titles wrap rather than shrink. In
  the deck, as large as the longest word allows, capped by screen height.
- **Body** (`text-body`, line height 1.65; 17px on the homepage at phone width): hero
  intro, hero links, About paragraphs.
- **Note** (15px, muted): About's captions, footnotes, and secondary links.
- **Label** (13px, muted): every small caption. Mono labels add 0.14em tracking and caps.

## Layout

- **One grid.** Every homepage section sits on four equal columns. Content past column
  1 starts `--col-inset` after its column line. Asymmetry is deliberate and sits on
  this grid, which keeps varied compositions readable.
- **No maximum width.** The site scales with the screen at any size. `--vw` is
  `min(1vw, 2.4vh)`: `1vw` up to about 21:9, then following the height. Display type and
  imagery use `calc(N * var(--vw))` with no ceiling, and `--gutter` is 5% of the frame,
  growing to centre it on ultrawide screens. Body text, labels, and spacing keep small
  caps so copy never grows past a comfortable reading size. Backgrounds and rules run
  edge to edge.
- **Rhythm.** Every section uses `--section-space` top and bottom.
- **One breakpoint**, at 700px (`phone:`). Phones keep every idea and its scale:
  display type fills the width between the gutters (TRISTAN and KENNEDY, FAVORITES.,
  each poster title by its longest word) rather than shrinking to a fixed vw. Grids
  stack and compositions reorder rather than shrink. Rotation is fine where it buys
  scale, like the poster dates and tags running vertically beside their titles. The
  Index has its own split (`deck:` and `list:`) at 1100px and on touch.
- **First screen.** About and the Index open as posters: the title locks to the foot of
  the screen with its image rising above it, content starts past the fold, and both are
  capped by screen height so they fit on laptops.
- Standalone links are at least 44px tall.

## Depth and shape

Flat, square, and unboxed. Depth comes from tonal sections, type scale, rules, and a few
deliberate overlaps: Douglas over TRISTAN, the name over the globe, the quote over the
apple's shaded side. Overlaps land hardest when they're rare, so each one needs a
reason. Text that crosses imagery or the git log gets a paper outline or halo rather
than a box, and Index titles carry a charcoal outline that only shows once a scene runs
behind them.

Rules mark meaningful boundaries. A hairline opens Favorites. Heavy rules
(`clamp(6px, 0.8vw, 14px)`) run from the About, Favorites, and Index headings to the
screen edge. The closing scene is the only box: a `clamp(2px, 0.2vw, 3px)` charcoal
frame that the apple breaks.

## Dithered imagery

Every dithered piece uses whole `--dot` pixels (3px, 2px on phones), the shared 4×4
Bayer threshold with fixed 15% jitter, and one upper-left sun, so light agrees with
shadows that fall down and to the right. Photos are mirrored or chosen so their light
agrees. Static PNG frames show before JavaScript and under reduced motion. Ours stay
coarse and two-ink; henry.codes' fine engravings and skyline footer are its own.

- **Globe:** muted ink behind the hero name, Rogers marked by a charcoal dot.
- **Apple:** charcoal on a paper silhouette beside the quote, floating above the page
  and casting its silhouette down and to the right in the Favorites' dim checker.
- **About portrait:** charcoal on a paper silhouette, from a photo.
- **Index hand:** the same treatment, God's arm from _The Creation of Adam_ reaching
  down from the top right, an index finger answering the portrait.
- **About record:** muted ink on charcoal, half out of its dithered sleeve, its label
  turning at 33⅓ rpm while the sheen stays put under the sun.
- **About map:** a small charcoal plane with a paper halo flies a dashed route through
  every place the owner has lived.

## Components

- **Text links.** Underlined at 1px, thickening to 2px on hover and focus (`link`).
  Index rows and titles never underline.
- **Heading rules.** About's script lockup ("Me," in Marcellus, with "briefly" in the
  script across it) and INDEX. run their rules right. Favorites mirrors it, with the rule
  running in from the left to right-aligned caps.
- **Poster rows** (Favorites). Alternating Barlow caps (odd) and Marcellus (even, set
  right). Each has a misregistered dithered shadow, a dithered trail repeating off the
  screen edge, and the date and tags stacked at cap height in the same lowercase mono as
  Index rows. Hover nudges the echoes and dims the other rows.
- **Index rows.** One unbroken scroll, one entry per line, no year breaks. On a wide
  screen with a mouse every title is the same size, in a box centred on one wiggly wave
  down the page, with its lowercase mono date and tags stacked after the last word.
  Faces and the wave count from the oldest entry so new entries never reshuffle old
  rows. Touch screens and anything under 1100px get a deck: each title snaps gently to
  the middle of the screen with the next peeking in from below, sides alternating like
  Favorites, evenly spaced, each title as large as it fits with its scene open behind
  it, and a mono folio (`03 / 06`, date, first tag) right under it. On desktop the same
  counter tops the stacked date and tags. A count sits under the INDEX. rule, and the
  list closes with a terminal line and `$ cd ~`.
- **Peeks** (Index scenes). With a mouse, only a row's text hovers and clicks; on touch,
  the row at a reading line 40% down the screen opens by itself and the whole row taps.
  Every title rests on a misregistered dithered shadow. The active row dims the others,
  moves its shadow further out in its colour, and opens its scene: a small animated scene
  on the shared threshold and `--dot`, rising from behind the title and fading at a
  rough organic edge. Each scene is its own, small like Maine's, and unmistakably about
  its entry. An entry without one gets a boiling splat of its colour, or stays type only.
- **Terminal listing.** Recents and About's log: a `$` prompt, short rows, and a
  blinking block cursor (still under reduced motion). Recents' command is its header
  and types itself out before its rows print.
- **Colophon footer.** On every page: centred and small under three dithered diamonds,
  with a mono "COLOPHON" label, a Marcellus note on how the site is made, the latest
  commit and change count, one row of links, a script signature, and a small line with
  the copyright, live clock, RSS feed, and Back to top.

## Motion

Motion is mostly sideways, plays once, and disappears under reduced motion. Nothing is
tied to scroll position. Index scenes are the one deliberate loop, running only while
their row is active.

- **Entrances.** The hero loads in with CSS (name halves wiped from opposite sides,
  Douglas written left to right, globe fading up, intro rising). Other sections play a
  one-time sideways entrance when they come into view (`src/lib/reveal.ts`), staggered
  so each unfolds in order.
- **Index to entry.** A dithered splash (`src/lib/sweep.ts`): a splotch spreads from the
  click on the shared threshold and `--dot`, its `accents` crawling in as mottled patches
  along the edge while its `colour` fills in behind (0.72s, accelerating). The entry page
  loads under the cover and opens through the same splotch from the same spot (0.82s,
  decelerating).
- **Every other link.** A plain cross-document View Transition: the old page slides out
  left as the new one slides in from the right, reversed on Back (0.22s). Browsers
  without cross-document View Transitions just load the page.

An inline head script and an inlined `html[data-sweep]` rule keep an arriving entry page
covered before first paint, skip the slide under it, and hold its CSS animations on
their first frame until the clear starts. The clear advances frame by frame (no frame
counts for more than 1/30s), so a busy page start still shows every step. The curtain is
pinned to the viewport so it never adds a scrollbar. Reduced motion gets neither the
sweep nor the slide. The sweep skips modified clicks, new tabs, downloads, files, and
same-page links, and a stalled load uncovers the page after 4s. Back and Forward never
sweep, because the browser can't delay leaving and only half could play. Astro prefetches
links so the next page is usually ready first.

## Tried and rejected

Don't bring these back without the owner.

- A fixed 2400px maximum width with the gutter growing past it: widescreen monitors got
  a centred column.
- For the sweep: rings of one colour after another (too many flashes), a clip-path wipe,
  a crossfade, charcoal or paper chosen by page, a single grey wash for every plain link,
  a charcoal sheet sweeping left to right, and a splash coloured by the background under
  the click.
- The dithered splash on every link: too much once the site already slides sideways in
  so many places.
