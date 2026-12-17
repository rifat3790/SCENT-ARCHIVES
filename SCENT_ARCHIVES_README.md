# Scent Archives — Theme Documentation

How the custom Scent Archives layer on top of **Minimog 5.8** works: the files, fonts, sizes, colors, animations and settings.
Read this before you edit the theme.

> The same text is stored inside the theme at `snippets/sa-readme.liquid`, in a Liquid comment block that never renders.
> So anyone who downloads the theme (Online Store → Themes → … → Download theme file) gets this guide.

---

## 1. Overview

| | |
|---|---|
| Base theme | Minimog OS 2.0 **v5.8.0** (FoxEcom). Stock Minimog files are still there and still drive product, cart and search logic. |
| Custom layer | Every custom file starts with **`sa-`** (sections, snippets, assets, CSS classes, CSS variables). Nothing collides with Minimog. |
| Design source | Figma. Desktop frame **1920px**, mobile frame **390px**. |
| Breakpoint | **≤1023px = mobile/tablet layout**, **≥1024px = desktop layout**. The header has its own breakpoint setting (default 768). |
| GemPages | Installed. Don't touch the `gp-*` / `*.gem-*` files. |
| Libraries (local, in `/assets`) | GSAP 3.13 (`gsap.min.js`), `ScrollTrigger.min.js`, `SplitText.min.js`, Lenis 1.3 (`lenis.min.js`). No CDN at runtime. The hero uses raw WebGL with no three.js. |

### Load order (`layout/theme.liquid`)
1. `<head>` → `render 'sa-head'`: fonts, brand CSS variables, `sa-base.css`, `window.SA_CONFIG`, then GSAP, ScrollTrigger, SplitText, Lenis and `sa-motion.js` (all `defer`).
2. `<body>` → `render 'sa-transition'` (page-transition curtain).
3. `sections 'header-group'` → `sa-header`.
4. `<main>`: the page template.
5. `sections 'footer-group'` → `sa-footer`.
6. `render 'cookie-banner'` (branded cookie card).

---

## 2. Fonts

| Role | Font | Where it comes from |
|---|---|---|
| **Script** (all big handwritten titles: hero "Scent Archives", "Archive 01", "The archive begins", footer wordmark, cart and cookie titles) | **Bickham Script Pro**, 400 | `.otf` in Shopify **Content → Files**. URL in *Theme settings → Scent Archives → Script font file URL* (`sa_script_font_url`). Loaded with `@font-face` + `<link rel="preload">` in `snippets/sa-head.liquid`. |
| Script fallback | Pinyon Script (Google Fonts) | Used only if Bickham fails. Toggle: `sa_script_fallback`. |
| **Sans** (headings, body, nav, buttons, labels) | **Arimo** 400 / 700 (Google Fonts) | Toggle: `sa_load_arimo`. |
| Minimog stock pages | Inter | Minimog's own font setting. Our sections don't use it. |

CSS variables (set in `sa-head.liquid`):
```css
--sa-font-script: "Bickham Script Pro", "Pinyon Script", "Snell Roundhand", cursive;
--sa-font-sans:   Arimo, "Helvetica Neue", Helvetica, Arial, sans-serif;
```
**To change the script font:** upload a `.woff2` / `.otf` to Files, paste its URL in *Script font file URL*, and set *Script font family name*.
`sa-head` detects the format from the file extension.

---

## 3. Colors

| Name | Hex | Used for |
|---|---|---|
| Beige / paper | `#E5E3D7` | light sections (story, archive begins), cart panel, text on dark |
| Plum | `#30172C` (sections) / `#3A1E2D` (`--sa-plum`, mobile menu) | product feature, page-transition curtain, cart CTA, cookie card |
| Sand / gold | `#AF9667` | image frame, accents, footsteps trail, cookie "Allow" button |
| Footer sand | `#B49C6F` | footer background |
| Brown text | `#342209` | story text, footer text |
| Cocoa | `#3B2A1E` | header solid background |
| Ink | `#2A211B` | general dark text |

