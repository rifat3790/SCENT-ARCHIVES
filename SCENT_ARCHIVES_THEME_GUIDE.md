# Scent Archives — Theme & Motion Guide

The working reference for building **Scent Archives** sections on this Shopify theme.
When asked to build a section from Figma, follow §7 (Section Build Workflow) and use the motion system in §6.

---

## 1. Brand Snapshot (from the Figma)

**Brand:** Scent Archives, a fragrance house from Abu Dhabi, UAE. Its first fragrance is *Archive 01 — My Muse*.
**Tone:** quiet luxury, nostalgic, editorial, warm, "an archive before it became a brand". Motion should feel **slow, soft and intentional**, like mist, paper and light. Never bouncy or playful.

### Pages in Figma
| Page | Key sections |
|---|---|
| **Home** | Full-bleed hero (script "Scent Archives" + "FOR FRAGRANCE, WITH LOVE." + scroll cue) → story split (script eyebrow + uppercase heading + body + link, calla-lily image right) → plum product feature "Archive 01 / MY MUSE" (bottle image left, notes, price, CTA) → "The archive begins with my muse." centred logo seal + deer illustration with dotted trail → sand footer with giant script wordmark |
| **Shop** | Dark hero banner "Shop the Archive" → single featured product card (bottle, title, notes, CTA buttons) → marquee strip → footer |
| **Product** | Gallery (bottle) + info: script "Archive 01", MY MUSE, notes, description, qty + Add to cart, accordions → marquee strip → footer |
| **About** | Hero "An archive of inspiration" (beach photo) → "Our Story / Created in Abu Dhabi" split → plum "Our Philosophy / Every fragrance holds a story" → footer |
| **Contact** | Plum header "Contact Us" + shell image → sea-light photo with centred dark contact form card → footer |

### Design tokens (from the screenshots; confirm exact values in Figma before use)
| Token | Approx. value | Use |
|---|---|---|
| `--sa-paper` | `#E7E2D6` (textured paper) | main light background |
| `--sa-paper-2` | `#DCD5C6` | cards / image frames |
| `--sa-plum` | `#3A1E2D` | feature / philosophy / contact bands |
| `--sa-cocoa` | `#3B2A1E` | header bar, dark hero overlays, primary button |
| `--sa-sand` | `#B39A6B` | footer background |
| `--sa-ink` | `#2A211B` | body text on light |
| `--sa-cream` | `#F3EEE4` | text on plum / dark |
| `--sa-line` | `rgba(42,33,27,.25)` | hairlines, underlines |

**Type**
- **Script display** (e.g. "Scent Archives", "Archive 01", "The archive begins"). An elegant copperplate script; use the Figma font name. Close free options: *Pinyon Script*, *Italianno*, *Monsieur La Doulaise*. Upload it as a custom font and reference it as `--sa-font-script`.
- **Uppercase display sans** ("EXISTED AS AN ARCHIVE…", "MY MUSE"). A light, wide grotesk, roughly 0.04em tracking.
- **Body / micro**: small uppercase with wide tracking (0.12–0.2em) for labels, nav and links; links get a 1px underline with an arrow `→`.
- Texture: a subtle paper-grain overlay on light sections and a fine grain on the plum ones.

---

## 2. Theme Identity & Architecture

