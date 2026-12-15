# Handoff: state of the particle homepage

Read this before changing anything. It records what exists, why it behaves as it does, and what not to undo. Branch: `claude/determined-wozniak-twvfhk`. Other docs: [homepage-style.md](homepage-style.md) (the spec), [site-pages.md](site-pages.md) (inner pages and transitions), [reference-analysis.md](reference-analysis.md) (how the reference site works), [homepage-copy.md](homepage-copy.md), [sitemap.md](sitemap.md).

## What this is

Homepage for Zenith Holding: investors and investment companies, construction partnerships, business development, building materials. Partner referrals (financing, visa, company setup, legal) are secondary. English only. `/particles` is a Three.js particle-architecture page with five chapters: tower, frame and crane, network, brick wall, closing orbit. It now serves `/`, and the other pages (Services, service pages, Partner Referrals, About, Contact, inquiry) share its theme; see [site-pages.md](site-pages.md).

Files: `public/particles/{index.html,styles.css,particles.js}`, vendored Three.js in `public/vendor/three/`, `server.mjs` (no dependencies; use `npm run dev` to restart it on server edits. Its CSP serves scripts and styles from the same origin).

## Standing rules from the owner

- Work and push only on the branch above. Do not open a pull request unless asked.
- The reference site was studied from files and videos the owner supplied. Mechanics were read, not copied. Do not try to bypass network blocks to fetch the real site.
- Follow `.agents/skills/viewport-motion/SKILL.md`: viewport-sized chapters, first scroll gesture goes to the adjacent chapter, wheel, touch, keyboard and visible links all work, buttons have a deliberate hover and a tactile press, reduced motion is respected, check desktop and mobile before handing off.
- The owner wants design opinions and recommendations, not only code.

## Behaviour that was tuned on purpose (do not undo)

