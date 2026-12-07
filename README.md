# Kentwell Hall — concept redesign

A scroll-driven concept redesign of [kentwell.co.uk](https://www.kentwell.co.uk/), built as a
single static page for GitHub Pages. No build step, no framework, no runtime dependency on a CDN.

**This is a design concept. It is not affiliated with, commissioned by or endorsed by Kentwell Hall.**
The page carries a `noindex` tag and a visible prototype marker.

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

Kentwell's live site uses **IvyPresto Display** and **Degular Text**, both commercial licences
that cannot be self-hosted here. This prototype substitutes:

- **Bodoni Moda** for display (nearest free match for IvyPresto's high-contrast serif)
- **Figtree** for text (nearest free match for Degular)

Both load from Google Fonts. If the licences are available, swap the `--display` and `--text`
custom properties in `assets/css/site.css` and change the font link in `index.html`.

## The scroll chapters

1. **Entry veil** — the name is cut out of an oxblood field and opens the page
2. **Hero** — full-bleed hall with parallax
3. **Five centuries in five frames** — pinned editorial sequence, 1085 to today
4. **Step back in time** — display type with drifting vignettes
5. **What's On** — fourteen events on a pinned horizontal scroll
6. **Re-creation events** — `clip-path` opening from letterbox to full bleed
7. **The people who become Tudors** — dark story panel
8. **Walk through it** — 3D gallery corridor
9. **Paradise on earth** — word-by-word quotation reveal
10. **The estate** — 3D card carousel
11. **Plan your visit** — facts, map and the year at a glance
12. **Footer** — newsletter and navigation

## Accessibility and fallbacks

Every pinned chapter has a static layout. The page falls back to it when:

- the visitor has `prefers-reduced-motion: reduce` set
- JavaScript is unavailable
- GSAP fails to load

Below 860px the pinned sequences become ordinary stacked sections and the horizontal
events rail becomes a snap-scrolling carousel.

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