- **Theme:** Minimog OS 2.0 **v5.8.0** by FoxEcom ([docs](https://docs.foxecom.com/minimog-theme/)). Online Store 2.0 with JSON templates.
- **GemPages is installed:** `layout/theme.gempages.*.liquid`, `snippets/gp-head.liquid`, `sections/gp-variant-selected.liquid`, `templates/*.gem-*.json`, `assets/gp-global.css`. **Do not touch or delete the gem files.** Our sections are native Liquid.
- **Not a git repo yet.** Recommend `git init` before major work.
- The demo content is still there: the index uses Minimog demo sections, the footer says "© Manfuel 2025", and `index.json` has the "Venice Haute Couture" slides. Expect to replace all of it.

### Folder map
```
layout/      theme.liquid (main), password.liquid, theme.gempages.*.liquid
sections/    ~105 sections (+ header-group.json, footer-group.json)
snippets/    ~145 snippets (cards, icons, forms, header parts, product parts)
templates/   JSON templates incl. alt layouts (collection.*, product.custom-layout-1..5, page.about-us, page.contact…)
assets/      161 files: main.css (147 KB), theme-global.js (74 KB), vendor.js (loadjs + polyfills), swiper.js, photoswipe.js, per-feature JS/CSS
config/      settings_schema.json, settings_data.json
locales/     multi-language JSON
```

### Render pipeline (`layout/theme.liquid`)
1. `<head>`: `social-meta-tags` → `font-face` → `critical-css` → `main.css` (preload) → `style-tags` (all CSS variables and color schemes) → `vendor.js` + `theme-global.js` (defer) → `animations.js` if `settings.animations != 'none'` → `theme-data` (window.MinimogTheme / MinimogStrings / MinimogSettings) → `custom-code-head`.
2. `<body id="m-theme" class="template-… m-gradient m-color-{default_scheme}">`: `page-transition` → `scroll-top-button` → `sections 'header-group'` → `<main id="MainContent">` → `sections 'footer-group'` → `script-tags` → `cookie-banner` → `custom-code-body` → quick-view / wishlist / compare / predictive-search / cart-drawer.

**Where we hook in:** add our motion assets in `theme.liquid` right after `animations.js` (see §6.2), and put our tokens in a new `snippets/sa-tokens.liquid` rendered after `style-tags`.

---

## 3. Global Settings, CSS Variables & Color Schemes

### Current settings (`config/settings_data.json`)
- `container_width: 1170`, `container_fluid_offset: 100`
- Fonts: `inter_n4` for body and heading (custom font upload supported: `use_custom_font_body/heading`, `custom_*_font` URL, `custom_*_weight`)
- Buttons: `btn_border_radius: 0`, weight 600, size 15
- `blocks_corner_radius: round` (10px) and `pcard_corner_radius: round`. **Set both to square for this brand.**
- `spacing_sections: 0`
- `animations: fade-in-up` (global scroll reveal; per-section override `section.settings.animations`, default `inherit`)
- `pcard_layout: 1`, image ratio 1/1
- Color schemes live in `settings.color_schemes` (`default`, …), and each section has a `color_scheme` picker.
- ⚠️ **Security:** `gm_api` (Google Maps key) and `instagram_token` are stored in plain text in settings_data.json. Rotate them if this theme is shared or committed.

### Variables emitted by `snippets/style-tags.liquid`
Per scheme `.m-color-{id}` (values are **RGB triplets**, so use `rgb(var(--x))` / `rgba(var(--x), .5)`):
`--color-background`, `--color-background-secondary`, `--gradient-background`, `--color-foreground`, `--color-foreground-secondary`, `--color-heading`, `--color-button`, `--color-button-text`, `--color-outline-button`, `--color-button-hover`, `--color-button-text-hover`, `--color-border`, `--color-price-sale`, `--color-price-regular`, `--color-form-field(-text)`, `--color-tooltip(-text)`.

Global `:root`: `--m-duration-short .1s / default .25s / long .5s / image .65s / animate 1s`, `--m-animation-duration`, `--m-animation-fade-in-up|left|right|fade-in|zoom-fade`, button vars (`--btn-*`), inputs, overlay (`--color-image-overlay`, `--opacity-image-overlay`), fonts, sizes.

**Recommended brand color schemes** (create them in the theme editor): `paper` (bg `#E7E2D6`, text ink), `plum` (bg `#3A1E2D`, text cream), `sand` (footer), `cocoa` (dark hero). Sections then just pick a scheme.

### CSS conventions
- Prefixes: `m-` (components), `m:` utilities (escaped, e.g. `m:text-center`, `m:overflow-hidden`), and the legacy `sf__`.
- Section wrapper: `<section id="m-section-{{ section.id }}" class="m-section … m-gradient m-color-{{ scheme }}">` with an inner `{{ container }} m-section-my m-section-py`; padding comes from `--section-padding-top/bottom` set in an inline `{% style %}`.
- Containers: `container` (1170 box), `container-fluid` (offset 100), `container-full`.
- **Our code uses the `sa-` prefix** (classes, CSS vars, custom elements, files) so it never collides with Minimog.

---

## 4. JavaScript Architecture

### Globals
- `window.MinimogTheme`: config (`mqlMobile`, `mqlTablet`, `mediaQueryMobile` = `max-width:767px`, tablet = `1023px`), `pubSubEvents`, `initWhenVisible({element, callback, threshold})`, `CountdownTimer`, `Tabs`, `Wishlist`.
- `window.MinimogEvents`: pub/sub with `emit(name, data)` and `subscribe(name, cb) → unsubscribe`. Events: `cart-error`, `cart-update`, `open-cart-drawer`, `open-search-popup`, `close-search-popup`, `variant-change`, `option-value-selection-change`, `quantity-update`, `quantity-rules`, `quantity-boundries`, plus `m:image-loaded` and `ON_COLLAPSIBLE_TAB_*`.
- `window.MinimogLibs`: `loadjs` (asset loader), `Swiper`, PhotoSwipe.
- Helpers (global functions in theme-global.js): `loadJS(src)` and `loadCSS(href)`, both promise-based and deduped. Also `queryDomNodes`, `pauseAllMedia`, `HTMLUpdateUtility`, and `fetchJSON`/`fetchSection`-style helpers.
- Document events: `matchMobile` / `unmatchMobile`, `page:loaded` (fired by the page-transition script on DOMContentLoaded), and the Shopify editor events `shopify:section:load|unload|reorder|select|deselect`, `shopify:block:select`.

### Custom elements (examples)
`m-header` (sticky: `on_scroll_up` / always / none; classes `scroll-up`, `scroll-down`, `stuck`, `header-scroll-up|down`; transparent-on-top via `data-transparent`), `m-cart-drawer`, `m-cart-items`, `m-cart-count`, `m-search-popup`, `deferred-media`, `responsive-image`, `collapsible-tab`, `m-quantity-input`, `m-video-component`, `product-recommendations`, `product-recently-viewed`, `progress-bar`, `m-scaling-logo` (giant footer/header logo that scales on scroll; useful for the "Scent Archives" footer wordmark).

### Built-in animation system (`assets/animations.js`)
- Elements with `.m-scroll-trigger animate--{effect}` start as `--offscreen`; an IntersectionObserver (`rootMargin 0 0 -50px 0`) removes that class once and plays a CSS keyframe.
- `data-cascade` + `style="--animation-order: n"` adds a stagger.
- It is disabled on mobile for sidebars or for `data-type="fixed"`.
- **Plan:** keep it for Minimog's stock sections. **Our sections use the GSAP system (§6) instead.** Don't put both on one element.

### Page transition (`snippets/page-transition.liquid` + `snippets/script-tags.liquid`)
A white overlay with a spinner and optional logo fades out 300 ms after DOMContentLoaded and fades in on `beforeunload` (mailto/tel are skipped, bfcache is handled). It's controlled by `settings.page_transition`. **We replace its look** with the brand loader (§6.5) but keep the same hooks.

### Header / footer groups
- `header-group.json`: `annoucement` (homepage only) + `header` (design `logo-center-menu-left`, `container-fluid`, `sticky_header: on_scroll_up`, `transparent_on_top: false`, mega-menu blocks). The Figma header is a **thin transparent bar: menu left, seal logo centre, account/cart right**, so set `transparent_on_top: true` on the home hero.
- `footer-group.json`: `footer` (newsletter + 4 menu blocks), `mobile-sticky-bar`, `age-verifier-popup`. The Figma footer is custom: logo seal + address left, Explore / Contact columns, copyright, giant script wordmark bleeding off the bottom. **Build it as a new `sa-footer` section.**

---

## 5. Inventory: What to Reuse vs. Build

### Stock sections worth reusing (restyle only)
| Need | Minimog section/snippet |
|---|---|
| Product page logic (variants, ATC, qty, accordions) | `main-product.liquid` (blocks: title, price, variant_picker, buy_buttons, collapsible_tab, description, custom_text, trust_badge…) + `product-media`, `product-form`, `product-info.js` |
| Collection grid / filters | `main-collection-product-grid`, `collection-filters-facets`, `storefront-filters` |
| Cart drawer / page | `cart-drawer`, `cart-template`, `cart.js` |
| Search | `predictive-search`, `search-popup` |
| Customer pages | `main-login/register/account/order/addresses` |
| Contact form backend | `contact-form.liquid` (Shopify `{% form 'contact' %}`) |
| Marquee strip | `scrolling-promotion.liquid` (or our `sa-marquee` with GSAP) |
| Giant scaling logo | `scaling-logo.liquid` + `scaling-logo.js` |
| Video hero | `video-hero.liquid` |
| Newsletter | `newsletter.liquid`, `newsletter-form` snippet |

### New Scent Archives sections (`sections/sa-*.liquid`)
| Section | Figma | Motion |
|---|---|---|
| `sa-hero` | Home hero | WebGL "mist" image shader + split script title + scroll cue |
| `sa-story-split` | Home "Existed as an archive", About "Created in Abu Dhabi" | line reveal, image clip-reveal + parallax |
| `sa-product-feature` | Home plum "Archive 01 / My Muse" | bottle float/parallax, 3D tilt, notes stagger, magnetic CTA |
| `sa-archive-begins` | Home "The archive begins…" seal + gazelle | seal draw, optional curved bottom-left walk-in with articulated legs, timer slider & hoofprint canvas |
| `sa-page-hero` | Shop / About / Contact banners | curtain backdrop reveal, script sweep, SplitText lines, scroll/mouse parallax |
| `sa-shop-entries` | Shop featured entries grid | bottle clip reveal, SplitText lines, count up, Minimog AJAX Add-to-Bag -> cart drawer |
| `sa-marquee` | Shop / Product strip | continuous CSS + WAAPI marquee with hover deceleration and optional scroll boost |
| `sa-philosophy` | About plum band | word-by-word opacity scrub |
| `sa-contact` | Contact form over sea image | form card rise, input focus underline |
| `sa-footer` | Every page | giant wordmark rises/scales on scroll, links hover |

New snippets: `sa-tokens`, `sa-split-heading`, `sa-image` (responsive image + reveal wrapper), `sa-button`, `sa-link-arrow`, `sa-grain`.

---

## 6. Motion System ("Archive Motion")

### 6.1 Reference research: hijabooked.com
Status: **could not inspect it automatically**. The site sits behind a Cloudflare bot challenge, and fetch tools only saw the converted text (Shopify theme with a mega-menu, collection tiles, a gallery with a lightbox, a sticky add-to-cart bar, a cart drawer). The motion details (cursor, WebGL, text splits) **are not verified from source**.
👉 To copy specific effects exactly: open the site in Chrome DevTools, check `window.gsap`, `window.Lenis`, `window.THREE`, and send me the bundle URLs or a screen recording. The spec below is the premium-Shopify motion language that sites in this class typically use, translated to Scent Archives.

### 6.2 Stack & loading
| Lib | Version | Purpose | Load |
|---|---|---|---|
| **GSAP** core | 3.13+ (all plugins free since 3.13) | timelines, tweens | `assets/gsap.min.js` |
| **ScrollTrigger** | " | scroll-linked reveals, pins, scrubs | `assets/ScrollTrigger.min.js` |
| **SplitText** | " | line/word/char splits with masks | `assets/SplitText.min.js` |
| **CustomEase** | " | brand easings | `assets/CustomEase.min.js` |
| **Lenis** | 1.x | smooth scroll (synced to the GSAP ticker) | `assets/lenis.min.js` |
| **Three.js** | r160+ ES module | hero shader, bottle/mist particles | `assets/three.module.min.js`, **lazy-loaded only on sections that use it** |

Host every file in `/assets` (no CDN at runtime), and load it with `defer` in `theme.liquid` after `animations.js`:
```liquid
{%- if settings.sa_motion_enabled -%}
  <script src="{{ 'gsap.min.js' | asset_url }}" defer></script>
  <script src="{{ 'ScrollTrigger.min.js' | asset_url }}" defer></script>
  <script src="{{ 'SplitText.min.js' | asset_url }}" defer></script>
  <script src="{{ 'CustomEase.min.js' | asset_url }}" defer></script>
  <script src="{{ 'lenis.min.js' | asset_url }}" defer></script>
  <script src="{{ 'sa-motion.js' | asset_url }}" defer></script>
  {{ 'sa-motion.css' | asset_url | stylesheet_tag }}
{%- endif -%}
```
Three.js is loaded from a section with `import(window.SA.assets.three)` only when a `[data-sa-webgl]` element enters the viewport (via `MinimogTheme.initWhenVisible`).

### 6.3 Files
```
assets/sa-motion.css     tokens, initial hidden states (only under html.sa-motion), cursor, grain, loader
assets/sa-motion.js      core: Lenis + GSAP setup, data-attribute engine, cursor, magnetic, loader, transitions
assets/sa-webgl.js       ES module: hero mist shader, image-hover distortion, particles (imports three)
snippets/sa-tokens.liquid  brand CSS variables + font-face for script font
```

### 6.4 Brand motion tokens
```css
:root{
  --sa-ease-out: cubic-bezier(.22,1,.36,1);      /* "archive" — soft long settle */
  --sa-ease-inout: cubic-bezier(.76,0,.24,1);    /* curtains, page transitions */
  --sa-ease-mist: cubic-bezier(.33,0,.15,1);     /* opacity/blur drifts */
  --sa-dur-xs:.35s; --sa-dur-s:.6s; --sa-dur-m:1s; --sa-dur-l:1.4s; --sa-dur-xl:2s;
  --sa-stagger: .08s;
}
```
```js
CustomEase.create('archive', '0.22,1,0.36,1');
CustomEase.create('curtain', '0.76,0,0.24,1');
CustomEase.create('mist',    '0.33,0,0.15,1');
```
Rules: text reveals 1–1.2s; image reveals 1.4–1.8s; hovers 0.4–0.6s; no overshoot or elastic eases; move 40px at most; blur at most 10px.

### 6.5 Global effects

**a) Smooth scroll (Lenis)**: `lerp: 0.085`, `wheelMultiplier: 0.9`, synced via `lenis.on('scroll', ScrollTrigger.update)` + `gsap.ticker.add(t => lenis.raf(t*1000))`, `gsap.ticker.lagSmoothing(0)`. Off on touch devices (native scroll). Stopped while the cart drawer, search, menu or modals are open (subscribe to `open-cart-drawer` and watch `body` overflow classes). Anchor links use `lenis.scrollTo`.

**b) Custom cursor** (desktop with `(hover:hover) and (pointer:fine)` only)
- A **dot** (6px, `--sa-ink`, instant) plus a **ring** (36px, 1px border, lerp 0.15), drawn with `mix-blend-mode: difference` on dark/plum sections.
- States via `data-cursor` on elements:
  - `link` → ring scales 1.6, dot hides
  - `view` → ring grows to 96px, filled `--sa-cocoa`, script label "View" (product images/cards)
  - `drag` → 96px with "Drag ← →" (sliders)
  - `discover` / custom text → `data-cursor-text="Discover"`
  - `hide` → hidden over iframes/inputs
