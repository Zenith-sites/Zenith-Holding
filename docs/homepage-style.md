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
- **Type** · Headlines use Barlow Condensed 700 in uppercase (self-hosted, SIL OFL) and body text uses Instrument Sans. One word per headline is drawn as an outline (`project`, `working`) as a nod to the reference, and stays real text. Lead paragraphs are muted with the few phrases that carry the message in bolder sand.
- **Particles** · Forms are volumetric: points fill a thin shell and fade toward the inside. A warm key light from the upper left and a cool rim light from the lower right colour them, so each form shows gold on lit faces, blue-white on shadowed ones, and sand highlights. Points are soft additive sprites with a slow twinkle over a dense star field.
- **Layout** · Copy sits on one side and the form on the other, alternating by chapter. On narrow screens the form sits in the space above the copy and scales to fit it.
- **Header and index** · A slim header with the logo, Services, About, Contact, and **Discuss a Project**. A numbered chapter index on the right edge shows the current chapter and its name.
- **Buttons** · Plain fills: solid sand for primary and an outline for secondary. On hover or keyboard focus the label slides down and out while a copy slides in from above, the arrow nudges, and the button presses in on activation. The cursor disc supplies the large hover signal.

## Motion and interaction

- **Continuous background, guided text.** Chapters are one dynamic viewport high. The first wheel gesture or **Page Down** or **Page Up** key moves to the adjacent chapter over 2.3 s with an ease-in-out curve, and the rest of that gesture, including trackpad inertia, is ignored. Native scroll snapping covers touch. The particle cloud follows the scroll position continuously and with damping, so it keeps moving while the text stays aligned and readable.
- **Pace.** The reference is slower than the first study: each change takes several seconds. Between forms the cloud disperses into dust across the whole screen and gathers into the next form, as in the reference. Speeds are the constants at the top of `particles.js` (`TRANSITION_MS`, `MORPH_RATE`, `POINTER_RATE`).
- **Pointer.** The cursor pulls the volume: particles within about a third of the screen height of the cursor are drawn toward it, strongest at the centre and fading to nothing at the edge, so that part of the form stretches out to meet the pointer. The pull is computed in the vertex shader in screen space, eases in and out with a little lag, brightens the pulled particles slightly, and is mouse-only. It is off for touch, reduced motion, and paused motion. The whole form also leans slowly toward the cursor. Strength and radius are `uPull` and `uRadius` in the shader and render loop.
- **Preloader.** A large condensed counter on near-black: `ZENITH` as an outlined word, like the headlines, then the percentage in solid sand. At 100% both slide up out of a mask, the curtain fades, and the particles assemble from dust. It is skipped for reduced motion and without WebGL, hides itself after 9 s as a failsafe, and keeps the content inert while it runs.
- **Cursor.** On devices with a mouse, a white dot leads and a translucent disc follows with lag. Over links and buttons the disc grows and fills white with an inverting blend, and it shrinks on press. Touch and keyboard users keep the system pointer and focus rings.
- When a chapter becomes current its text rises in over about 360 ms.
- At rest the form sways slightly and the camera follows the pointer a little.
- **Reduced motion** · Starts paused. Forms switch between chapters without morphing, spinning, or drifting, and navigation jumps instantly.
- **Pause motion** · The header button toggles the same still view for anyone.
- Chapter links move focus to the chapter heading. A skip link and the chapter order give keyboard users the same route as pointer users.
- If WebGL is unavailable the page falls back to a warm gradient and keeps all content and navigation.

## Build notes

- `public/particles/particles.js` generates every shape from code with seeded randomness, so there are no model files. Each shape has the same number of points: 64,000 on desktop and 18,000 on small or low-core devices. Normals are generated with the points for lighting.
- Three.js is vendored as a minified bundle of only the classes used (`public/vendor/three/three.js`, MIT licence alongside). The server's content security policy allows only same-origin scripts, so the bundle is served locally. Run `node scripts/build-three.mjs` to rebuild it.
- Sections are positioned from their measured offsets, and the pixel ratio is capped at 2 (1.5 on small devices).

## Decisions to confirm

- Whether the five forms read as intended with real photography and projects, once they exist. The frame and brick wall are the most literal and the easiest to swap.
- Whether `Explore Services` should scroll to the first service chapter, as built, or open `/services` as the sitemap lists.
- Whether the outlined word and the pointer lean feel right for an investor audience, or should be reduced.
- Which of the existing draft pages should adopt this style, and whether `/particles` should replace `/`.

## Checks run

Desktop (1440×900) and mobile (390×844) screenshots of all five chapters. One wheel gesture lands on each adjacent chapter forward and backward without skipping. Page Down, Page Up, chapter links, focus on the heading, no horizontal overflow, the hover state of the button, reduced motion, the pause control, and the no-WebGL fallback. The preloader and custom cursor were checked on desktop, and the mobile layout was checked at 390×844. Touch swipes were not verified in the automated browser, which did not scroll on synthetic touch input even in the existing `/assembly` prototype. Rendering used a software GPU, so frame rate on real devices is untested.
