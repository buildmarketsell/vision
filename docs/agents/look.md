# VISION notes: look

- **Role:** how everything looks
- **Get there:** any screen, in every theme
- **Verify:** `npm run control -- walk`, with `--theme`
- **Affects:** every screen
- **Keep in mind:** everything below

## Look (Dan, 2026-11-19: "look at how beautiful notion is... i want our app to be that beautiful")
- Notion is the reference for every screen: flat gray sidebar, plain icons, soft gray hover and selection, colored tags (`--color-tag-*`), big bold page titles. Compare with a Notion screenshot before calling a screen done.
- Claude header shows no "Ready": the pill appears only for Working, Needs you, Starting, Stopped (Dan: "that ready has absolutely no point").
- No bars about connectors (needs sign-in, failed to connect): Claude says so when it needs one (Dan asked twice on 2026-11-19; the unit test in `banners.test.ts` guards it). Only "Browser connected" and usage limits get bars (`chatBanners.ts`).
- While Claude works, the chat shows Claude Code's line, not a card: a twinkling orange ✻, a playful verb and the seconds (`WorkingLine` in `LiveCards.tsx`). Dan: "i like it more the way its in claude code".

## Themes
- One file per theme in `src/renderer/themes/` (colors, shadows, editor syntax colors), listed in `themes/index.ts`; the picker is in Settings. Started 2026-11-17 with VISION Light and Catppuccin Mocha (MIT palette); Dan will add more.
- New theme: copy `catppuccinMocha.ts`, fill every color (TypeScript checks none are missing), add it to `THEMES`. Never hard-code a color in CSS or components: add a token to `visionLight.ts` (which defines the list) and every theme.
- `src/renderer/core/appTheme.ts` applies the chosen one as CSS variables and remembers it; the terminal and Monaco follow it (`activeTheme()`, `monacoThemeName`). `theme.ts` keeps only what all themes share (sizes, radii, motion).

## Colors and neon (Dan, 2026-11-20)
- Settings → Colors: accent (Theme default, 7 presets, any color via the Mac's picker) and the neon around the chat box (follows the accent by default), plus Neon on/off. `src/renderer/core/customColors.ts`, saved in localStorage `vision.colors`.
- The overrides are set on `<body>`; themes write theirs on `<html>`, so Dan's colors win and survive theme switches. Hover, soft fill and focus ring are mixed from the accent with `color-mix`; text on accent buttons picks white or near-black by contrast (`readableOn`, `src/shared/customColors.ts`, unit tested).
- Neon: `.neon` ring in `Composer.tsx`, styles in `chat-controls.css`: a rotating conic gradient masked to a 1.5px ring, transform-only animation, faster while Claude works, still under reduced motion. Test: `settingsColors.spec.ts`.

## Motion and scrollbars (Dan, 2026-11-20, after beui.dev's motion components)
- Feature menu and file tree: hover and selection are pills that glide between rows (`components/GlideHighlight.tsx`, `styles/glide.css`): `HoverGlide` follows the pointer and keyboard focus, `SelectedGlide` follows the selected row. The list needs `position: relative` and the pills come before its rows.
- File tree (`explorer/renderer/file-tree.css`): new rows fade in 25 ms apart (max 100 ms), a guide line under each open folder, folder icons turn as they open. Selection stays a static background.
- Scrollbars: no track, thin rounded thumb in the theme's `syntax.scrollbar` colors, shown only while scrolling or pointed at (`core/scrollbars.ts` sets `data-scrolling` / `data-scrollbar-hover`; `styles/scrollbars.css`). Never set `scrollbar-color`/`scrollbar-width`: Chromium then ignores the `::-webkit-scrollbar` styles.
- Theme switch: beui's circle blur via the View Transitions API (`revealTheme` in `core/appTheme.ts`, `styles/theme-reveal.css`): the new theme grows from the click, 700 ms, blur 8px → 0. Instant under reduced motion.
- Grain on both menus (`styles/grain.css`, after beui's grain gradient shader, done in CSS instead of WebGL so it can run all day): four drifting color clouds from `--color-grain1…4` (pastel in light themes, faint in dark so text stays readable) plus SVG film grain. Hidden with Reduce Transparency. Every theme needs the four grain colors.
- All in CSS (transform/opacity, `--ease`), no motion library. Test: `motion.spec.ts`.

## App icon
- `build/icon.icns` (eye under an arc, after Dan's reference, 2026-11-19), drawn by `scripts/make_icon.py`. To change it: edit the script, make `build/icon.png`, rebuild the `.icns` with `sips` + `iconutil`, then `npm run dist`.