- The ring squashes slightly in the direction of travel (velocity-based scaleX/rotation, capped).
- Hides on `mouseleave` of the window; the native cursor stays visible over text inputs.

**c) Magnetic buttons**: `[data-sa-magnetic]` (strength via `data-strength`, default 0.35). The button and its inner label move toward the pointer at different strengths and spring back with `elastic.out(1,.5)` over 0.8s (the only place a softer ease is allowed, kept subtle).

**d) Brand loader / intro** (first visit per session, `sessionStorage`)
1. Paper background with the seal logo stroke-drawing (SVG `stroke-dashoffset`) over about 1.2s.
2. A 0→100 counter in tiny uppercase.
3. The overlay splits with a `clip-path` curtain upward (`curtain`, 1.1s), revealing the hero, which then runs its intro timeline.
Later navigations use a short **page transition**: a cocoa panel slides up over 0.6s on link click (internal links only, no new tab, not `#`), navigates, and the incoming page reveals the panel downward. This hooks into the existing `.m-page-transition` and `beforeunload` / `pageshow` logic.

**e) Header**: transparent over the hero, then solid paper with a hairline once scrolled 80px (class toggle + 0.4s transition). Hides on scroll down and shows on scroll up (reuses `m-header` sticky `on_scroll_up`). Nav links get an underline that wipes left→right on hover and exits right. The mobile menu opens with a full-screen plum curtain and staggered links.

