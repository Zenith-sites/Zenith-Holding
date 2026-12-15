/* Language for the inner pages. The visitor's choice comes from the `zenith-lang` cookie, which the home page's language
   picker writes (the pages are rendered on the server, so they cannot read localStorage). Anything missing from a translation
   falls back to the English copy in content.mjs. The translations are the reviewed data in docs/inner-page-locales.json. */
import { readFileSync } from 'node:fs';
import { services, referralTopics, ui } from './content.mjs';

export const LANGUAGE_COOKIE = 'zenith-lang';
const data = JSON.parse(readFileSync(new URL('./docs/inner-page-locales.json', import.meta.url), 'utf8'));
export const localeCodes = ['en', ...Object.keys(data.locales)];

/* Lay `over` on `base`: same shape, a missing or empty entry keeps the English one, and a list must keep its length. */
function merge(base, over) {
  if (typeof base === 'string') return typeof over === 'string' && over.trim() ? over : base;
  if (Array.isArray(base)) return Array.isArray(over) && over.length === base.length ? base.map((item, i) => merge(item, over[i])) : base;
  if (base && typeof base === 'object') return Object.fromEntries(Object.entries(base).map(([key, value]) => [key, merge(value, over?.[key])]));
  return base;
}

export function languageFromRequest(req) {
  for (const part of (req.headers.cookie ?? '').split(';')) {
    const [name, value] = part.trim().split('=');
    if (name === LANGUAGE_COOKIE && localeCodes.includes(value)) return value;
  }
  return 'en';
}

const cache = new Map();

/* Everything a page needs for one language: the interface copy `t`, the services, the referral topics and the inquiry options. */
export function copyFor(code = 'en') {
  if (cache.has(code)) return cache.get(code);
  const locale = data.locales[code] ?? {};
  const t = merge(ui, locale);
  const localizedServices = Object.fromEntries(Object.entries(services).map(([slug, service]) => [slug, merge(service, locale.services?.[slug])]));
  /* `value` is the English name that the inquiry route uses in its query and form fields; only the shown text is translated. */
  const topics = referralTopics.map((topic) => ({ slug: topic.slug, value: topic.title, ...merge({ title: topic.title, text: topic.text }, locale.referralTopics?.[topic.slug]) }));
  const options = {
    general: { title: t.inquiry.generalTitle, prompt: t.inquiry.generalPrompt },
    ...Object.fromEntries(Object.entries(localizedServices).map(([slug, { title, prompt }]) => [slug, { title, prompt }])),
    'partner-referrals': { title: t.partnerReferrals.title, prompt: t.partnerReferrals.prompt },
  };
  const copy = { code, dir: locale.direction === 'rtl' ? 'rtl' : 'ltr', t, services: localizedServices, referralTopics: topics, inquiryOptions: options };
  cache.set(code, copy);
  return copy;
}
