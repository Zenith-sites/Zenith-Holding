# Inner pages

Every page except the home page shares the home page's look: near-black background, sand text, copper accents, Barlow Condensed headlines, the same header, hamburger menu, text-roll buttons, and custom cursor. They have no WebGL. A light 2D dust field sits behind them and does the page-transition work.

## Files

| File | Role |
| --- | --- |
| `content.mjs` | Services (Construction Partnerships, Business Development, Building Materials, Marketing), referral topics, inquiry options, menu. Edit copy here. |
| `content.mjs` `ui` | The English interface copy for these pages (same shape as `docs/inner-page-locales.json`). |
| `i18n.mjs` | Picks the language from the `zenith-lang` cookie and lays the translation over the English copy. |
| `docs/inner-page-locales.json` | Reviewed translations (Arabic, Simplified Chinese, French, Hindi, Japanese, Persian, Russian) of the inner pages, form, 404 and server messages. See `docs/inner-page-localization-handoff.md`. |
| `render.mjs` | Page templates (they take the language copy `c`): layout, Services, service detail, Partner Referrals, About, Contact, inquiry, 404. |
| `public/shared/base.css` | Fonts, tokens, header, menu, buttons, cursor. Used by the home page and the inner pages. |
| `public/shared/ui.js` | Cursor, menu, and the page-transition helper. Used by both. |
| `public/site/site.css`, `site.js` | Inner-page layout and the dust field. |
| `server.mjs` | Routing and the inquiry form handling. `/` serves the particle page; `/particles` redirects to `/`. |

## Pages

- **Services** `/services` · Everything Zenith Holding does, in three groups: **Core services** (Construction Partnerships, Business Development, Building Materials), **Also available** (Marketing) and **Partner referrals** (Financing, Visa, Company setup, Legal). Each row is a full-width link with a number, a large title, one line of description, and an arrow; hover slides the title and lights the row.
- **Service pages** `/services/<slug>` · Heading and one-line intro, **Start a conversation** with the main action, **How it works** (three steps), **What to share** (a short checklist taken from the inquiry paths in the sitemap), the other services, and a closing band. No photographs: the old stock photos were illustrative and are no longer used on these pages.
- **Partner Referrals** `/services/partner-referrals` · The introduction role in one sentence, then a section per topic with an anchor (`#financing`, `#visa`, `#company-setup`, `#legal`) and a **Request an Introduction** link that opens the inquiry form with the topic selected.
- **About**, **Contact** · Short and factual. Contact lists the inquiry paths. No contact details are shown until verified ones exist.
- **Inquiry** `/inquire`, `/inquire/complete` · The same draft form as before, restyled. The service can be preselected with `?service=` and the referral topic with `&topic=`. Submissions are validated and discarded.

## Transitions

- **Home to a page** · The home page's particles dissolve and fly past the camera while the copy fades (0.8 s), then the page loads. On arrival the dust field starts dense and bright, close to where the particles ended, and settles into a faint ambient field (1.5 s) while the heading and sections rise.
- **Page to page** · The dust drifts a little toward the centre while fading out, with the content (0.5 s; nothing is left parked on screen); the next page's dust settles (0.8 s).
- **Page to home** · Same exit; the home page skips the counter and plays its short opening (1.5 s), so the particles assemble from nothing.
- **Direct load or reload** · No exit; the content rises once and the dust fades in.
- Reduced motion and middle-click or modified clicks navigate at once, and a page restored from the back-forward cache reloads instead of showing its exited state. The origin of a transition is passed through `sessionStorage` (`zenith-from`).

## Suggested next pages

Not built. Each needs content the owner has not given yet.

- **Projects** · Verified project profiles (stage, scope, Zenith's role) as soon as there are any. The strongest proof point for investors, and the place where photography returns.
- **How we work** · An expanded process page, if About grows beyond a few paragraphs.
- **Insights** · Short market notes, which also supports Marketing.
- **Partners** · Who the referral partners are, once they can be named.
- **Related websites** · The two sites mentioned in the sitemap, once their names and purposes are known.
- **FAQ** · Mostly for referrals: what the partner decides, what Zenith does, what it costs.

## Not yet decided

Marketing's scope and whether it is a separate service or part of Business Development; verified About copy and credentials; contact details; any further activities beyond the ones listed in `docs/sitemap.md` (this page lists all those found in the repository).