**f) Grain overlay**: a fixed `::after` on body with an animated noise PNG/SVG at 6–8% opacity, `steps(6)` jitter, `pointer-events:none`. Paper texture is a background image on `paper` scheme sections.

### 6.6 Data-attribute API (used inside section markup)
| Attribute | Effect | Options |
|---|---|---|
| `data-sa-split="lines\|words\|chars"` | SplitText with `mask: 'lines'`; children rise from `yPercent:110` on enter | `data-delay`, `data-stagger`, `data-scrub` |
| `data-sa-fade` | opacity 0→1, y 30→0, blur 6→0 | `data-delay`, `data-y` |
| `data-sa-reveal="up\|down\|left\|center"` | image wrapper `clip-path: inset()` wipe; inner image scales 1.25→1 | `data-duration` |
| `data-sa-parallax="0.15"` | yPercent drift, scrubbed | negative for the reverse direction |
| `data-sa-stagger` (parent) | children `[data-sa-item]` enter staggered | `data-stagger` |
| `data-sa-scrub-words` | word opacity 0.15→1 as you scroll (philosophy text) | — |
| `data-sa-draw` | SVG paths draw with stroke-dashoffset, scrubbed or on enter | `data-scrub` |
| `data-sa-marquee` | infinite marquee; speed reacts to Lenis velocity; reverses with scroll direction | `data-speed`, `data-direction` |
| `data-sa-tilt` | 3D tilt toward the pointer (max 6°) + glare | `data-max` |
| `data-sa-magnetic` | magnetic hover | `data-strength` |
| `data-sa-counter` | number count-up | `data-to` |
| `data-sa-pin` | pin a section for a scrubbed timeline | `data-end="+=150%"` |
| `data-sa-webgl="mist\|hover"` | mount a three.js effect on this element | — |
| `data-cursor`, `data-cursor-text` | cursor states | see 6.5b |

Engine rules:
- Initial hidden states apply only under `html.sa-motion` (set by JS), so content stays visible if JS fails or is disabled.
- Wait for `document.fonts.ready` before splitting. Re-split on resize (debounced) through `SplitText`'s `autoSplit` + `onSplit`.
- Each section's triggers sit in a `gsap.context(…, sectionEl)` kept in a `Map` keyed by section id. On `shopify:section:unload` call `ctx.revert()`; on `shopify:section:load` re-init; on `shopify:section:select` scroll to it and play its intros instantly.
- `ScrollTrigger.refresh()` after `m:image-loaded`, `page:loaded`, and font load.
- `prefers-reduced-motion: reduce` → no Lenis, no cursor, no WebGL, reveals become a 0.3s opacity fade, marquee is static.
- In `Shopify.designMode` → no loader, no page transitions, no Lenis (the editor scroll needs native scroll); reveals still run.
- Mobile (<768px): lighter effects (no tilt, magnetic or cursor; WebGL swapped for a CSS fallback or a low-DPR version), splits by lines only.

### 6.7 Section-level motion recipes

**Hero (`sa-hero`)**
- Background image rendered in **three.js as a plane with a fragment shader**: slow fBm noise displacement (a "scent mist" drift), pointer-reactive ripple/blur around the cursor (uniform `uMouse` lerped), warm vignette and grain. Scroll progress drives `uProgress`, which adds blur and darkens as the hero leaves.
- Optional particle layer: about 1–2k soft points rising slowly like perfume mist (additive blending, size attenuation), parallaxed by the pointer.
- Intro timeline (after the loader): image scale 1.15→1 (2s `archive`) → script "Scent Archives" char-by-char rise + slight blur-in (stagger 0.04) → tagline lines rise → small CTA and scroll cue fade, with the scroll cue line looping (scaleY 0→1→0).
- On scroll: the title moves at a parallax of −0.3 and fades; the hero content scales 0.95.
- Fallback: a CSS `<img>` with a Ken Burns effect when WebGL is unavailable or under reduced motion.

**Story split (`sa-story-split`)**: script eyebrow fades in, uppercase heading line-reveals, body fades, the arrow link draws its underline. The image frame clip-reveals upward, the image runs at a parallax of 0.12, and a `data-sa-webgl="hover"` RGB-shift/liquid distortion shows on hover (desktop only).

**Product feature (`sa-product-feature`)** on plum
- The bottle image clip-reveals from centre, then floats (y ±8px, 4s sine yoyo). Pointer tilt of ±6° with a light glare sweep.
- The script "Archive 01" draws in (chars), "MY MUSE" line-reveals, the notes "WARM · CREAMY · WOODY" stagger in, the price counts up, and the CTA is magnetic.
- Optional upgrade: a pinned scroll where the bottle rotates and the copy blocks swap (top notes → heart → base) over `+=200%`.

**Muse seal (`sa-muse-seal`)**: the oval seal logo strokes in and rotates from −8° to 0°; the deer illustration's dotted trail draws via `data-sa-draw` scrubbed to scroll; the deer fades and drifts in from the right; the heading splits in.