Global brand colors are in *Theme settings → Scent Archives*. Every section also has its own color pickers.

---

## 4. Sizing system (how "pixel-perfect to Figma" works)

- **Desktop:** every Figma px value is multiplied by `--u`:
  ```css
  --u: min(1px, 100vw / 1920);   /* 1px at 1920, scales down proportionally below */
  ```
  So `font-size: calc(400 * var(--u))` is exactly 400px at 1920 and stays proportional on 1440, 1366 and so on. Above 1920 it stops growing.
- **Mobile:** values come from the 390 frame and use `clamp(min, value * 100vw / 390, max)`, so a 375 or 430 phone keeps the Figma proportions.
- **Line breaks:** `[data-sa-fit]` (`SA.fit` in `sa-motion.js`) keeps the Figma line breaks. Lines are `nowrap`, and the font shrinks only if a line would overflow its box. Line breaks typed with Enter in a textarea setting are respected.
- **Container:** every SA section has *Full width* + *Max width* (default **1920px**, sets `--sa-max`).
- All section ranges are labelled "at 1920px" (desktop) or "at 390px" (mobile). Type the Figma number directly.

---

## 5. Files

```
snippets/sa-head.liquid          fonts, CSS vars, SA_CONFIG, library <script>s
snippets/sa-transition.liquid    page-transition curtain (+ inline CSS/JS)
snippets/sa-logo-seal.liquid     small oval seal logo (header, transition)
snippets/sa-seal-lg.liquid       large 200×100 seal (archive section, footer); rings draw in
snippets/sa-gazelle.liquid       gazelle illustration + 48 footprints (archive section)
snippets/sa-picture.liquid       desktop/mobile <picture> with focal point + focal_override
snippets/sa-header-nav-item.liquid  header menu item (+ dropdown)
snippets/cookie-banner.liquid    branded cookie card (Minimog consent logic kept)
snippets/cart-drawer.liquid      Minimog cart drawer + sa-cart.css + branded empty state
snippets/sa-readme.liquid        this documentation (comment only, renders nothing)

assets/sa-base.css             tokens, container, Lenis CSS, cursor, trail canvas, shared link/texture classes
assets/sa-motion.js            motion engine (window.SA): Lenis, data-attribute animations, cursor, footsteps trail, magnetic, SA.fit
assets/sa-header.css/js        header (+ transparent hero-page support, product brown+noise bar, live cart count)
assets/sa-hero.css/js          hero + WebGL mist shader
assets/sa-page-hero.css/js     editorial page hero (curtain reveal, script sweep, focal framing, min-height scaling, header ink override)
assets/sa-story-split.css      homepage story split section styles
assets/sa-story-editorial.css  Our Story editorial split (clean beige desktop / paper-textured mobile + placeholder card)
assets/sa-philosophy.css       Our Philosophy bottom-aligned plum + grain statement section styles
assets/sa-contact-hero.css     Contact hero plum + fractal noise + blurred right-aligned pearl shell decor
assets/sa-contact-form.css/js  Private Enquiries contact card + Shopify contact form progressive validation
assets/sa-product-feature.css  homepage product feature section styles
assets/sa-product.css/js       PDP gallery carousel, sticky split, variant/qty sync, Minimog AJAX Add-to-Bag, accordions
assets/sa-shop-entries.css/js  shop product entries + Minimog AJAX Add-to-Bag / drawer integration
assets/sa-marquee.css/js       infinite seal + text marquee ribbon + hover/scroll WAAPI speed boost
assets/sa-archive-begins.css/js  archive begins + two-bone articulated gazelle walk-in rig, timer & Path2D hoofprint trail
assets/sa-footer.css/js        footer + wordmark placement
assets/sa-cart.css       cart drawer + cart page skin
assets/sa-cookie.css     cookie card
assets/sa-paper.webp     paper texture (700px tile, black+alpha → multiply look without blend modes)
assets/sa-grain.webp     film grain (300px tile)
assets/sa-footer-tex.webp / sa-footer-tex-m.webp   footer streak texture (desktop horizontal / mobile vertical)
```

