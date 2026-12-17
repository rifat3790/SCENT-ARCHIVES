# SCENT-ARCHIVES

Shopify theme for **Scent Archives**, a modern perfumery from Abu Dhabi, UAE. It is built on Minimog 5.8 with a custom `sa-` layer: brand sections (`SA · Header`, `SA · Hero`, `SA · Story split`, `SA · Product feature`, `SA · Archive begins`, `SA · Page hero`, `SA · Shop entries`, `SA · Product`, `SA · Story editorial`, `SA · Philosophy`, `SA · Contact hero`, `SA · Contact form`, `SA · Marquee`, `SA · Footer`), GSAP/Lenis motion, the Bickham Script Pro font, a gazelle footsteps cursor trail and a page-transition curtain.

- **How everything works** (fonts, sizes, colors, sections, animations, settings): [SCENT_ARCHIVES_README.md](SCENT_ARCHIVES_README.md). The same text ships inside the theme as `snippets/sa-readme.liquid`.
- Original planning notes and build log: [SCENT_ARCHIVES_THEME_GUIDE.md](SCENT_ARCHIVES_THEME_GUIDE.md)

## Develop
```bash
shopify theme pull --store <store>.myshopify.com --theme <theme-id>
shopify theme push --store <store>.myshopify.com --theme <theme-id> --only <changed files>
```

> `config/settings_data.json` is committed with the Google Maps key (`gm_api`) and the Instagram token (`instagram_token`) blanked. Enter your own in the theme editor.