**Cards (product / collection)**
- Entrance: a staggered rise (y 40, 0.9s, stagger 0.08) with an image clip-reveal.
- Hover: the image scales 1.06 (0.8s `archive`), and a second image crossfades in if one exists. The title underline wipes, quick-add rises from the bottom (y 100%→0), and the cursor shows "View".
- Optional `data-sa-tilt` on the featured card.

**Page heroes (`sa-page-hero`)**: the image starts as a 60%-wide inset `clip-path` and expands to full on load (1.6s `curtain`). The script eyebrow and uppercase title split in. The image parallax scrubs.

**Marquee (`sa-marquee`)**: duplicated track, `gsap.to(x: -50%)` repeating; `timeScale` follows Lenis velocity (clamped 1–4), and the direction flips with scroll direction. Uppercase text with a small seal/star glyph separator.

**Philosophy band**: big uppercase text with `data-sa-scrub-words` (each word lights from 15% to 100% as you scroll). A slow horizontal drift on the script eyebrow.

**Contact**: the photo plays a slow Ken Burns zoom; the form card rises; inputs show an underline that grows from the left on focus and floating labels; the submit button is magnetic; success fades in a script "Thank you".

**Footer (`sa-footer`)**: the giant script "Scent Archives" wordmark sits clipped at the bottom and, scrubbed as the footer enters, rises (yPercent 40→0) and letter-spaces in. The option to reuse `m-scaling-logo` stays. Columns stagger in. Link hover: the arrow slides and the underline wipes.

### 6.8 Performance budget
- GSAP core + ScrollTrigger + SplitText + CustomEase + Lenis together are about 90 KB min (~35 KB gzip). Three.js is lazy-loaded and only on pages that use it.
- Animate only `transform`, `opacity`, `clip-path` and `filter` (filter used sparingly). Use `will-change` only during an animation.
- WebGL: DPR capped at 1.5, render paused when off-screen (ScrollTrigger `onToggle`) or when the tab is hidden, a single shared renderer, textures from Shopify `image_url: width: 1600`.
- Images: `image_url` + `srcset` via `image_tag` with `loading: 'lazy'`, except the hero (`fetchpriority: high`, preload).
- Target: Lighthouse mobile ≥ 80 and CLS ≈ 0 (reserve aspect-ratio boxes for every reveal wrapper).

---

## 7. Section Build Workflow (for every Figma request)

1. **Read the Figma frame** (desktop + mobile if given): spacing, type sizes, colors. Map them to tokens in §1.
2. **Check §5** for a stock Minimog piece to reuse (product/cart/form logic). Otherwise create `sections/sa-{name}.liquid`.
3. **Section skeleton** (keep the Minimog conventions so the editor, schemes and spacing work):
```liquid
{{ 'sa-{name}.css' | asset_url | stylesheet_tag }}  {# only if CSS > ~40 lines; else inline {% style %} #}
{%- style -%}
  #sa-{{ section.id }}{ --pt:{{ section.settings.padding_top }}px; --pb:{{ section.settings.padding_bottom }}px; }
  @media (max-width:767px){ #sa-{{ section.id }}{ --pt:{{ section.settings.padding_top_mobile }}px; --pb:{{ section.settings.padding_bottom_mobile }}px; } }
{%- endstyle -%}
<section id="sa-{{ section.id }}" class="sa-section sa-{name} m-gradient m-color-{{ section.settings.color_scheme }}"
         data-sa-section style="padding:var(--pt) 0 var(--pb)">
  <div class="{{ section.settings.container }}">
    {%- for block in section.blocks -%} … {{ block.shopify_attributes }} … {%- endfor -%}
  </div>
</section>
{% schema %}
{ "name": "SA · {Name}", "tag": "div", "class": "sa-section-wrap",
  "disabled_on": { "groups": ["header","footer"] },
  "settings": [ container, color_scheme, content settings…, padding_top/bottom(+_mobile) range 0–200 step 4 ],
  "blocks": [ … ], "presets": [ { "name": "SA · {Name}" } ] }
{% endschema %}
```
4. **Every text, image, link and color is editable** in the schema. Use `richtext`/`inline_richtext` for headings, `image_picker` with a placeholder fallback (`placeholder_svg_tag`), `url` for links, and blocks for repeatable items.
5. **Add motion with data attributes only** (§6.6). There should be no per-section JS unless the effect is unique, in which case use a small custom element `sa-{name}` registered once.
6. **Responsive:** mobile first, breakpoints `768` / `1024` / `1280`; fluid type with `clamp()`.
7. **Accessibility:** semantic headings (one h1 per page, in the hero), alt text from the image, `aria-hidden` on decorative script duplicates, a visible focus ring, a reduced-motion path, and a contrast check on plum/sand.
8. **Add to the template JSON** (`templates/index.json`, `page.about-us.json`, …) with the Figma copy as defaults.
9. **QA checklist:** theme editor add/remove/reorder works (motion re-inits), no console errors, no CLS, mobile layout, reduced motion, Lighthouse.

---

## 8. Setup Steps Before Building Sections (one time)
1. `git init` and commit the baseline.
2. Add the brand color schemes (paper / plum / sand / cocoa). Set corner radius to square and buttons to radius 0, uppercase, with letter spacing.
3. Upload the fonts (script + sans) and wire them through `use_custom_font_*` or `sa-tokens`.
4. Add the motion libs to `/assets`, create `sa-motion.js/.css` and `sa-tokens.liquid`, and hook them into `theme.liquid`. Add a `sa_motion_enabled` checkbox (plus cursor and loader toggles) to `settings_schema.json` under a new "Scent Archives Motion" group.
5. Restyle the header (transparent, centred seal) and build `sa-footer`.
6. Then build the sections page by page from Figma.


---

## 9. Build Log

### 2026-12-06 — Foundation + Header + Hero
**Global:** `snippets/sa-head.liquid` (rendered in `layout/theme.liquid` after `style-tags`): fonts (Arimo + optional Pinyon Script fallback from Google; Bickham Script Pro from the *Script font file URL* theme setting), brand CSS vars, `SA_CONFIG`, `sa-preload` flash guard (5s failsafe), GSAP 3.13 + ScrollTrigger + SplitText + Lenis 1.3.4 (all local in `/assets`).
`assets/sa-base.css` (tokens, `.sa-container` max 1920, Lenis CSS, `.sa-line` underline, cursor), `assets/sa-motion.js` (`window.SA`: `enabled`, `finePointer`, `mqMobile`, `fontsReady()`, `imageReady()`, `onScroll()`, `scrollTo()`, `lock()`, `bindMagnetic()`, `refresh()`; Lenis auto-stops on `prevent-scroll` / `sa-lock`; custom cursor via `data-cursor`, `data-cursor-text`).
Theme settings group **"Scent Archives"** in `config/settings_schema.json` (fonts, brand colors, motion toggles).

