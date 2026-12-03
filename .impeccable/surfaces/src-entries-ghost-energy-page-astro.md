---
version: 1
slug: "src-entries-ghost-energy-page-astro"
primary_target: "src/entries/ghost-energy/Page.astro"
related_targets: ["src/entries/ghost-energy"]
---

# Ghost Energy tier list

Scope: the entry page at `/index/ghost-energy/` and its Index scene. Visitor mode: Skim.
Status: redesigned 2026-12-02 with the owner. He ranked 15 cans and wrote a note for each,
then picked C, the tasting log, out of three directions built side by side (A, a night
cooler with frosted glass, and B, a drenched page with the ghost filling up as you
scroll, were dropped). He also had the "Every can so far" table removed: the notes live
in the log itself. He rejected a drawn ghost: the big ghost is Ghost's own mascot from its
logo (`components/ghost-logo.ts`), dithered on the shared threshold and `--dot`
(`components/ghost.ts`), with an SVG of it before JavaScript. He also had the can counts
removed and the retired cans shown in full colour rather than greyed out.

## Direction contract

THESIS: a tasting log, not a tier chart. The owner's notes are the content; each can gets
its moment on a stage instead of sitting in a grid of rows.

OWN-WORLD: charcoal log column beside a full-height stage that floods with the current
can's colour (text in charcoal or paper, whichever clears 4.5:1). On the stage: Ghost's
mascot, dithered in a blend of the flood and ink, its eyes in the ink colour following
the pointer; the can photo large and tilted; its tier letter as a giant outline stamp; the
can's name in Barlow at the foot, with its place and status on small charcoal and paper
chips under it. In the log: tier headers in the classic S-to-F colours, numbered
entries in Barlow caps with the note in body type.

STORY: GHOST, "Energy, ranked", one line on what this is, then every ranked can best
first with what the owner thinks of it, then the cans he hasn't tried.

FIRST VIEWPORT: stage on the left (55%), the ghost large on a backdrop flickering through
every flavor's colour like a fridge light; title and lede at the foot of the log column on
the right. Under reduced motion the backdrop holds still on the #1 can's colour. On phones the stage is a sticky top band and the log scrolls under it.

FORM: direction C of three, pinned by the owner; no concept roll ran, so there is no seed.

SIGNATURE: the entry nearest the middle of the screen takes the stage; hover and focus
preview any can, untried ones included ("?" stamp, "Not ranked yet").

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## Editing

Rankings live in `tiers` in `components/flavors.ts`, as flavor ids in order, and the
owner's notes in `reviews` there, in his words. Any flavor not in a tier shows as not
tried yet.

## Facts and sources

The flavor list was put together in December 2026 from retailer listings (H-E-B,
Walmart, Target, Kroger, GNC, Vitamin Shoppe), Sporked, PricePlow, Bevlab,
Energy Drink Mania, and Wikipedia. Retired: the Sour Patch Kids pair and Swedish Fish,
after the Mondelēz licence ended in 2025. Left out as unconfirmed: "Sour Punk Lemonade",
a "Bubblicious Bubblegum" separate from Original, and team-edition cans (Phillies, Cubs,
Peaches Basketball Edition), which are packaging rather than flavors.

Can photos (December 2026): 24 from drinkghost.com product images; Swedish Fish, both Sour
Patch Kids, Bubblicious Cotton Candy, Welch's Grape-Cran, and FaZe Pop from Kroger's
product images, by UPC; FaZe Up from a UK retailer's copy of the official render; Beyond
Berry (2024) and Wide Awake Watermelon from collector-site renders. The white-background
ones were cut out along their convex outline. Every can is 1208px tall. The `colour` fields are used by the table swatches and the
Index scene.
