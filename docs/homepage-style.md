# Homepage style: particle architecture

First visual style for the English homepage, built from the 3D particle-site reference. Open `/particles` with the local server running. The route sits beside `/studies` and `/assembly`, so the existing draft homepage at `/` stays available for comparison.

## Idea

One full-screen WebGL scene sits behind the page. A single cloud of particles reshapes itself as the visitor moves between chapters, so the page reads as one object changing form rather than five separate screens. The forms are abstract architecture drawn from Zenith's three services. They do not depict real projects.

| Chapter | Anchor | Form | Why |
| --- | --- | --- | --- |
| 01 Overview | `#overview` | Stepped tower with a spire on a faint ground halo | The zenith: the highest point of a building. |
| 02 Construction Partnerships | `#construction` | Concrete frame under construction beside a tower crane | The project stage, before it is finished. |
| 03 Business Development | `#business` | Sphere of connected nodes with a few larger hubs | Partnerships and growth paths. |
| 04 Building Materials | `#materials` | Running-bond brick wall being laid, with a pallet of bricks | Specifications, quantity, and delivery. |
| 05 Start | `#start` | Orbits around a rising axis that ends in one bright apex | A conversation converging on a starting point. |

Copy comes from [the homepage copy](homepage-copy.md). Each chapter keeps one heading, one sentence, and one action. The last chapter also holds the compact Partner Referrals link and the footer.

## Look

- **Palette** · Near-black `#0a0b0c`, sand `#f1e8d9` for text and most particles, copper `#e39560` for accents, and a few steel-blue particles for depth. Muted body text is `#bcb09f`.
- **Type** · Instrument Sans at weight 600 with tight tracking. One word per headline is drawn as an outline (`project`, `working`) as a nod to the reference. The word stays real text.
- **Layout** · Copy sits on one side and the form on the other, alternating by chapter. On narrow screens the form sits in the space above the copy and scales to fit it.
- **Header and index** · A slim header with the logo, Services, About, Contact, and **Discuss a Project**. A numbered chapter index on the right edge shows the current chapter and its name.
- **Buttons** · A copper plane rises under the label on hover and focus, the arrow travels with the gesture, and the button presses in on activation.

## Motion and interaction

- Chapters are at least one dynamic viewport high. The first wheel gesture or **Page Down** or **Page Up** key moves to the adjacent chapter and later wheel events from the same gesture are ignored. Native scroll snapping covers touch.
- The shape morphs during that move: each particle follows its own timing and curves through a short swirl.
- When a chapter becomes current its text rises in over about 360 ms.
- At rest the form sways slightly and the camera follows the pointer a little.
- **Reduced motion** · Starts paused. Forms switch between chapters without morphing, spinning, or drifting, and navigation jumps instantly.
- **Pause motion** · The header button toggles the same still view for anyone.
- Chapter links move focus to the chapter heading. A skip link and the chapter order give keyboard users the same route as pointer users.
- If WebGL is unavailable the page falls back to a warm gradient and keeps all content and navigation.

## Build notes

- `public/particles/particles.js` generates every shape from code with seeded randomness, so there are no model files. Each shape has the same number of points: 26,000 on desktop and 11,000 on small or low-core devices.
- Three.js is vendored as a minified bundle of only the classes used (`public/vendor/three/three.js`, MIT licence alongside). The server's content security policy allows only same-origin scripts, so the bundle is served locally. Run `node scripts/build-three.mjs` to rebuild it.
- Sections are positioned from their measured offsets, and the pixel ratio is capped at 2 (1.5 on small devices).

## Decisions to confirm

- Whether the five forms read as intended with real photography and projects, once they exist. The frame and brick wall are the most literal and the easiest to swap.
- Whether `Explore Services` should scroll to the first service chapter, as built, or open `/services` as the sitemap lists.
- Whether the outlined word and the pointer parallax feel right for an investor audience, or should be reduced.
- Which of the existing draft pages should adopt this style, and whether `/particles` should replace `/`.

## Checks run

Desktop (1440×900) and mobile (390×844) screenshots of all five chapters. One wheel gesture lands on each adjacent chapter forward and backward without skipping. Page Down, Page Up, chapter links, focus on the heading, no horizontal overflow, the hover state of the button, reduced motion, the pause control, and the no-WebGL fallback. Touch swipes were not verified in the automated browser, which did not scroll on synthetic touch input even in the existing `/assembly` prototype. Rendering used a software GPU, so frame rate on real devices is untested.