---

## 6. Sections

The homepage (`templates/index.json`) is **SA · Hero → SA · Story split → SA · Product feature → SA · Archive begins**.
The Shop page (`templates/page.shop.json`) is **SA · Page hero → SA · Shop entries → SA · Marquee**.
The Our Story page (`templates/page.our-story.json`) is **SA · Page hero → SA · Story editorial → SA · Philosophy**.
The Contact page (`templates/page.contact.json`) is **SA · Contact hero → SA · Contact form**.
The Product page (`templates/product.json`) is **SA · Product → SA · Marquee** (with stock Minimog `main-product` kept available below if toggled).
The header group holds **SA · Header** and the footer group holds **SA · Footer**. The old Minimog header, footer, announcement and sticky bar are disabled (their files are kept).
On `.template-page` and `.template-product` views containing `[data-sa-section]` (and `body.template-page.shop`), `sa-base.css` clears Minimog's default `padding-bottom` on `#MainContent` so sections sit flush against **SA · Footer**.
`templates/collection.json` keeps only Minimog's `main` section, waiting for a brand redesign.

Every text, image, link, color, size and spacing value below can be changed in the theme editor. The defaults are the Figma values.

### SA · Header (`sections/sa-header.liquid`)
- Menus come from menu pickers: left menu (default `main-menu`), right menu, and mobile menu (empty = left + right). Nested menu items become dropdowns on desktop and accordions on mobile.
- Centre: seal logo, 140px desktop / 96px mobile. It shrinks to 75% when scrolled.
- Nav: Arimo 16px, letter-spacing 0.5px, gap 40px, uppercase.
- Bag shows a live count `(01)` (Minimog `cart-update` event, updating directly from `ev.cart.item_count` when present or fetching `/cart.js`) and opens the cart drawer.
- Behaviour:
  - Transparent over the home hero and any template listed in *Hero page templates* (`transparent_templates`, default `page.shop, page.our-story, page.about-us, page.contact`), then solid cocoa `#3B2A1E` once scrolled.
  - On product templates (`template.name == 'product'`), applies `.sa-header--product` with dark brown `#342209` (`product_solid_bg`) and subtle fractal grain (`product_menu_noise`, default on), matching the product page palette.
  - Hides when you scroll down and comes back when you scroll up.
- Full-screen plum mobile menu with staggered links and a script "Scent Archives".
- The intro waits for the top hero (`sa-hero` or `sa-page-hero` firing `sa:hero-intro`).

### SA · Hero (`sections/sa-hero.liquid`)
- Full-screen image (separate desktop / mobile images).
- **WebGL mist shader** (`sa-hero.js`):
  - mist drift (fbm noise), cursor lens/ripple, warm light
  - mist-clearing intro, scroll zoom/blur
  - renders at 0.75× resolution (0.6× on mobile), 30fps on touch
  - falls back to a normal `<img>` without WebGL
- Title: script **400px** desktop / **80px** mobile, max width 83% / 69%.
- Subtitle: Arimo **60px**, line height 90%, letter-spacing 1.8px (mobile 30px / 100% / 0).
- Button: 16px / 700 / 0.5px (mobile 12px / 400).
- Extras: corner frame (30px, inset 60/100/60, 60% opacity) and a scroll cue.
- Intro sequence: handwriting mask sweep on the script, masked line rise, corners draw, underline draw, scroll cue.

