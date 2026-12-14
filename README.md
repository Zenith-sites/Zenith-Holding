# Zenith Holding website prototype

English-language draft inspired by Arup's expertise-led information architecture. The site uses original Zenith branding, typography, layouts, and imagery. Prototype photography illustrates service categories and does not represent completed Zenith projects.

## Run locally

Use Node.js 22 or newer. There are no package dependencies.

```sh
npm start
```

Open `http://127.0.0.1:3000/` on the machine running the server to see the particle homepage. Use `npm run dev` for watch mode. `HOST` and `PORT` can override the listener. Run `npm run check` for a syntax check.

The draft inquiry flow validates form input and displays a confirmation. Data is discarded after validation. No inquiry delivery, database, or account setup is required to review the prototype.

The service catalogue is defined in `server.mjs`. See [the project sitemap](docs/sitemap.md) for the planned structure and future languages.

Open [the motion studies](docs/motion-demo.html) from a local checkout to compare viewport-aligned scrolling and three button treatments. The [viewport motion skill](.agents/skills/viewport-motion/SKILL.md) captures the interaction requirements for future website work.

With the local server running, open `/studies` to compare the three [creative directions](docs/creative-directions.md). Use the top navigation to switch studies and the chapter navigation to jump within a study. The inquiry preview runs entirely in the browser.

Run `npm run export:studies` to create `dist/zenith-study-comparison.html`. Open that file in a browser to switch between the updated and previous studies at the same chapter. The export reads the previous version from Git history and bundles both versions for offline use. See [the design audit](docs/design-studies-audit.md) for the findings and changes.

Open `/assembly` to try a separate design concept based on architectural forms that reassemble between chapters. Each sculpture settles after its transition. Use **Pause motion** for a static view, which is also the default when reduced motion is enabled. The inquiry creates a local preview. Run `npm run export:assembly` to create the offline demo at `dist/zenith-assembly.html`.

The home page (`/`) is the particle study: a full-screen Three.js particle scene that reshapes between five chapters as the visitor scrolls. See [the homepage style](docs/homepage-style.md). Three.js is vendored under `public/vendor/three`, and `node scripts/build-three.mjs` rebuilds the bundle. `/particles` redirects to `/`. The other pages (Services, Partner Referrals, About, Contact, inquiry) use the same theme; see [the inner pages](docs/site-pages.md). Run `npm run check` for syntax checks.

Starting a new session on `/particles`? Read [the handoff](docs/handoff.md) first: it lists what was tuned on purpose and what not to undo.
