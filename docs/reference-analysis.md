# Reference analysis: 3D particle agency site

Notes from two screen recordings of a particle-driven agency website the team likes. The site itself could not be opened from the build environment (the network blocked the host), so this covers only what is visible in the videos. Fonts and technique are inferred and unverified. Use the ideas only. Do not reuse the reference's name, copy, logo, or figures (rocket, satellite, astronaut).

## What the reference does

| Area | Observation |
| --- | --- |
| Load | Black screen, small centered percentage label that reaches 100% while its letters spread along an arc, then the hero appears. |
| Cursor | A small white dot with a larger translucent circle that lags behind it. Over links, the logo, and menu items the circle grows into a solid white disc that inverts the text beneath it. |
| Header | Logo at left. A text link, a small icon, and a menu button at right. The menu opens as a short list of four words at the top right, with the disc highlighting the item under the pointer. |
| Hero | Condensed bold display type. The first word is outlined and the rest is solid. The paragraph mixes light and bold weights so key phrases stand out. |
| 3D object | A large particle model rotating beside the text. Color follows the form: warm gold on lit areas and blue-white on shadowed areas, with dense bright clusters and sparse edges. |
| Chapters | Each chapter has its own object or none. One chapter is only a drifting starfield with a short statement in condensed capitals. Another is a globe of swirling particles with giant repeating type behind it. The team chapter repeats names as a wall of large type that alternates outline and solid, around a figure. |
| Text motion | Text is revealed through a mask that slides it up from a clipped edge, and big phrases travel horizontally with the scroll. |
| Scroll | Movement looks continuous and scroll-scrubbed with smoothing, not stepped between full screens. |
| Closing | A small label above a very large light-weight email address over the last object, with the footer details in columns beneath. |
| Type | Heading face looks like a condensed grotesque. Body and the closing email look like a light geometric sans. |

## Where `/particles` already matches

Full-screen particle stage behind the page, one cloud that reshapes between chapters, outlined word in the headline, a starfield, chapter index, a closing screen with a bright apex.

## Gaps worth considering

1. **Color from form.** Replace the random sand, copper, and steel mix with gradient color by height or surface direction (copper on top, steel blue below) so objects look lit.
2. **Denser, more volumetric particles.** Sample surfaces of solid forms instead of wireframes for the frame and network, and add soft glow on the brightest clusters.
3. **Preloader.** A short, quiet load sequence that also hides the first shape build.
4. **Cursor.** A lagging circle that fills and inverts text on links and buttons. Needs a visible default pointer on touch and with reduced motion.
5. **Display type.** A condensed heading face with a light companion face. Needs self-hosted fonts because the content security policy blocks other origins.
6. **Mixed-weight paragraphs.** Bold the few phrases that carry the message.
7. **Statement chapter and giant type.** One chapter with a large statement over a starfield, and one oversized repeating word behind the form.
8. **Masked text reveal.** Slide headings up from a clipped edge instead of the current fade and rise.
9. **Continuous scroll.** Smoothed scroll-scrubbing between chapters. This conflicts with the saved preference that the first gesture moves to the adjacent chapter, so it needs a decision.

## Status

Done in `/particles`: lit volumetric particles, dust dispersal between forms, slower guided transitions, condensed display type, mixed-weight paragraphs, preloader, custom cursor, a pointer pull on nearby particles, and text-roll buttons. Still open: statement chapter, giant type, and masked text reveals. Continuous scroll was resolved as continuous background motion with guided text chapters.

## Pointer reaction

The first pass of the recordings showed no local reaction, but the project owner pointed out that in the reference the part of a volume under the cursor is drawn toward it within a radius. `/particles` now does this in the vertex shader. The radius, strength, and lag are estimates from the description, not measurements, so tune them against the live site. The form also keeps a slow overall lean toward the pointer.

## Fit for Zenith

The audience is investors, so keep the closing calls to action, the readable body text, the Partner Referrals link, and the inquiry paths exactly as they are. Treat heavy effects (preloader, cursor, giant type) as opt-in layers that never block content or inquiry links.