**`sections/sa-header.liquid`** (+ `sa-header.css/js`, `snippets/sa-header-nav-item.liquid`, `snippets/sa-logo-seal.liquid`): link blocks (label, url, left/right, optional dropdown menu), transparent on home → solid when scrolled, hide on scroll down, configurable mobile breakpoint, full-screen mobile menu, bag count `(01)` that updates live via `MinimogEvents cart-update` and opens the Minimog cart drawer. Header intro waits for the `sa:hero-intro` event. Placed in `header-group.json`; the old Minimog `header` + `annoucement` are kept but **disabled**.

**`sections/sa-hero.liquid`** (+ `sa-hero.css/js`): desktop/mobile images with focal point, **raw WebGL shader** (no three.js, ~0 KB lib cost): fbm mist drift, cursor lens + ripple + chromatic split + warm light, mist-clearing intro reveal, scroll zoom/blur/darken. Falls back to `<img>` automatically. Intro: handwriting mask sweep on the script title, SplitText masked lines, corner frame drawing, underline draw, scroll cue. Scroll parallax (ScrollTrigger scrub) + cursor parallax. Type scales from Figma 1920 (desktop) / 390 (mobile) frames. Added first in `templates/index.json`; the demo `slider` is **disabled**.

**Decision:** heavy three.js is only worth loading for 3D scenes (e.g. a rotating bottle). Image shaders use the lightweight raw-WebGL pattern in `sa-hero.js`; reuse it for future image effects.

