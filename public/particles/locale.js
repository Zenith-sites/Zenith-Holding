/* Homepage translations. The English text lives in index.html and is the fallback; choosing another language swaps the
   words in place from the data in docs/homepage-locales.json (served as /particles/locales.json). Choosing English again
   puts the original nodes back. Only the homepage is covered: the other pages stay in English for now. */

let data = null;
let undo = [];

async function load() {
  if (data) return data;
  const response = await fetch('/particles/locales.json');
  if (!response.ok) throw new Error('locales');
  data = (await response.json()).locales;
  return data;
}

const $ = (selector, scope = document) => scope.querySelector(selector);
const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];

function restore() {
  while (undo.length) undo.pop()();
}
function attr(element, name, value) {
  if (!element || value == null) return;
  const had = element.getAttribute(name);
  undo.push(() => (had === null ? element.removeAttribute(name) : element.setAttribute(name, had)));
  element.setAttribute(name, value);
}
function text(element, value) {
  if (!element || value == null) return;
  const old = element.textContent;
  undo.push(() => { element.textContent = old; });
  element.textContent = value;
}
/* The first text node of an element that also holds an arrow or a count, such as "Our services <span>01 / 03</span>". */
function lead(element, value) {
  const node = element && [...element.childNodes].find((child) => child.nodeType === 3 && child.nodeValue.trim());
  if (!node || value == null) return;
  const old = node.nodeValue;
  undo.push(() => { node.nodeValue = old; });
  node.nodeValue = `${value} `;
}
/* Ordered segments keep the page's emphasis: `outline` is the outlined word, `strong` the bold phrase. */
function content(element, value) {
  if (!element || value == null) return;
  const old = [...element.childNodes];
  undo.push(() => element.replaceChildren(...old));
  if (typeof value === 'string') { element.textContent = value; return; }
  element.replaceChildren(...value.map(({ text: words, emphasis }) => {
    if (!emphasis) return document.createTextNode(words);
    const node = document.createElement(emphasis === 'strong' ? 'strong' : 'span');
    if (emphasis === 'outline') node.className = 'outline';
    node.textContent = words;
    return node;
  }));
}
function roll(action, label) {
  if (!action) return;
  text($('.roll-a', action), label);
  text($('.roll-b', action), label);
}

const MENU = { '#overview': 'home', '/services': 'services', '/services/partner-referrals': 'partnerReferrals', '/about': 'about', '/contact': 'contact', '/?language': 'language' };
const SERVICES = { construction: 'exploreConstruction', business: 'exploreBusiness', materials: 'exploreMaterials' };

function render(code, locale) {
  const root = document.documentElement;
  attr(root, 'lang', code);
  attr(root, 'dir', locale.direction);
  const { meta, a11y, menu, motion, actions, chapters } = locale;
  const title = $('title');
  text(title, meta.title);
  attr($('meta[name="description"]'), 'content', meta.description);

  text($('.skip'), a11y.skipToContent);
  attr($('.header .brand'), 'aria-label', a11y.headerHome);
  attr($('.footer .brand'), 'aria-label', a11y.footerHome);
  attr($('.chapters'), 'aria-label', a11y.chapterNavigation);
  attr($('.footer nav'), 'aria-label', a11y.footerNavigation);

  $$('.menu-list a, .footer nav a').forEach((link) => text(link, menu[MENU[link.getAttribute('href')]]));
  text($('.menu-close button'), menu.closeButton);
  const menuBox = $('#menu');
  attr(menuBox, 'data-label-open', menu.open);
  attr(menuBox, 'data-label-close', menu.close);
  const toggle = $('.menu-toggle');
  attr(toggle, 'aria-label', toggle.getAttribute('aria-expanded') === 'true' ? menu.close : menu.open);

  const motionButton = $('#motion');
  attr(motionButton, 'data-label-pause', motion.pause);
  attr(motionButton, 'data-label-play', motion.play);
  const paused = motionButton.getAttribute('aria-pressed') === 'true';
  text($('#motion-label'), paused ? motion.play : motion.pause);
  attr(motionButton, 'title', paused ? motion.play : motion.pause);
  text($('.scroll-hint span'), motion.scroll);

  roll($('.header-link'), actions.discussProject);
  roll($('#overview .action.primary'), actions.exploreServices);
  roll($('#overview .action.secondary'), actions.discussProject);
  roll($('#start .action.primary'), actions.discussProject);
  Object.entries(SERVICES).forEach(([id, key]) => roll($(`#${id} .action`), actions[key]));
  lead($('.referral .text-link'), actions.explorePartnerReferrals);
  lead($('.referral'), chapters.start.referralPrompt);

  Object.entries(chapters).forEach(([id, chapter]) => {
    const link = $(`.chapters a[href="#${id}"]`);
    text($('.label', link), chapter.navLabel);
    if (chapter.navAriaLabel) attr(link, 'aria-label', chapter.navAriaLabel);
    text($('.short-label', link), chapter.navShortLabel);
    const scene = $(`#${id}`);
    content($('h1, h2', scene), chapter.title);
    content($('.lead', scene), chapter.lead);
  });
  text($('#overview .eyebrow'), chapters.overview.audience);
  text($('#start .eyebrow'), chapters.start.eyebrow);
  Object.keys(SERVICES).forEach((id) => lead($(`#${id} .eyebrow`), locale.serviceLabel));
  text($('.footer > small'), locale.copyright);
}

/* Show the page in `code` ("en" restores the English original). Resolves once the words are in place. */
/* The inner pages are rendered on the server, which cannot read localStorage, so the choice is also kept in a plain cookie
   (just the language code, a year, this site only) for it to read. */
function rememberForServer(code) {
  try { document.cookie = `zenith-lang=${code}; path=/; max-age=31536000; SameSite=Lax${location.protocol === 'https:' ? '; Secure' : ''}`; } catch { /* cookies can be blocked */ }
}

export async function applyLocale(code) {
  rememberForServer(code);
  let locale = null;
  if (code !== 'en') {
    try { locale = (await load())[code] ?? null; } catch { locale = null; }
  }
  restore();
  if (locale) render(code, locale);
  window.dispatchEvent(new Event('resize')); /* the words changed length, so the chapters re-measure themselves */
  return Boolean(locale);
}
