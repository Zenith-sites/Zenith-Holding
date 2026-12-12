import { execFileSync } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const previous = '18f39c3aef0368e81d1ead0aff3ea79b58c9ea91';
const output = resolve(process.argv[2] ?? 'dist/zenith-study-comparison.html');
const bridge = `
window.zenithComparison = {
  read() {
    return { scene: activeScene.id, goal: currentGoal, detail: goalDetail.value };
  },
  show({ scene, goal, detail }) {
    const target = document.getElementById(scene);
    const study = target.closest('[data-study]');
    if (study.dataset.study === 'decision' && (goal !== currentGoal || detail !== goalDetail.value)) {
      retainedDetails.set(goal, detail);
      setGoal(goal);
    }
    activateStudy(study);
    goTo(target, { instant: true });
  },
};
`;

async function bundle(revision) {
  const read = async path => revision
    ? execFileSync('git', ['show', `${revision}:${path}`], { cwd: root, maxBuffer: 12_000_000 })
    : readFile(resolve(root, path));
  const names = ['index.html', 'styles.css', 'studies.js'];
  const [html, css, js] = (await Promise.all(names.map(name => read(`public/studies/${name}`)))).map(file => file.toString());
  let page = html.replace('<link rel="stylesheet" href="/studies/styles.css">', () => `<style>\n${css}</style>`)
    .replace('  <script src="/studies/studies.js" defer></script>\n', '')
    .replace('</body>', () => `<script>\n${js}\n${bridge}</script>\n</body>`);
  const assets = new Set(page.match(/\/(?:images|fonts)\/[\w.-]+\.(?:webp|woff2)/g));
  for (const asset of assets) {
    const content = await read(`public${asset}`);
    const type = asset.endsWith('.webp') ? 'image/webp' : 'font/woff2';
    page = page.replaceAll(asset, `data:${type};base64,${content.toString('base64')}`);
  }
  return page;
}

const variants = await Promise.all([bundle(previous), bundle()]);
const documents = JSON.stringify(variants).replaceAll('<', '\\u003c');
const comparison = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Zenith Holding | Compare design studies</title>
<style>
* { box-sizing: border-box; }
body { margin: 0; min-height: 100vh; height: 100dvh; display: grid; grid-template-rows: auto minmax(0,1fr); background: #191d1a; font: 500 15px/1.3 system-ui,sans-serif; }
header { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 5px 12px; padding: 8px clamp(10px,3vw,35px); background: #fcf2e3; color: #221e1a; border-bottom: 1px solid #b39980; z-index: 1; }
h1 { font-size: .98rem; margin: 0; }
.versions { display: flex; gap: 4px; }
button { font: inherit; font-size: .86rem; font-weight: 660; cursor: pointer; color: inherit; background: transparent; border: 1px solid #8a7967; min-height: 44px; border-radius: 4px; padding: 6px 12px; }
button[aria-pressed='true'] { background: #553420; color: #fff6e8; border-color: #553420; }
button:focus-visible { outline: 2px solid #8b411a; outline-offset: 3px; }
main { position: relative; min-width: 0; }
iframe { width: 100%; height: 100%; position: absolute; inset: 0; border: 0; background: #202520; visibility: hidden; }
iframe[data-active] { visibility: visible; }
@media (max-width: 420px) { h1 { font-size: .84rem; } button { padding-inline: 8px; font-size: .77rem; } }
</style>
</head>
<body>
<header><h1>Zenith design comparison</h1><div class="versions" role="group" aria-label="Design version"><button type="button" data-version="0" aria-pressed="false" disabled>Previous</button><button type="button" data-version="1" aria-pressed="true" disabled>Updated</button></div></header>
<main aria-label="Interactive study">
  <iframe title="Previous Zenith studies" inert aria-hidden="true"></iframe>
  <iframe title="Updated Zenith studies" data-active></iframe>
</main>
<script>
const documents = ${documents};
const frames = [...document.querySelectorAll('iframe')];
const buttons = [...document.querySelectorAll('[data-version]')];
let current = 1;

Promise.all(frames.map((frame, index) => new Promise(resolve => {
  frame.addEventListener('load', resolve, { once: true });
  frame.srcdoc = documents[index];
}))).then(() => { for (const button of buttons) button.disabled = false; });

for (const button of buttons) {
  button.addEventListener('click', () => {
    const target = Number(button.dataset.version);
    if (target === current) return;
    const context = frames[current].contentWindow.zenithComparison.read();
    frames[target].contentWindow.zenithComparison.show(context);
    frames[current].removeAttribute('data-active');
    frames[current].setAttribute('aria-hidden', 'true');
    frames[current].inert = true;
    frames[target].setAttribute('data-active', '');
    frames[target].removeAttribute('aria-hidden');
    frames[target].inert = false;
    buttons[current].setAttribute('aria-pressed', 'false');
    button.setAttribute('aria-pressed', 'true');
    current = target;
  });
}
</script>
</body>
</html>\n`;

await mkdir(dirname(output), { recursive: true });
await writeFile(output, comparison);
console.log(output);
