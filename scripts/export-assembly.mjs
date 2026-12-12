import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';

const root = new URL('../public/', import.meta.url);
const files = ['assembly/index.html', 'assembly/styles.css', 'assembly/assembly.js', 'fonts/instrument-sans.woff2', 'fonts/OFL.txt'];
const [html, style, script, font, fontLicense] = await Promise.all(files.map(file => readFile(new URL(file, root))));
const styleWithFont = style.toString().replace('/fonts/instrument-sans.woff2', `data:font/woff2;base64,${font.toString('base64')}`);
const document = html.toString()
  .replace('<link rel="stylesheet" href="/assembly/styles.css">', () => `<style>\n/*\n${fontLicense}\n*/\n${styleWithFont}</style>`)
  .replace('  <script src="/assembly/assembly.js" defer></script>\n', '')
  .replace('</body>', () => `<script>\n${script}</script>\n</body>`);
const output = resolve(process.argv[2] ?? 'dist/zenith-assembly.html');
await mkdir(dirname(output), { recursive: true });
await writeFile(output, document);
console.log(output);
