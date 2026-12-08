# Kentwell Hall — concept redesign

A scroll-driven concept redesign of [kentwell.co.uk](https://www.kentwell.co.uk/), built as a
single static page for GitHub Pages. No build step, no framework, no runtime dependency on a CDN.

**This is a design concept. It is not affiliated with, commissioned by or endorsed by Kentwell Hall.**
The page carries a `noindex` tag.

## What's here

```
index.html              the whole page
assets/css/site.css     design system and all section styles
assets/js/site.js       the motion layer
assets/vendor/          GSAP 3.12.5, ScrollTrigger, Lenis 1.1.14 (vendored, not CDN)
assets/img/             images, WebP, roughly 6 MB total
```

## The design system

| Token | Value | Used for |
|---|---|---|
| `--night` | `#121212` | gallery and quote backgrounds |
| `--oxblood` | `#3A0E0E` | story panels |
| `--oxblood-deep` | `#2A0A0A` | entry veil, footer |
| `--parchment` | `#F2EDE3` | history and estate sections |
| `--paper` | `#FBF8F2` | events, visit |
| `--terracotta` | `#A74D4A` | the single accent |

Backgrounds alternate dark and light through the page so a twelve-section scroll never
becomes one long black tunnel.

### Typography

The whole page is set in **Google Sans Flex**, a free variable family from Google Fonts.
One family, one stylesheet request, no licence to buy and no domain-restricted kit.

```css
--display: "Google Sans Flex", "Helvetica Neue", Arial, sans-serif;
--text:    "Google Sans Flex", "Helvetica Neue", Arial, sans-serif;
```

It is loaded with the weight axis at `100..1000` and the width axis at `75..125`, so all
the hierarchy on the page comes from one file. Display type runs at weight 500 and a
slightly condensed width; body copy at 400.

The family ships **no italic face**, which suits the design: headings are a single weight
and a single colour, with no italic accents anywhere.

Kentwell's live site uses IvyPresto Display and Degular Text through Adobe Fonts. Those
kits are domain-restricted and cannot be reused here, which is why this prototype does not
depend on them. If you later want that pairing, create a Web Project at
[fonts.adobe.com](https://fonts.adobe.com) containing `ivypresto-display` and
`degular-text`, add the serving domain to it, link the kit in `index.html`, and point
`--display` at `"ivypresto-display"`. Nothing else needs to change.

## The scroll chapters

1. **Entry veil** — the name is cut out of an oxblood field and opens the page
2. **Hero** — full-bleed hall with parallax
3. **Five centuries in five frames** — pinned editorial sequence, 1085 to today
4. **Step back in time** — display type with drifting vignettes
5. **What's On** — fourteen events on a pinned horizontal scroll
6. **Re-creation events** — `clip-path` opening from letterbox to full bleed
7. **The people who become Tudors** — dark story panel
8. **Walk through it** — a pinned horizontal pan along a hung gallery wall; the picture
   nearest the centre of the room lifts and lights while the rest stay in shadow
9. **Paradise on earth** — word-by-word quotation reveal
10. **The estate** — six cards dealt from a stack into a readable arc
11. **Plan your visit** — facts, map and the year at a glance
12. **Footer** — newsletter and navigation

## Accessibility and fallbacks

Every pinned chapter has a static layout. The page falls back to it when:

- the visitor has `prefers-reduced-motion: reduce` set
- JavaScript is unavailable
- GSAP fails to load

Below 860px the pinned sequences become ordinary stacked sections, and the events rail
and gallery wall become snap-scrolling carousels.

## Running it locally

Any static server works. From the repository root:

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000`.

## Deploying to GitHub Pages

In the repository, go to **Settings → Pages**, set the source to **Deploy from a branch**,
pick this branch and the `/ (root)` folder, then save. A `.nojekyll` file is already present
so Jekyll will not interfere with the `assets` directory.

## Image credits

Photography belongs to Kentwell Hall and was taken from their public website for this concept.
Replace it with supplied originals before this page is shown to anyone outside the project.

## Building the pages

The site is generated from `src/` by a small zero-dependency Node script. Pages
share one layout and one set of partials, so the header, nav and footer exist in
exactly one place.

```
src/
  layout.html          the page shell, with {{title}} {{body}} {{header}} ... tokens
  partials/            header.html, footer.html, scripts.html, entry.html
  pages/               one file per page: a JSON config block, then the body
build.js               stitches them together and writes to the repo root
```

After editing anything under `src/`:

```bash
node build.js
```

The generated pages are written to the repo root and committed, so GitHub Pages
serves them directly with no build step of its own. Commit both the `src/` change
and the generated page.

Each page begins with its config:

```html
<!--config
{
  "out": "whats-on.html",
  "title": "What's On - Kentwell Hall",
  "description": "...",
  "nav": "whats-on"
}
-->
```

`nav` marks the matching header link as current. `entry: true` adds the opening
veil animation, which only the homepage uses. The build fails loudly on malformed
JSON, missing fields or unresolved tokens rather than writing a broken page.