- **Pace.** A guided chapter change takes 2.3 s (`TRANSITION_MS`), +0.9 s per extra chapter, max 4.2 s. The owner finds this speed right.
- **Same pace everywhere.** Wheel, Page keys, chapter links, the logo and touch swipes all use the same guided tween. Touch swipes are claimed in JS (`touchmove`, non-passive) and trigger one change after about 28 px; swipes during a change are ignored. Do not go back to native scroll-snap for touch: it felt too fast on phones. When all chapters fit, `touch-action` is `pinch-zoom` so native panning cannot fight the tween (an iPhone recording showed a bounce mid-change otherwise); it falls back to `pan-y` if a chapter is taller than the screen.
- **Particles follow the page.** The form starts dispersing the moment the page starts to move and finishes gathering as the page lands (`morphSeconds`). A long jump (logo from the last chapter) goes straight to the destination through dust and never through the intermediate forms (`shapeA → shapeB`, uniforms `uFrom/uTo/uF`). Do not delay the change to the end of the scroll; the owner rejected that.
- **Free scrolling** (no guided tween) switches chapter only past 60% of the way, and morph speed is time-based, never tied to scroll speed.
- **Density.** 36,000 particles on desktop, 12,000 on low-power devices, 5,000 on narrow screens, plus stars. The owner asked for much lower density on mobile.
- **Pointer.** Particles near the pointer are pushed away (from the reference mechanics) and swell slightly; the cursor point eases at about 4/s. A custom cursor grows over links.
- **Header.** Brand on the left; a plain text link "Discuss a Project" (no rectangle); a hamburger that opens on hover or tap with a plain, unboxed list of pages only (Home, Services, Partner Referrals, About, Contact, Language). Chapters are **not** in the menu: the bottom row shows both their numbers and names, with a compact `Build` label for chapter 2 on phones. The pause button is icon-only at the bottom left.
- **Entry.** A short counter (0.9 s) with letters that drop out, then the camera pulls in while particles fade up and the headline words rise from masks: about 3 s to a fully visible hero. The owner found the first version (5.5 s+) too long. Repeat visits and arrivals from other pages skip the counter.
- **Entry order.** Language screen (first visit or `/?language`, choice kept in `localStorage` as `zenith-lang`) → `ZENITH n%` counter (at least 1.5 s) → opening animation. Arrivals from other pages skip the language screen and counter. "Explore Services" opens `/services`. The cursor was made about 28% smaller (dot 8 px, hover disc at 72% of its `data-cursor` size, trailing disc 36 px). Menu items are 0.9 rem on desktop and 1.1 rem in the mobile overlay..
- **Homepage translations.** The seven non-English picker options now translate the **homepage only**, from `docs/homepage-locales.json` (written on `chatgpt/homepage-translations`, see `docs/homepage-localization-handoff.md`). `public/particles/locale.js` fetches that file (served at `/particles/locales.json`, the docs file is the single source), keeps the English text so it can restore it, and sets `lang`, `dir`, the title, the meta description, aria-labels, menu, chapters, scene copy and footer. Returning visitors get their stored language before anything is shown. The inner pages follow the same language (see the next point). Arabic and Persian run right to left: the scene padding, pause button and scroll hint use logical properties, and `styles.css` carries `html[dir='rtl']` overrides for the shared header and menu. Persian headings and text use Estedad (SIL OFL, self-hosted in `public/fonts/`, Arabic-script glyphs only, licence in `ESTEDAD-OFL.txt`); Arabic, Hindi, Japanese and Chinese use system font stacks with no letter-spacing or capitals; Russian uses smaller headings. Not yet checked on real devices or by a native reader. The Japanese header action is hidden under 400 px wide (the same action is in the page). The picker has a Tab trap, a copper focus ring, and moves focus to the headline after a first visit or back to the menu button after reopening by keyboard.
- **Inner-page translations.** The picker also writes a plain cookie `zenith-lang=<code>` (language code only, one year, `SameSite=Lax`, from `applyLocale` in `locale.js`), because the inner pages are rendered on the server and cannot read localStorage. `i18n.mjs` reads it (`languageFromRequest`), loads `docs/inner-page-locales.json` and lays the language over the English copy in `content.mjs` (`ui`, `services`, `referralTopics`), so anything missing falls back to English. `render.mjs` takes that copy as `c` and escapes it; `server.mjs` uses it for page titles, descriptions, the inquiry errors, the 404 and the plain-text 405/500 replies. `<html lang dir>` follows the language (`dir="rtl"` for Arabic and Persian). The form keeps the English slugs and English referral topic names as values (`Financing`, `Company setup`, ...) and translates only the shown text, so preselection and validation are unchanged. Language fonts, RTL fixes for the shared header and menu, and the Estedad face are in `public/shared/base.css`; the page parts are at the end of `public/site/site.css`. `scripts/check-locales.mjs` (part of `npm run check`) fails if a language has a missing or unknown key. English output is byte-for-byte what it was, apart from `data-label-*` attributes on the menu and capitalised "Partner Referrals". A visitor with no cookie gets English; the Accept-Language header is not used. The menu's Language item still goes to the home page picker. The language is not in the URL, so each page has one address.
- **Shared code.** Header, menu, buttons and cursor live in `public/shared/` (`base.css`, `ui.js`) and are used by the home page and the inner pages. Change them there, not in copies.
- **Page transitions.** Links to other pages play an exit (particles dissolve on the home page, dust drifts inward and fades out on inner pages) before navigating; `/particles` now redirects to `/`.
- **Mobile horizontal overflow** was a real bug (an 8 px overflow from the `.copy::before` backdrop). Fixed with the inset change, `overflow-x: clip` on `html, body` and `touch-action: pan-y pinch-zoom`. Measure it against `visualViewport` at 320, 360, 390 and 430 px: comparing `scrollWidth` to `innerWidth` hid the bug.
- Reduced motion starts paused with instant chapter changes; there is a no-WebGL fallback that shows the text.

## Changing the shapes

Each form is a sampler function in `particles.js` (`tower`, `frame`, `network`, `bricks`, `zenith`) returning `[x, y, z, nx, ny, nz]`. All forms share one point count. To change a form, replace its function (or sample a model, image, text, or the Zenith mark). Nothing else needs to change.

## How it was tested

Playwright with Chromium on a software GPU (`--use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist`); waits must be long. Run: `PORT=3111 node server.mjs`, then scripts with `NODE_PATH=$(npm root -g)`. Checked: wheel sequence (900, 1800, 2700, 3600, 2700, 1800 at 900 px height), Page keys, chapter links with heading focus, jump from the last chapter to the top (frames show one dissolve and regather), synthetic touch swipes (one chapter per swipe), horizontal overflow at four mobile widths, reduced motion, no-WebGL.

**Not verified:** real phones (touch feel, the 28 px threshold, frame rate on a real GPU).

## Preview artifact

A private claude.ai artifact copy of the page was published for review. It is built from these files with relative paths, `/…` links turned into "Preview only" notes, and a small toast script. Rebuild it from the repo files after changes rather than editing it by hand.

## Open decisions for the owner

- Only English has full-site content. Is the 1.5 s minimum counter right? (The picker shows on a first visit only; the menu Language item reopens it. This was confirmed with the owner.)
- Marketing is on the Services page as "Also available" with a first-draft page; its scope is unconfirmed.
- Keep the four-item menu?
- Optional extras: fonts closer to the reference (Oswald and Montserrat; Zenith currently uses Barlow Condensed and Instrument Sans), a halftone dot background like the reference.
