/* Checks that every language in docs/inner-page-locales.json has the same shape as the English copy in content.mjs, so no
   page silently falls back to English by accident. Run by `npm run check`. */
import { readFileSync } from 'node:fs';
import { services, referralTopics, ui } from '../content.mjs';

const data = JSON.parse(readFileSync(new URL('../docs/inner-page-locales.json', import.meta.url), 'utf8'));
const home = JSON.parse(readFileSync(new URL('../docs/homepage-locales.json', import.meta.url), 'utf8'));
const english = { ...ui, services, referralTopics: Object.fromEntries(referralTopics.map(({ slug, title, text }) => [slug, { title, text }])) };

function shape(value, path = '') {
  if (Array.isArray(value)) return [`${path}[${value.length}]`, ...value.flatMap((item, i) => shape(item, `${path}[${i}]`))];
  if (value && typeof value === 'object') return Object.entries(value).flatMap(([key, item]) => shape(item, `${path}/${key}`));
  return [path];
}
/* Fields that exist only in English, because the page needs no translation of them (the grouping label). */
const englishOnly = (path) => /^\/services\/[^/]+\/kind$/.test(path);

const problems = [];
const wanted = new Set(shape(english).filter((path) => !englishOnly(path)));
for (const [code, locale] of Object.entries(data.locales)) {
  const { direction, ...copy } = locale;
  if (!['ltr', 'rtl'].includes(direction)) problems.push(`${code}: direction must be ltr or rtl`);
  const have = new Set(shape(copy));
  for (const path of wanted) if (!have.has(path)) problems.push(`${code}: missing ${path}`);
  for (const path of have) if (!wanted.has(path)) problems.push(`${code}: unknown ${path}`);
  if (!home.locales[code]) problems.push(`${code}: no homepage translation`);
}
for (const code of Object.keys(home.locales)) if (!data.locales[code]) problems.push(`${code}: no inner-page translation`);
if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log(`Locales ok: ${Object.keys(data.locales).join(', ')}`);
