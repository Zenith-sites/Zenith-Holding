// Rebuilds public/vendor/three/three.js: a tree-shaken, minified bundle of the three.js
// classes the homepage uses. Run with Node 22+ and network access to the npm registry.
// Usage: node scripts/build-three.mjs [version]
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const version = process.argv[2] ?? 'latest';
const work = mkdtempSync(join(tmpdir(), 'zenith-three-'));
const run = (command, args) => execFileSync(command, args, { cwd: work, stdio: 'inherit' });
const exports = ['WebGLRenderer', 'Scene', 'PerspectiveCamera', 'BufferGeometry', 'BufferAttribute', 'Points', 'ShaderMaterial', 'AdditiveBlending', 'Group', 'Color', 'Vector3'];

writeFileSync(join(work, 'package.json'), '{"private":true,"type":"module"}');
run('npm', ['install', '--silent', `three@${version}`, 'esbuild']);
writeFileSync(join(work, 'entry.js'), `export { ${exports.join(', ')} } from 'three';\n`);
run('npx', ['esbuild', 'entry.js', '--bundle', '--minify', '--format=esm', '--legal-comments=none', '--outfile=three.js']);

const target = new URL('../public/vendor/three/', import.meta.url);
mkdirSync(target, { recursive: true });
copyFileSync(join(work, 'three.js'), new URL('three.js', target));
copyFileSync(join(work, 'node_modules/three/LICENSE'), new URL('LICENSE.txt', target));
console.log(`Bundled three@${version} into public/vendor/three/three.js`);