### 2026-12-06 — Story split + Product feature, motion engine
**Engine (`assets/sa-motion.js`):** every `[data-sa-section]` is animated from data attributes (`data-sa-script`, `-lines`, `-fade`, `-reveal` + `-reveal-inner`, `-parallax`, `-line`, `-count`, `-stagger`/`-item`, `-tilt` + `[data-sa-glare]`; options `data-delay`, `data-stagger`, `data-y`, `data-start`). Each section has its own `gsap.context`, reverted and rebuilt on editor section load/unload. `sa-preload` is now released at DOMContentLoaded (fixes header items hiding again after their intro).
**Shared (`assets/sa-base.css`):** `--u` (1px at 1920), `.sa-arrow-link` (+ `__icon`, `__line`), `.sa-noise` (Figma plum noise), `.sa-paper` (generated paper grain), `.sa-texture`. Snippet `sa-picture` (desktop/mobile art direction + focal point).
**`sections/sa-story-split.liquid`:** desktop 160 | text | 93 gap | 718px framed image (2px #AF9667 + 10px pad) | 160, 147 top/bottom; mobile stacked: script → heading → image → body → link (60/24 padding, 32 gaps). Paragraphs merge into one block on desktop.
**`sections/sa-product-feature.liquid`:** plum #30172C + noise, 664×800 image at 241px, 197 gap, text centred vertically; mobile centred stack with 20px group gaps. A product picker fills image/title/price/link automatically.
Homepage is now: sa-hero → sa-story-split → sa-product-feature (the user removed the Minimog demo sections in the editor).

### 2026-12-06 — Menus, cleanup, speed
- Header now uses menu pickers: `left_menu`, `right_menu`, `mobile_menu` (empty = left + right). Nested menu items become dropdowns / mobile accordions. Link blocks were removed.
- Removed from groups: Minimog announcement, header, footer, mobile sticky bar, age verifier (files kept, unused). `page_transition` off, Minimog `animations` = none.
- **Every SA section must have:** Container (`full_width`, `max_width` 960–2560, default 1920 → sets `--sa-max`) and desktop + mobile top/bottom padding.
- Speed rules: intros ≤ ~2.3s total, waits capped (fonts 700ms, hero image 1.2s), scroll reveals 0.8–1.5s, cursor ring 0.18s + dot instant, Lenis lerp 0.14, hero WebGL renders at 0.75× (0.6× mobile) with 3 fbm octaves, grain static by default, header blur off by default.

### 2026-12-06 — Figma line fidelity + paper background
- `[data-sa-fit]` (sa-motion.js `SA.fit`): keeps manual line breaks (nowrap) and shrinks font only if a line overflows. Use on any heading whose Figma line breaks must hold. Story heading uses it (setting "Keep heading line breaks").
- Story body + link now scale with `--u` on desktop so Figma line breaks hold at every desktop width.
- Global: `h1–h6` inside SA sections inherit color (Minimog heading color was turning "Archive 01 / My Muse" blue).
- `.sa-paper` = watercolor-paper emboss (feTurbulence .04 ×5 + diffuse light, 700px tile, multiply 55%). Renders together with an uploaded texture; texture blend default is now Normal (Figma "Rectangle 3" export is a flat #E5E3D7 fill).

### 2026-12-06 — SA · Archive begins (sections/sa-archive-begins.liquid)
- Files: sa-archive-begins.{css,js}, snippets/sa-seal-lg.liquid (200x100 seal, rings `pathLength=1`, monogram clip wipe, dots), snippets/sa-gazelle.liquid (Figma gazelle split: 48 `.sa-gz__print` footprints ordered along the trail + `.sa-gz__anim` body with evenodd holes).
- Desktop: centered 600u column; pt 166 / pb 208; script 100, title 60 (ls 1.8), gaps 0/74/74/16, seal 379, text 16/26 max 340 (21.25em → Figma 2 lines). Gazelle box 400x374 absolute right 140 / bottom 100 (gazelle 257x296 at 12.1% / 10.9%).
- Mobile (<1024): pt/pb 50, side 24; script 55, title 33 (ls 1), gaps 0/32/32/16, seal 200, text 12/21 max 260, link 12/16 ls 1, gazelle box 220 centered, 20 below link.
- Motion: seal rings draw → monogram wipe → dots pop; footsteps appear along the trail (stagger amount 1.3) → gazelle arrives with a small hop; looping "walk" wave along the trail (only while visible; setting); hover/tap hop; pointer follow.

### 2026-12-06 — SA · Footer + performance + footsteps cursor trail
- **sections/sa-footer.liquid** (+ sa-footer.css/js), in footer-group. Seal (sa-seal-lg, draws in), tagline (textarea; desktop wraps at 9.2em = Figma 184px → 3 lines, mobile breaks at the newline → 2 lines), Explore = link_list (default `footer`), Contact = blocks (mail/instagram/phone/whatsapp/tiktok/location/link), copyright `[year]`, giant script wordmark cropped by the bottom edge (desktop 443 / 69% visible / −36 offset; mobile 77 / 80% / +10, left aligned). Desktop: pt 80, px 59, logo→tagline 62, label→list 26, items 16, columns gap 199, rule 40/40. Mobile: pt 60, px 24, logo 150, gaps 44/40, grid 164fr/178fr, items 12, rule 30/30. Built-in texture = sa-grain.webp + sa-footer-tex(-m).webp (45%).
- **Performance:** no full-section `mix-blend-mode` layers any more. `.sa-paper` → pre-baked `sa-paper.webp` (black+alpha = multiply look); hero grain → `sa-grain.webp`; product glare hidden on touch. ScrollTrigger `ignoreMobileResize`. Touch devices: no scroll-scrubbed transforms (parallax, hero scrub) and hero WebGL at 30fps — native scroll stays buttery.
- **Cursor trail** (`initTrail` in sa-motion.js): gazelle cloven-hoof prints stamped every 24px along the mouse path, alternating L/R, rotated to travel direction, ink ring on landing, fade 1.5s. One canvas, rAF only while prints live. Settings: `sa_cursor_trail`, `sa_trail_color` (#AF9667). Per-section override: `data-sa-trail="#hex"` (footer uses its text color).

### 2026-12-06 — Footer baseline fix, cart skin, page transition, template cleanup
- Footer wordmark: no fixed crop box any more. `sa-footer.js` puts a zero-size marker on the text baseline and positions the script so the **baseline sits on the bottom edge** (+ `wordmark_baseline` % of font size; desktop 2 = slightly cut like Figma, mobile −6). Area under the row = `wordmark_area` (240 desktop @1920 / 66 mobile @390). Crop only at the bottom (`clip-path`), ascenders can rise over the row. Works with any font metrics (fallback now, Bickham later).
- `assets/sa-cart.css` (loaded in cart-drawer.liquid + cart-template.liquid; cart page wrapped in `.sa-cart-page`): beige paper panel 520px, plum overlay, expo slide 0.65s, items stagger in, Arimo uppercase type, 96px framed thumbs, square qty, plum CTA with sand wipe, script empty-state title.
- `snippets/sa-transition.liquid` (rendered right after <body>; flag set in sa-head): plum curtain with curved edge rises 0.42s on internal link click (skips new-tab, hash, mailto/tel, cart/add, checkout, defaultPrevented clicks), new page lifts it away 0.62s; walking hoof prints while loading; prefetch on hover/touchstart. Setting `sa_page_transition`.
- templates/collection.json and product.json now only keep `main` (rebuild in brand later).

### 2026-12-06 — Footer wordmark: gap above + sunk like Figma
- Placement is now ink-based: `sa-footer.js` measures the real ink ascent of the wordmark (canvas `measureText().actualBoundingBoxAscent`) so the tallest letter sits exactly `wordmark_gap` below the copyright row, and the baseline sits `wordmark_baseline`% of the font size under the bottom edge. The clip height is computed from these, so it adapts automatically to any font (Pinyon fallback now, Bickham later).
- Settings: `wordmark_gap` (desktop 40, Figma px) / `wordmark_gap_mobile` (14), `wordmark_baseline` (desktop 10%) / `wordmark_baseline_mobile` (4%). `wordmark_area*` removed.

### 2026-12-06 — Trail reliability + branded cookie bar
- **Trail root cause:** with fast moves several prints are stamped with a future timestamp (`t = now + n*16`). Their ink-ring radius went negative, `ctx.arc()` threw IndexSizeError, the rAF loop died and `raf` stayed set, so the trail stopped until reload ("works sometimes"). Fix: skip prints with age ≤ 0, clamp alpha, wrap the frame in try/catch and always reschedule.
- Prints are now in **viewport** coordinates (follow the mouse during Lenis scroll / pinned sections). The trail no longer depends on GSAP (`SA.enabled`); it is created when `(any-pointer: fine)` matches (touch laptops) and ignores touch moves. It is initialised first in `SA.ready` inside try/catch.
- **Cookie bar:** `snippets/cookie-banner.liquid` now renders the branded `.sa-cookie` card (plum, grain, inner frame, script title `settings.sa_cookie_title`, hoof mark, ghost Decline + sand Allow with wipe) styled by `assets/sa-cookie.css`. Desktop is a 460px card bottom-left; mobile is inset 12px. The Minimog consent logic is kept. It shows to shoppers only when Theme settings › Cookie consent › "Show cookie consent" is on (in the editor it shows via "Design mode").

### 2026-12-06 — Bickham Script Pro installed
- `sa_script_font_url` = the Bickham Script Pro .otf on the Shopify Files CDN. It is set in settings_data and is also the schema default. `sa-head` now emits `format()` plus a typed preload. All `--sa-font-script` text (hero, story, footer wordmark…) uses it; Pinyon is only a fallback.
- With Bickham the footer fit is about scaleX 0.96 and the clip about 249px at 1920 (Figma 240). Sink defaults changed to 1% (desktop and mobile), because Bickham's small x-height would vanish at 10%.

### 2026-12-06 — Shop page (`templates/page.shop.json`) + `SA · Page hero` + `SA · Shop entries` + `SA · Marquee`
- **`templates/page.shop.json`:** renders `sa-page-hero` → `sa-shop-entries` → `sa-marquee`. `sections/sa-header.liquid` (`transparent_templates`, default `page.shop`) and `assets/sa-header.js` (`sa-hero, sa-page-hero` listener + `ev.cart.item_count` live sync) now treat Shop as a transparent-overlay hero template. `assets/sa-base.css` zeroes Minimog `.template-page #MainContent` bottom padding when SA sections are present so sections sit flush above `SA · Footer`.
- **`sections/sa-page-hero.liquid`** (+ `sa-page-hero.css/js`): Figma 1920/390 dark editorial banner with separate desktop/mobile focal images, centered desktop stack (`The collection` 80px / `SHOP THE ARCHIVE` 72px / uppercase body 18px), left-aligned mobile stack + bottom-left ruled eyebrow (`Collection №1 · Abu Dhabi, UAE`), curtain reveal, script sweep, SplitText lines, optional depth parallax, and `sa:hero-intro` dispatch.
- **`sections/sa-shop-entries.liquid`** (+ `sa-shop-entries.css/js`): `ALL ENTRIES (01)` bar with divider, product-picker entry blocks with optional `show_image_border` (default `false`), tight `-10u` desktop / `-6px` mobile script→title spacing (`Archive 01` → `MY MUSE`), notes (`Warm · Creamy · Woody`), description, price, `ADD TO BAG` + `VIEW FRAGRANCE`, full `sa-motion.js` reveals (`data-sa-lines`, `data-sa-fade`, `data-sa-line`, `data-sa-reveal`, `data-sa-count`), and Minimog `/cart/add.js` AJAX drawer integration.
- **`sections/sa-marquee.liquid`** (+ `sa-marquee.css/js`): endless `112u` beige ribbon alternating uppercase copy with miniature `64×32` oval emblem crests, automatic clone measurement for ultrawide screens, hover slow-down, and optional WAAPI scroll velocity boost.

### 2026-12-07 — `SA · Archive begins` articulated gazelle walk-in, timer & toggle
- **`snippets/sa-gazelle.liquid` + `sections/sa-archive-begins.liquid` + `assets/sa-archive-begins.{css,js}`:** added Theme Editor settings under **Gazelle**: `gazelle_walk` (`Walk-in entrance animation`, default `true` — turning off restores exact original in-place trail stagger + resting hop) and `gazelle_walk_duration` (`Walk-in timer`, `0.8s–8.0s`, step `0.2s`, default `2.6s`).
- Split `#sa-gz-shape-{{ g_uid }}` into overlapping shoulder/hip/neck SVG `clipPath` limbs (`.sa-gz__rig`: 4 legs + 2-beat head balance) driven via GSAP `svgOrigin` along an arc-length spline clear of text/CTA (`lowDipY`), stamping dissolving cloven footprints on `.sa-arc__walk-cv` before revealing the 48 permanent `.sa-gz__print` paths and handoff back to `.sa-gz__pose`.
- **Cart fixes (`snippets/cart-drawer.liquid`, `sections/cart-template.liquid`, `assets/sa-cart.css`):** both empty-state "Explore the archive" buttons now link to Shop (`/pages/shop` via `pages['shop'].url`), fixed duplicate outer/inner thumbnail borders (`.m-cart-item__image:not(.m-image)`), and adjusted `.m-cart-item__remove` padding/underline (`bottom: 0`) so the rule sits cleanly below text.

### 2026-12-16 — Product page (`templates/product.json`) + `SA · Product` + Header noise
- **`sections/sa-product.liquid`** (+ `assets/sa-product.css/js`): built the bespoke Figma Product Detail section (`Archive 01 · MY MUSE`, `#E5E3D7` beige paper + optional fractal grain filter, `show_image_border` gallery toggle, `sticky_desktop` two-column sticky behavior).
- **Interactive PDP (`sa-product.js`):** multi-slide gallery carousel with frosted round arrows, dynamic progress bars, `01 / 03` counter, touch swipe, variant media jump, zero-padded `01` quantity stepper, Minimog `/cart/add.js` + `<m-cart-drawer>` integration, olfactory notes table (`Top` / `Heart` / `Base`), and smooth expandable accordions (`DESCRIPTION`, `INGREDIENTS & CARE`, `SHIPPING & DELIVERY`). Rendered `sa-product` → `sa-marquee` at the top of `templates/product.json`, and cleared `.template-product #MainContent:has([data-sa-section])` bottom padding in `assets/sa-base.css`.
- **Product Header (`sections/sa-header.liquid` + `assets/sa-header.css`):** added `.sa-header--product` (`product_solid_bg` `#342209` + optional `product_menu_noise` subtle grain filter) so product pages display a dark textured brown bar without affecting homepage/editorial pages.

### 2026-12-16 / 2026-12-17 — Our Story (`templates/page.our-story.json`) + Contact (`templates/page.contact.json`)
- **`sections/sa-page-hero.liquid` (+ `sa-page-hero.css/js`, `snippets/sa-picture.liquid`):** extended for `templates/page.our-story.json` with `align_desktop` (`left`), `header_text_color` transparent header ink override (`#342209`), optional `eyebrow_visibility`, responsive `min_height` (`710px` at 1500px+ / `clamp(480px, 58vw, 560px)` tablet), `image_pos_y` focal override in `sa-picture`, and `scale(1.16)` scroll-safe parallax preventing black border gaps. Updated `sections/sa-header.liquid` & `sections/header-group.json` default `transparent_templates` to `page.shop, page.our-story, page.about-us, page.contact`.
- **`sections/sa-story-editorial.liquid` (`assets/sa-story-editorial.css`):** editorial split ("Our Story · Created in Abu Dhabi.") with clean `#E5E3D7` desktop surface + `640×800` right/left studio frame (or dashed placeholder card) and `sa-paper.webp` textured mobile stack.
- **`sections/sa-philosophy.liquid` (`assets/sa-philosophy.css`):** Plum `#30172C` + `.sa-noise` bottom-aligned 2-column statement ("Our Philosophy · Every Fragrance Holds a Story").
- **`sections/sa-contact-hero.liquid` & `sections/sa-contact-form.liquid` (`sa-contact-hero.css`, `sa-contact-form.{css,js}`):** built Contact hero (`559u` plum + fractal noise + blurred responsive right shell `decor_image`) and Private Enquiries section (translucent `#342209` card over full-bleed photo, borderless bottom-ruled inputs overriding Minimog globals, Shopify `{% form 'contact' %}` + `sa-contact-form` client validation).

### 2026-12-17 — Realistic 2-bone gazelle gait, `Path2D` woodcut prints & live pull sync
- **`snippets/sa-gazelle.liquid` + `assets/sa-archive-begins.js`:** upgraded `.sa-gz__rig` legs to nested two-bone upper + `-lo` shank/knee groups with circular joint masks (eliminating thigh/hock splits and chest wing leak), switched to `C1`-smooth `evalFrontLeg` / `evalHindLeg` with positive hock lift clearance (no ground-drag limp), extracted 8 genuine vector cloven hoof pairs via `Path2D` from `.sa-gz__trail` along a gentle desktop dune S-curve, and tuned mobile duration (`~2.8s–3.1s`), cadence (`~1.9 Hz`), and `envOut` without altering `data-walk="false"` OFF mode or desktop timing.
- Pulled live **Scent Archives – Dev** (`#191335727358`) edits (`templates/index.json` links/product bindings, `templates/page.*`, `templates/product.*`, `locales/en.default.json`, and `config/settings_data.json` with secret tokens blanked before pushing to GitHub).