### SA · Page hero (`sections/sa-page-hero.liquid`)
- Full-width editorial banner used at the top of `templates/page.shop.json` (centred dark theme) and `templates/page.our-story.json` (left-aligned `#342209` ink over warm sunlit photography) with separate desktop and mobile images.
- Supports desktop alignment (`align_desktop`: `center` | `left`), `header_text_color` override for transparent navigation links/seal over light heroes, `min_height` responsive scaling (set to `710px` at 1500px+ / `clamp(480px, 58vw, 560px)` at 768–1023px on Our Story), `image_pos_y` focal point via `snippets/sa-picture.liquid`, and `eyebrow_visibility` (`mobile_only` | `always` | `never`).
- Desktop (`1920` frame): **Bickham Script Pro** script ("The collection" / "About Us", 80px), uppercase Arimo title (`h1`, 72px / lh 65px / ls 2.2px), and uppercase body copy (18px / lh 27px).
- Mobile (`≤767px`, `390` frame): script (44px / 40px), title (34px / lh 34px), body copy (13px / lh 21px), plus optional bottom-left vertical hairline bar and micro eyebrow ("Collection №1 · Abu Dhabi, UAE", 11px / ls 2px / 80% beige).
- Motion (`sa-page-hero.js`): curtain backdrop reveal, script sweep, SplitText masked line rise, scale-safe scroll parallax (`scale: 1.16, yPercent: 8`) & optional mouse depth parallax, and dispatches `sa:hero-intro` so **SA · Header** syncs its reveal.

### SA · Shop entries (`sections/sa-shop-entries.liquid`)
- Renders one or more editorial fragrance entry blocks on `#E5E3D7` beige paper (`sa-paper.webp`). Each entry block binds a Shopify `product` picker (auto-filling featured image, title, variant ID, price, and URL with manual override fields).
- Top header row: `ALL ENTRIES (01)` (auto-counted or custom override) with a thin grey/brown bottom rule.
- Desktop 2-column split: left large bottle image (`show_image_border` toggle, default `false`), right column with `Archive 01` script (`72px`), product title (`50px`, tight negative gap `-10u` desktop / `-6px` mobile below script), hairline divider, concentration/volume meta (`14px`), gold `#AF9667` olfactory notes (`20px`), description (`16px`), price (`20px`), and two full-width action buttons (`ADD TO BAG` dark `#342209` fill + `VIEW FRAGRANCE` outline).
- Responsive mobile stack (`≤1023px`, `390` frame): compact `12px` count header, bottle image, script (`32px`), title (`28px`), notes (`14px`), description (`13px`), price (`16px`), and stacked buttons.
- AJAX + Motion (`sa-shop-entries.js` + `sa-motion.js`): submitting `ADD TO BAG` posts to `/cart/add.js` with Minimog `cart:grouped-sections` section rendering, emits `MinimogEvents cartUpdate`, updates all header bag counters and drawer HTML, and opens `<m-cart-drawer>`; headings, lines, buttons, rule, count, and bottle reveal via `data-sa-lines` / `data-sa-fade` / `data-sa-line` / `data-sa-reveal` / `data-sa-count`.

### SA · Marquee (`sections/sa-marquee.liquid`)
- Full-width horizontal strip dividing page sections (`height: 112u` desktop `#E5E3D7` background, subtle `rgba(#342209, 0.25)` top & bottom hairlines).
- Alternates repeatable uppercase text blocks ("Crafted in Abu Dhabi, UAE", Arimo 18px / ls 4.3px) with an inline `64×32` miniature oval Scent Archives emblem crest (`gap: 56u` desktop / `32px` mobile).
- Motion (`sa-marquee.js`): clones units dynamically to exceed `1.15×` viewport width on ultrawide monitors, synchronises CSS `--sa-mq-dur` from measured widths + separate desktop/mobile speeds (`speed` / `speed_mobile`), supports `left` / `right` direction, smooth WAAPI hover slow-down (`pause_on_hover`), and optional scroll velocity boost (`scroll_boost`).

