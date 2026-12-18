# Buildili website

The new website for [buildili.com](https://buildili.com): building, renovation
and finishing work for private clients in Algeria. Arabic, right to left.

It is a plain static site: HTML, CSS and JavaScript. There is no build
step and nothing to install.

## Pages

Each service has its own page with its own scroll-built illustration. The
project form on each page is the same and sends the right project type.

| Page | Illustration |
| --- | --- |
| `index.html` | Homepage: an R+1 villa is built, from foundation to keys |
| `villa/` | Building a villa or house: the same villa |
| `apartment/` | Apartment renovation: a flat is surveyed, stripped, rewired, plastered, painted and fitted |
| `interior/` | Interior finishing: one room gets a plaster ceiling, lighting, paint, parquet and furniture |
| `planning/` | Plans and permits: a plan sheet is drawn, dimensioned, stamped and handed over |
| `calculator/` | Cost calculator: the structure being priced (platform, columns, slabs) is drawn and rebuilt as the floors change, from R up to R+40 |

## What is in it

| Path | What it does |
| --- | --- |
| `assets/css/style.css` | All styles: colours, type, cards, brushed-steel edges, calculator, page transitions |
| `assets/js/site.js` | Shared motion: smooth scrolling, the pinned hero, phase rail, page-load entrance, steps rail, progress ring, and the brick that drops where you click |
| `assets/js/scene-villa.js`, `scene-apartment.js`, `scene-interior.js`, `scene-planning.js` | One illustration each, drawn in SVG |
| `assets/js/calculator.js` | The calculator page: runs the estimate and draws the building to match |
| `assets/vendor/buildili-calculator.js`, `buildili-calculator-config.js` | Buildili's own price engine and price list, copied from the current site |
| `assets/js/main.js` | Mobile menu and footer year |
| `assets/img/logo.svg`, `logo-blue.svg`, `logo-mark.svg` | The Buildili logo as SVG: yellow tile, blue tile, and the mark on its own |
| `assets/img/favicon.svg`, `apple-touch-icon.png` | Browser tab and phone home-screen icons |
| `assets/img/brand/` | The original logo files |
| `.github/workflows/pages.yml` | Publishes the site to GitHub Pages on every push to `main` |
| `.specify/`, `.claude/` | [Spec Kit](https://github.com/github/spec-kit) setup for planning future changes with Claude Code |

Motion uses [GSAP](https://gsap.com) with ScrollTrigger, and smooth scrolling uses
[Lenis](https://lenis.darkroom.engineering), all loaded from a CDN.

### The illustrations

The first part of each illustration plays as the page loads, so the visitor
never scrolls over an empty scene. The rest is tied to scrolling and takes
about one screen of scroll; if the visitor scrolls early, the opening part
jumps to its end. In browsers that support it (Chrome, Edge, Safari 18+) the
illustration carries over smoothly when moving between pages.

### Prices

The calculator uses the same engine and price list as the current site, in
its simple mode (structure only: platform, columns, slabs). When prices
change on buildili.com, copy the new `calculator.js` and price list into
`assets/vendor/`; keep the line `window.BuildiliCalculator = calculator;` in
the engine file.

## Run it on your computer

Open `index.html` in a browser, or serve the folder so it behaves like the real site:

```powershell
python -m http.server 8080
```

Then open http://localhost:8080.

## Put it on GitHub and test it

1. Create an empty repository on GitHub, for example `buildili-site`.
2. Push this folder to it:

   ```powershell
   git remote add origin https://github.com/<your-account>/buildili-site.git
   git push -u origin main
   ```

3. On GitHub, open **Settings → Pages** and set **Source** to **GitHub Actions**.
4. Each push to `main` publishes the site. The address appears in the
   **Actions** tab and under **Settings → Pages**, usually
   `https://<your-account>.github.io/buildili-site/`.

## Go live on buildili.com

When the test version is approved, either point the domain at GitHub Pages
(**Settings → Pages → Custom domain**, then update the DNS records at your
registrar), or upload `index.html`, the page folders and the `assets` folder to your current host.

## Things to know

- **Links to other pages** (add project, detailed calculator, tracking,
  representatives, contact, privacy, terms) go to the existing pages on
  `https://buildili.com/`.
  The project form sends `q` (the description) and `wilaya` to
  `https://buildili.com/add-project/`, the same as the current site.
- **Fonts** load from Google Fonts: Tajawal for headings, IBM Plex Sans Arabic for text, Poppins for Latin.
- **Reduced motion**: visitors who turn off animations in their system settings
  see each finished illustration, normal scrolling and no tap effect. Add `?motion` to the
  address to preview the animations on such a device.
- **Tracking card** figures (58%, 1,680,000 DZD) are an example and are labelled as one.
