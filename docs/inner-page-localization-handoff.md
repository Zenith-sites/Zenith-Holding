# Inner-page localization handoff

[Translation data](inner-page-locales.json) covers Arabic, Simplified Chinese, French, Hindi, Japanese, Persian, and Russian. The source is `main` at `0924d37`. Service names and shared navigation match the existing homepage translation package at `77254a2`.

The scope is the public inner pages and their form and error states. Keep the existing homepage translations, picker, page transitions, URLs, content order, and request handling. The experimental studies stay outside this content handoff.

| Keys | Placement |
| --- | --- |
| `shared`, `meta` | Inner-page header, menu, footer, accessibility labels, meta descriptions, and the completion page title. Map `shared.menu.open` and `shared.menu.close` to both toggle states. |
| `directory`, `servicePage`, `services` | Services directory, shared service-detail labels, and the four service pages. Use each service’s `title`, `summary`, and `intro` in the corresponding existing positions. `steps` contains heading and body pairs in the current order. `share` follows the current checklist order. Use `servicePage.coreService` for the core eyebrow and `directory.extraTitle` for Marketing’s eyebrow. |
| `partnerReferrals`, `referralTopics` | Partner Referrals page, the directory’s referral rows, and referral options in the inquiry. Keep the responsibility copy next to the referral options. |
| `about`, `contact` | About and Contact. The Contact rows reuse the inquiry option copy. |
| `inquiry` | Inquiry page, form labels, demo notice, confirmation, and general inquiry option. The service options reuse `services[slug].title` and `services[slug].prompt`. The referral option reuses `partnerReferrals.title` and `partnerReferrals.prompt`. |
| `notFound`, `errors` | The 404 page and the existing server response messages. The form demo uses the current validation limits and continues to discard submissions. |

Use the existing locale codes and selection from the homepage. Use English as the source fallback for an unsupported locale or missing message. Carry the selected locale through direct visits, refreshes, and the inquiry response when integrating. Set the inner pages’ document language and direction, with RTL for Arabic and Persian. Reuse the existing visual system. Data values are plain text for HTML-escaped rendering. Keep the visible and accessibility copies of each rolling button label in sync.

Preserve the service slugs and the canonical classification used for grouping. The current inquiry route also uses the canonical English referral topic names as query and form values, such as `Financing` and `Company setup`. Localize the displayed option text and keep the underlying values stable so preselection and validation continue to work.

For integration review, check the Services directory, an individual service, referral links with preselected topics, About, Contact, form validation and confirmation, and 404 in all seven locales. Include desktop, 320–430 px mobile, keyboard focus, reduced motion, and both RTL locales. The translations preserve the present three core services, Marketing as an additional service, and referral decisions with the provider.
