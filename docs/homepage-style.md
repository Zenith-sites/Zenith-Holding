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
- **Header and index** · A quiet header with no boxes: the logo on the left, **Discuss a Project** as a plain text link with an arrow, and a menu toggle, as in the reference. The numbered chapter index sits at the bottom centre on every screen size, with chapter names as tooltips. A small icon-only play/pause control sits at the bottom left beside the scroll hint.
- **Buttons** · Plain fills: solid sand for primary and an outline for secondary. On hover or keyboard focus the label slides down and out while a copy slides in from above, the arrow nudges, and the button presses in on activation. The cursor disc supplies the large hover signal.

## Motion and interaction

- **Continuous background, guided text.** Chapters are one dynamic viewport high. The first wheel gesture or **Page Down** or **Page Up** key moves to the adjacent chapter over 2.3 s with an ease-in-out curve, and the rest of that gesture, including trackpad inertia, is ignored. Native scroll snapping covers touch. The particle cloud follows the scroll position continuously and with damping, so it keeps moving while the text stays aligned and readable.
- **Pace.** The reference is slower than the first study: each change takes several seconds. Between forms the cloud disperses into dust across the whole screen and gathers into the next form, as in the reference. Speeds are the constants at the top of `particles.js` (`TRANSITION_MS`, `MORPH_RATE`, `POINTER_RATE`).
- **Touch.** A vertical swipe claims the gesture and triggers one guided chapter change at the same pace as the links and wheel, rather than the browser's quick native snap. Swipes made during a change are ignored; when every chapter fits the screen the page sets `touch-action: pinch-zoom` (and `overscroll-behavior: none`) so the phone's own scroll can never run alongside the guided one (a recording from an iPhone showed the page jumping back mid-change before this); inside a tall chapter, or past the first and last chapter, the swipe scrolls normally.
- **Direct morph.** Morphing is time-based, not scroll-based: the cloud heads for the chosen chapter at a capped speed (`MORPH_SPEED`, about 2 s per change), and a chapter is chosen only once the page is past 60% of the way. A long jump (logo or Home from the last chapter) dissolves once and regathers into the destination, without passing through the intermediate forms. During a guided scroll the form starts dispersing the instant the page starts to move and takes as long as the page does (`morphSeconds`), so particles and titles travel together and the destination form is complete as the page lands. Each frame keeps a `from → to` pair (`uFrom`, `uTo`, `uF` in the shader); reversing mid-morph reuses the same pair.
- **Density.** 36,000 particles on desktop, 12,000 on low-power devices, 5,000 on narrow screens (with slightly larger points so the form still reads), plus 1,500 / 700 / 400 background stars.
- **Changing a form.** Each form is a sampler function in `particles.js` (`tower`, `frame`, `network`, `bricks`, `zenith`) returning `[x, y, z, nx, ny, nz]`. Replace one to change its shape; all forms share one point count.
- **Pointer.** Modelled on the reference's saved page, which was read for its mechanics. A ray from the pointer meets the plane through the form, and that point eases toward the pointer at about 4 per second. Particles within a radius of it (about 29% of the visible height) are pushed by the direction from the cursor point toward the camera: straight out of the surface at the centre, sideways at the rim. They also swell and brighten slightly, and the push grows during chapter changes. The whole form also leans toward the pointer at the same easing rate. It is mouse-only and off for touch, reduced motion, and paused motion. Constants: `uRadius`, `uPush`, `POINTER_TILT`, `POINTER_RATE`.
- **Colour.** Each particle takes its colour from a slow 3D noise field that drifts through the volume, blue `#4089dd` to orange `#f48c18`, with a soft key light on top, as in the reference.
- **Preloader.** A small letter-spaced `ZENITH n%` counter. At 100% each character dips and drops 200 px while fading, one after another (0.8 s each, 0.5 s stagger, back-in easing), then the camera pulls in from far away while the particles fade up (3 s, quartic ease-out). The headline words then rise out of masks (from 1.25 s), the rest of the hero copy follows, and the header drops in. It is skipped for reduced motion and without WebGL, hides itself after 9 s as a failsafe, and keeps the content inert while it runs.
- **Cursor.** On devices with a mouse, a 14 px white dot follows instantly and blends by difference. Over links and buttons it swells into a 100 px inverting disc (320 px over the logo, set with `data-cursor`), while a dim disc trails behind with lag and shrinks to nothing. It presses in on click. Touch and keyboard users keep the system pointer and focus rings.
- **Menu.** A hamburger at the right of the header. Hovering it with a mouse, or clicking, tapping, or pressing Enter, opens a free-floating, right-aligned list of the pages (Services, Partner Referrals, About, Contact) with no box behind it, whose items drop in from above with a springy ease. Hovered items slide left. Escape or leaving closes it. On narrow screens it is a full-height overlay with a Close item.
- **Reduced motion** · Starts paused. Forms switch between chapters without morphing, spinning, or drifting, and navigation jumps instantly. The preloader and pointer reaction are off.
- **Pause motion** · The icon button at the bottom left toggles the same still view for anyone. It has a visually hidden label and a tooltip.
- Chapter links move focus to the chapter heading. A skip link and the chapter order give keyboard users the same route as pointer users.
- If WebGL is unavailable the page falls back to a warm gradient and keeps all content and navigation.

## Build notes

- `public/particles/particles.js` generates every shape from code with seeded randomness, so there are no model files. Each shape has the same number of points: 36,000 on desktop and 12,000 on small or low-core devices (thinned from 64,000 and 18,000 so the volumes read as hollow shells; points are slightly larger to compensate). Normals are generated with the points for lighting.
- Three.js is vendored as a minified bundle of only the classes used (`public/vendor/three/three.js`, MIT licence alongside). The server's content security policy allows only same-origin scripts, so the bundle is served locally. Run `node scripts/build-three.mjs` to rebuild it.
- Sections are positioned from their measured offsets, and the pixel ratio is capped at 2 (1.5 on small devices).

## Decisions to confirm

- Whether the five forms read as intended with real photography and projects, once they exist. The frame and brick wall are the most literal and the easiest to swap.
- Whether `Explore Services` should scroll to the first service chapter, as built, or open `/services` as the sitemap lists.
- Whether the outlined word and the pointer lean feel right for an investor audience, or should be reduced.
- Which of the existing draft pages should adopt this style, and whether `/particles` should replace `/`.

## Checks run

Desktop (1440×900) and mobile (390×844) screenshots of all five chapters. One wheel gesture lands on each adjacent chapter forward and backward without skipping. Page Down, Page Up, chapter links, focus on the heading, no horizontal overflow (measured against `visualViewport` at 320–430 px; an 8 px overflow from the mobile `.copy::before` backdrop was found and fixed, and `html, body` now use `overflow-x: clip` with `touch-action: pan-y pinch-zoom`), the hover state of the button, reduced motion, the pause control, and the no-WebGL fallback. The preloader and custom cursor were checked on desktop, and the mobile layout was checked at 390×844. Touch swipes were checked with synthetic touch events (one chapter per swipe, ignored while a change is running); real-device feel is unverified. Rendering used a software GPU, so frame rate on real devices is untested.
