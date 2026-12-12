# Zenith design studies audit

Baseline `18f39c3`, reviewed with UI UX Designer’s UX critique, accessibility, and motion guidance. The review follows the investor’s path from orientation to a service or a draft inquiry. The independent prototype remains in English.

| Study | Baseline observation | Priority and effort | Updated interaction |
| --- | --- | --- | --- |
| The Line | The opening content has one direct destination. The other services depend on finding the chapter index. | Moderate · Small | Two service shortcuts appear alongside the construction action. The keyboard can reach the chapter index before the main content and use Page Up and Page Down on full-screen chapters. |
| The Decision | The three buttons show the goal names. The outcomes are easier to discover with the photo preview, which changes on hover and focus. The final action shows a status sentence. | High · Medium | Each goal states what it covers before activation, including on touch. The inquiry flags an empty message in context and presents an editable review of the chosen service, preparation, and actual message. |
| The Brief | The last sheet tells visitors what to have ready. There is no way to mark their own readiness or transfer it to the inquiry. | High · Medium | Three optional, labeled checkboxes report progress. Checked items appear in the construction inquiry review. The label of each sheet identifies the brief as illustrative. |
| Across studies | The earlier chapter index comes after the main content in keyboard order. Entry and copper transitions run for as long as 880 ms. | Moderate · Small | Move chapter navigation ahead of the content and use shorter entrance transitions while preserving reduced motion and normal scrolling inside taller sections. |

## Motion and comparison

- Chapter entry uses a 360 ms text rise. The copper alignment and paper turn use 400 ms ease-out transitions. The chosen goal label travels for 380 ms. Press feedback stays within 190 ms. The browser handles smooth scrolling between adjacent chapter anchors.
- The downloadable comparison keeps the exact baseline assets and interaction code. The switch aligns the same chapter and the same Decision goal and preparation option. Each version keeps its own message drafts. Version selection controls are outside the study viewport.
- This is a prototype review using browser checks of layout, control labels, keyboard focus, motion settings, and representative interactions. It does not establish WCAG conformance or reproduce assistive-technology testing.
