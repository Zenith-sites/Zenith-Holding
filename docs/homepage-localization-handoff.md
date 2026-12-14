# Homepage localization handoff

[Homepage translation data](homepage-locales.json) covers the seven non-English options currently listed by the picker. The source is the English [particle homepage](../public/particles/index.html) at commit `0924d37`. The data is ready for content review and integration by Claude Code.

The approved language picker stays as it is, including its options, greetings, first-visit flow, animations, and menu entry. This handoff covers the homepage only. English remains the source and fallback for the homepage. Services, About, Contact, Partner Referrals, and the inquiry form have their own copy scope.

## Placement guide

| Content keys | Homepage placement |
| --- | --- |
| `meta` | Page title and meta description |
| `a11y` | Skip link, header and footer logo labels, chapter and footer navigation labels |
| `menu` | Homepage menu and shared labels on the homepage footer. Use `open` and `close` for the toggle label and `closeButton` for the visible mobile close button. |
| `motion` | Motion button labels and tooltips for its two states, plus the scroll hint |
| `actions` | Homepage buttons and links. Keep the two rolling copies of each label in sync. Use the same `discussProject` label in the header, hero, and final chapter. |
| `serviceLabel` | The service eyebrow on the three service chapters. Keep the chapter numbers. |
| `chapters` | Chapter index and content. Keys match the existing anchors. Use `navShortLabel` for the compact construction label and `navAriaLabel` where supplied. |
| `chapters.start.referralPrompt` and `copyright` | Referral question before its link, and the footer copyright line |

Render each ordered text segment with its exact punctuation and spacing. `outline` and `strong` specify the existing visual emphasis within a sentence. Segment order is local to each language. Keep Zenith Holding’s name, chapter IDs, link destinations, and service roles. The translations describe introductions to partners without making promises about loan approval or other partner decisions.

Arabic and Persian use `rtl`. Simplified Chinese uses the existing `zh-Hans` code. When integrating, verify the homepage document language and direction and check typography, wrapping, chapter labels, and buttons at 320–430 px. Open each destination from the translated homepage to confirm the links still work with the current English inner pages.

## Keyboard focus note for Claude Code

**Observed on commit `0924d37` in desktop Chromium.** On a first visit with fresh local storage, open `/` and leave **Choose your language** open. Focus starts on **English**. Press **Tab** through the language choices and continue past the last one. Focus reaches controls outside the modal, including **Skip to content** and the **Pause motion** button behind it.

For the accessibility follow-up, verify that **Tab** and **Shift+Tab** cycle through the picker while it is open, with a visible focus indicator. After a first-visit selection, focus should land on visible homepage content once entry finishes. When opened from the menu, closing or completing the selection should return focus to a visible menu control. Check both regular and reduced-motion settings. Start with [the picker](../public/particles/language.js), [the page entry and reopen logic](../public/particles/particles.js), and [the homepage structure](../public/particles/index.html).