### SA · Product (`sections/sa-product.liquid`)
- Main Product Detail section (`<sa-product>`, used on `templates/product.json`) rendered on `#E5E3D7` beige paper with optional fractal SVG grain (`show_noise`, default on), `show_image_border` gallery frame toggle, and desktop two-column sticky split (`sticky_desktop`: right info column pins cleanly beside tall gallery or vice versa while scrolling).
- **Gallery (`sa-product.js`):** carousel track with multi-image slides, dynamic progress bar segments + `01 / 03` counter, round glass/beige prev/next controls (hidden when single image unless `always_show_gallery_controls`), touch swipe, keyboard arrow support, and automatic slide jump when variant media changes.
- **Product details & metafields:** pulls dynamic Shopify product title, price (`AED ...`), variants, availability, images, plus optional `product.metafields.custom.*` (`archive_label`, `meta`, `notes_summary`, `short_description`, `top_notes`, `heart_notes`, `base_notes`) with customizer overrides.
- **Commerce & Accordions:** zero-padded `01` quantity stepper, dark `#342209` `ADD TO BAG` button posting to `/cart/add.js` (refreshing Minimog's header bag counter + `<m-cart-drawer>`), and expandable accordions (`DESCRIPTION`, `INGREDIENTS & CARE`, `SHIPPING & DELIVERY`, configurable single-open toggle).

### SA · Story editorial (`sections/sa-story-editorial.liquid`)
- Used on `templates/page.our-story.json` ("Our Story · Created in Abu Dhabi.").
- Desktop (`1920` frame): clean `#E5E3D7` background (`show_paper_desktop` off by default), `200u` side padding, `240u` gap between the `640u` text column and `640u × 800u` image column (`image_position`: right or left, `show_image_border` toggle). Displays a dashed cream studio placeholder ("Photography · Brand detail / packaging — final shoot") until an image is assigned.
- Mobile (`≤1023px`, `390` frame): switches on `sa-paper.webp` watercolor paper texture (`show_paper_mobile`, 55%), stacks copy above a `420px` full-width frame.

### SA · Philosophy (`sections/sa-philosophy.liquid`)
- Used on `templates/page.our-story.json` ("Our Philosophy · Every Fragrance Holds a Story").
- Dark Plum `#30172C` background with `.sa-noise` grain, bottom-aligned 2-column layout (`left_width: 309u`, `right_width: 308u` editorial copy columns) with Bickham Script (`80u`), uppercase Arimo heading (`60u` desktop / `32px` mobile), and staggered SplitText line reveals.

### SA · Contact hero (`sections/sa-contact-hero.liquid`)
- Used at the top of `templates/page.contact.json` (`#30172C` plum + SVG fractal noise, `min_height: 559u`).
- Centered Bickham Script "Get in touch" (`80u` desktop / `35px` mobile), uppercase `CONTACT US` (`72u` / `34px`), intro paragraph, and bottom-right blurred pearl shell artwork (`decor_image`, responsive desktop width `415u`, `decor_blur: 2px`, hidden below tablet/mobile breakpoint).

### SA · Contact form (`sections/sa-contact-form.liquid`)
- Full-bleed ocean/sand visual backdrop (`sa-picture` + subtle scroll parallax) framing a centered translucent `#342209` (92% opacity) `600u` Private Enquiries card bordered by `1px solid rgba(#AF9667, 0.50)`.
- Clean bottom-ruled inputs (overriding Minimog global input box borders), optional mobile top gold hairline rule & dedicated mobile intro copy (`subtext_mobile`), Shopify `{% form 'contact' %}` integration with inline client-side email/message validation (`sa-contact-form.js`), status banners, and full-width `#E5E3D7` `Submit enquiry` button.

### SA · Story split (`sections/sa-story-split.liquid`)
- Desktop: padding 147 top / 147 bottom / 160 sides, text column, 94 gap, **718px framed image** (2px `#AF9667` border + 10px padding).
- Script 110px (mobile 48). Heading Arimo **52px**, line height 110%, letter-spacing 1.6px (mobile 22 / 100% / 0.7). Body width 640.
- The heading keeps its Figma line breaks (`heading_keep_lines` → `data-sa-fit`).
- Background is beige `#E5E3D7` + paper grain (55%), with an optional texture image.
- Mobile stacks: script → heading → image → body → link.

### SA · Product feature (`sections/sa-product-feature.liquid`)
- Plum `#30172C` background + 4% noise.
- **665px image** at left padding 240, column gap 196.
- Script "Archive 01" 100px (mobile 60). Title "My Muse" 60px (mobile 40).
- Meta, notes ("Warm · Creamy · Woody"), description (width 460), price, button.
- A product picker fills the image, title, price and link automatically.
- Motion: image clip reveal + 3D tilt with glare (desktop), text stagger, magnetic CTA, cursor label "View".

### SA · Archive begins (`sections/sa-archive-begins.liquid`)
- Centred 600px column, padding 166 top / 208 bottom.
- Content, top to bottom:
  - script "The archive begins": 100px (mobile 55)
  - title "With My Muse.": Arimo 60px, letter-spacing 1.8 (mobile 33 / 1)
  - **seal**: 379px (mobile 200)
  - text: width 340
  - link
- Gazelle box 400px wide, at right 140 / bottom 100 (mobile 220px centred).
- Settings under **Gazelle**:
  - **Walk-in entrance animation** (`gazelle_walk`, default `true`): toggles the walk-in path on/off; when `false`, restores the original in-place trail stagger + hop arrival.
  - **Walk-in timer (seconds)** (`gazelle_walk_duration`, `0.8s–8.0s`, step `0.2s`, default `2.6s`): sets the walk duration manually.
  - **Footsteps walking loop** (`trail_loop`, default `true`): toggles the permanent trail shimmer wave while the section is visible.
- Motion (`sa-archive-begins.js` + `snippets/sa-gazelle.liquid`):
  - seal rings draw, monogram wipes in, dots pop
  - when `gazelle_walk` is on: the gazelle enters from bottom-left along a smooth arc-length curve (meandering dune S-curve on wide desktop, calm proportional walk speed & unhurried stride cadence on mobile), driven by a two-bone articulated rig (`<g class="sa-gz__rig">` nesting upper hip/shoulder and `-lo` hock/knee segments with cylindrical joint `clipPath`s over `#sa-gz-shape-{{ g_uid }}`) with `C1` lifted hind-hock swing clearance (zero ground-drag limp). As she walks, `<canvas class="sa-arc__walk-cv">` stamps genuine artist-drawn woodcut cloven footprints via `Path2D` extracted from 8 pairs in `.sa-gz__trail`, matching the settled trail in shape, scale and ink density before seamlessly illuminating all 48 `.sa-gz__print` paths and settling into `.sa-gz__pose`.
  - when `gazelle_walk` is off (`gazelle_walk: false`, currently toggled off on `templates/index.json`): footsteps stagger along the trail and the gazelle arrives in place with a small hop
  - hover/tap makes the gazelle hop; fine-pointer desktop adds subtle cursor follow.

### SA · Footer (`sections/sa-footer.liquid`)
- Background `#B49C6F` + built-in grain/streak texture (45%). Text `#342209`.
- Desktop: padding top 80, sides 59. Seal logo 221px. Tagline Arimo 20px uppercase, wrapping at 9.2em (= Figma's 3 lines).
- **Explore** column = menu picker. **Contact** column = blocks (mail / instagram / phone / whatsapp / tiktok / location / link).
- Columns gap 199. Rule gap 40 / 40 (mobile 30 / 30).
- Mobile: padding 60 / 24, logo 150, contact grid `164fr / 178fr`.
- **Wordmark "Scent Archives"** (Bickham, **443px** desktop / **77px** mobile, Figma width 1753 / 305):
  - `sa-footer.js` measures the *real ink height* of the text (canvas `measureText`).
  - It puts the tallest letter **`wordmark_gap`** below the copyright row (40px desktop, 14px mobile).
  - It sinks the baseline **`wordmark_baseline`%** of the font size under the bottom edge (1% / 1%).
  - The visible area is computed from those two values, so it fits any font automatically.
  - The width is fitted to the Figma width by a horizontal `scaleX`, so the letter height stays exactly 443px.
  - Mobile alignment: left.
- Motion: seal draws in. The wordmark rises out of the bottom edge as the footer enters (scrubbed on desktop, one-shot on touch).

---

## 7. Motion system (`assets/sa-motion.js` → `window.SA`)

### Global behaviour
- **Smooth scroll (Lenis):**
  - lerp 0.14, synced to the GSAP ticker
  - desktop mouse only; touch devices use native scroll
  - stops automatically when a drawer, popup or menu locks scrolling
- **Custom cursor:** dot (instant) + ring (0.18s follow); grows over links. Desktop only.
- **Magnetic buttons** (`data-sa-magnetic`): follow the pointer for 0.6s and spring back with `elastic.out(1, .45)`.
- **Reduced motion** (`prefers-reduced-motion`): turns off Lenis, the cursor, the trail, the transition and the WebGL.
- **Theme editor:** no Lenis, no trail, no page transition. Sections re-initialise on `shopify:section:load`.
- **Failsafe:** content is hidden only under `html.sa-motion.sa-preload` and always revealed after 5s, so nothing stays invisible if JS fails.

### Data-attribute animation API
Put these attributes inside any `[data-sa-section]` element:

| Attribute | Effect | Timing |
|---|---|---|
| `data-sa-script` | script title revealed with a handwriting mask sweep + blur-in | 1.2–1.4s, `expo.out` |
| `data-sa-lines` | SplitText lines rise from a mask | 1s, `expo.out`, staggered |
| `data-sa-fade` | opacity 0→1, y 30→0 | 0.9s `expo.out` |
| `data-sa-line` | underline / rule scaleX 0→1 | 0.9s `expo.inOut` |
| `data-sa-reveal` + `data-sa-reveal-inner` | image clip-path wipe + inner zoom 1.25→1 | 1.1s / 1.5s |
| `data-sa-parallax="0.12"` | scroll parallax (desktop only) | scrubbed |
| `data-sa-stagger` + `data-sa-item` | children enter one by one | 0.8s each |
| `data-sa-count` | number count-up | 1.2s |
| `data-sa-tilt` + `data-sa-glare` | 3D tilt toward the pointer + glare | 0.9s |
| `data-sa-magnetic` | magnetic hover | — |
| `data-sa-fit` | keep Figma line breaks (see §4) | — |
| `data-sa-trail="#hex"` | footsteps colour while the mouse is over this element | — |

Options: `data-delay`, `data-stagger`, `data-y`, `data-start`.
Eases: `--sa-ease-out: cubic-bezier(.22,1,.36,1)`, `--sa-ease-inout: cubic-bezier(.76,0,.24,1)`.

### Gazelle footsteps trail (mouse effect)
- A single `<canvas class="sa-trail">` (fixed, top-most, `pointer-events: none`) draws **cloven hoof prints** every **24px** of mouse travel:
  - alternating left/right, turned toward the direction of travel
  - a small ink ring when each print lands
  - prints fade over **1.5s**, max 90 alive
- Prints sit in viewport coordinates, so they follow the mouse even while the page scrolls.
- It only draws while prints are alive, so it costs nothing when the mouse rests. A failed frame can never stop the loop.
- Colour comes from the closest `[data-sa-trail]` (story/archive use their text colour, the footer brown, the cart plum). Otherwise it uses *Footsteps color* (`#AF9667`).
- Mouse or pen only; touch is ignored. Toggle: `sa_cursor_trail`.

### Page transition (`snippets/sa-transition.liquid`)
- On an internal link click, a **plum curtain with a curved top edge rises in 0.42s**. It shows the seal and walking hoof dots, and the browser navigates after 380ms.
- The new page starts covered (flag in `sessionStorage`, set in `sa-head`) and the curtain **lifts away in 0.62s**.
- Skipped for: new tab, modifier keys, `#` links, mailto/tel, downloads, `/cart/add|change`, checkout, logout, and the same page.
- Links are **prefetched on hover / touchstart**, so pages open almost instantly.
- The back/forward cache is handled. Toggle: `sa_page_transition`.

---

## 8. Cart and cookie bar

- **Cart drawer** (`snippets/cart-drawer.liquid` + `assets/sa-cart.css`):
  - beige paper panel, **520px** desktop
  - `min(440px, 100% − 24px)` on tablet/mobile; full width at ≤420px
  - header padding `30px 84px 22px 32px`, close button inside the top-right corner
  - plum overlay, expo slide 0.65s, items stagger in
  - Arimo uppercase type, 96px framed thumbnails, square quantity box
  - plum checkout button with a sand wipe on hover
  - empty state: script "The archive awaits" + "Explore the archive" button (links to Shop page `/pages/shop`)
  - single 96px (80px mobile) gold-framed thumbnail (`:not(.m-image)`) and spaced `REMOVE` underline (`bottom: 0`)
- **Cart page:** `sections/cart-template.liquid` wrapped in `.sa-cart-page` (matching skin and empty-state button to `/pages/shop`).
- **Cookie bar** (`snippets/cookie-banner.liquid` + `assets/sa-cookie.css`):
  - plum card with grain and a thin inner frame
  - script title (*Cookie bar script title*, default "A note on cookies") and a hoof mark
  - Arimo 13px message, ghost "Decline" button, sand "Allow cookies" button with a wipe
  - desktop: 460px card, bottom-left, 24px from the edges; mobile: inset 12px
  - slides up in 0.8s
  - Shoppers see it only when *Theme settings → Cookie consent → Show cookie consent* is on. The texts come from that same settings group.

---

## 9. Performance rules (keep these when you add sections)

- No full-section `mix-blend-mode` layers. Textures are pre-baked WebP files (`sa-paper.webp`, `sa-grain.webp`, footer textures).
- Animate only `transform`, `opacity` and `clip-path`.
- **Touch devices:** no scroll-scrubbed transforms (parallax, hero scrub), hero WebGL at 30fps, native scroll.
- `ScrollTrigger.config({ ignoreMobileResize: true })`, so the mobile address bar doesn't cause jank.
- Canvas DPR is capped at 1.5. Animation loops run only while something is visible or moving.
- Shopify minifies JS/CSS on the CDN automatically.

---

## 10. Theme settings → "Scent Archives"

| Setting | Default |
|---|---|
| Script font file URL / family name | Bickham Script Pro `.otf` (Files CDN) / `Bickham Script Pro` |
| Load Pinyon Script fallback · Load Arimo | on · on |
| Light beige · Ink · Cocoa · Plum | `#E5E3D7` · `#2A211B` · `#3B2A1E` · `#3A1E2D` |
| Enable advanced animations | on |
| Smooth scroll (desktop) · Custom cursor (desktop) | on · on |
| Brand page transition | on |
| Gazelle footsteps trail · Footsteps color | on · `#AF9667` |
| Cookie bar script title | A note on cookies |

---

## 11. How to build a new SA section

1. Create `sections/sa-<name>.liquid` (+ `assets/sa-<name>.css`). Copy an existing SA section as a starting point.
2. Wrap the section in an element with `data-sa-section`. Put desktop values in Figma px × `var(--u)`, and mobile values (≤1023px) from the 390 frame.
3. Schema must include: Container (`full_width`, `max_width` default 1920), desktop and mobile padding, and a setting for every text, image, color and size. Range defaults must sit on a step, and a range can have at most 101 steps.
4. Add motion with the data attributes in §7. Write custom JS only for a unique effect, as a custom element registered once.
5. Liquid is parsed in strict mode: no filters inside `render` arguments, and use `self[var]` instead of bare `[var]`.
6. Push: `shopify theme push --store scent-archives-midhei4i.myshopify.com --theme <id> --only <files>`. Pull first if anyone edited in the admin.
