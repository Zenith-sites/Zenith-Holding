# Working rules for any assistant or developer on this repo

Several people and AI assistants (Claude, ChatGPT and others) may work here at the same time. These rules keep their commits from colliding. Read `docs/handoff.md` too: it lists behaviour that was tuned on purpose and must not be undone.

## Branches and merging

- Never commit to `main`. Every task gets its own branch from the latest `main`: `<tool>/<short-topic>` (for example `chatgpt/about-copy`, `claude/language-rtl`).
- Work only on your own branch. Never push to, merge into, or rewrite another branch.
- Never force-push. If a push is rejected, fetch, merge the remote branch, and tell the owner.
- Keep a task small: one topic, one pull request. Open a pull request only when the owner asks, and never merge or approve one yourself.
- Before opening a pull request, merge the latest `main` into your branch and run `npm run check`.
- After a pull request is merged, do not reuse the branch for new work. Start a new one from `main`.

## Who touches what

To avoid editing the same lines, stay inside the files your task needs.

| Area | Files | Notes |
|---|---|---|
| Page copy and data | `content.mjs` | Services, referral topics, inquiry options, menu. Keep the existing field names and shapes. |
| Page templates | `render.mjs`, `public/site/site.css`, `public/site/site.js` | Inner pages (Services, About, Contact, inquiry). |
| Home page | `public/particles/*` | Three.js scene, language screen, loader. Ask first. |
| Shared UI | `public/shared/*` | Header, menu, cursor, buttons. Used by every page: change only when asked. |
| Server | `server.mjs`, `i18n.mjs` | Routes, security headers, form handling, language choice (cookie) and English fallback. |
| Translations | `docs/homepage-locales.json`, `docs/inner-page-locales.json` | Same keys as the English copy (`content.mjs` `ui`, the homepage markup). Plain text. |
| Docs | `docs/*`, `README.md` | Record what you changed and any open question. |

If your task needs a file outside its area, say so in the pull request instead of making a wide change.

## Content rules

- English is the source language. The language picker also offers Arabic, Simplified Chinese, French, Hindi, Japanese, Persian and Russian; the translations are in `docs/homepage-locales.json` and `docs/inner-page-locales.json` and have not had a native-speaker review. When you change English copy, say which translations it affects and leave them alone unless asked; `npm run check` fails if a language is missing a key.
- Audience: investors and investment companies. Main services: construction partnerships, business development, building materials. Partner referrals (financing, visa, company setup, legal) are a secondary service.
- Write plain, careful English. Do not invent claims, numbers, clients, projects, prices, licences or credentials. Unverified items are listed in `docs/site-pages.md`; leave them as drafts and ask.
- Do not change the look (colours, fonts, spacing, motion) while editing copy.

## Technical rules

- No dependencies: Node 22, no build step. Run with `PORT=3111 node server.mjs` and restart after edits (files are cached in memory).
- The Content Security Policy is `default-src 'self'`: no inline scripts and no inline `style` attributes. Every new static file needs a route in `server.mjs`.
- Check desktop and mobile (320 to 430 px wide, no horizontal overflow) and reduced motion before calling work done.
- Do not put private details (emails, names, tokens) in commits, pull requests or outside services.
