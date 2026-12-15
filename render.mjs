/* Page templates for everything except the particle home page. Dark theme shared with the home page.
   Every template takes `c`, the copy for the visitor's language from i18n.mjs (c.t is the interface text; the services,
   referral topics and inquiry options are there too). Copy is plain text and is escaped here. */
import { menuLinks } from './content.mjs';

const htmlEscapes = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const escapeHtml = (value = '') => String(value).replace(/[&<>"']/g, (character) => htmlEscapes[character]);
const e = escapeHtml;

const arrow = '<span class="arrow" aria-hidden="true"></span>';
/* The label is drawn twice for the rolling hover; one copy is hidden from assistive technology. Both come from one value. */
const roll = (label) => `<span class="roll"><span class="roll-a">${e(label)}</span><span class="roll-b" aria-hidden="true">${e(label)}</span></span>`;
const action = (label, href, style = 'primary') => `<a class="action ${style}" href="${href}">${roll(label)} ${arrow}</a>`;
const brand = (c) => `<a class="brand" href="/" data-cursor="320" aria-label="${e(c.t.shared.logoHome)}"><span class="brand-mark" aria-hidden="true"></span><span>ZENITH<small>HOLDING</small></span></a>`;
const pad = (n) => String(n).padStart(2, '0');

export function layout({ title, content, path, description, c }) {
  const { t } = c;
  const menu = menuLinks.map(([key, href]) => {
    const current = path === href || (href !== '/services' && path.startsWith(`${href}/`)) || (href === '/services' && path.startsWith('/services/') && path !== '/services/partner-referrals');
    return `<li><a href="${href}"${current ? ' aria-current="page"' : ''}>${e(t.shared.menu[key])}</a></li>`;
  }).join('');
  const footer = [['services', '/services'], ['partnerReferrals', '/services/partner-referrals'], ['about', '/about'], ['contact', '/contact']]
    .map(([key, href]) => `<a href="${href}">${e(t.shared.menu[key])}</a>`).join('');
  return `<!doctype html>
<html lang="${c.code}"${c.dir === 'rtl' ? ' dir="rtl"' : ''}>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="${e(description ?? t.meta.defaultDescription)}">
  <meta name="theme-color" content="#0a0b0c">
  <title>${e(title)}</title>
  <link rel="stylesheet" href="/shared/base.css">
  <link rel="stylesheet" href="/site/site.css">
  <script type="module" src="/site/site.js"></script>
</head>
<body>
  <a class="skip" href="#main">${e(t.shared.skipToContent)}</a>
  <canvas id="dust" aria-hidden="true"></canvas>
  <header class="header">
    ${brand(c)}
    <div class="header-actions">
      <a class="header-link" href="/inquire" data-cursor="100">${roll(t.shared.actions.discussProject)} ${arrow}</a>
    </div>
    <div class="menu" id="menu" data-label-open="${e(t.shared.menu.open)}" data-label-close="${e(t.shared.menu.close)}">
      <button type="button" class="menu-toggle" aria-expanded="false" aria-controls="menu-list" aria-label="${e(t.shared.menu.open)}"><span class="menu-bars" aria-hidden="true"></span></button>
      <ul class="menu-list" id="menu-list">${menu}<li class="menu-close"><button type="button">${e(t.shared.menu.closeButton)}</button></li></ul>
    </div>
  </header>
  <main id="main">${content}</main>
  <footer class="footer">
    <div class="wrap footer-inner">
      <nav aria-label="${e(t.shared.footerNavigation)}">${footer}<a href="/inquire">${e(t.shared.actions.discussProject)}</a></nav>
      <small>${e(t.shared.copyright)}</small>
    </div>
  </footer>
</body>
</html>`;
}

function hero(c, { eyebrow, title, lead, back }) {
  return `<section class="page-hero"><div class="wrap">
    ${back ? `<a class="back" href="${back[1]}">${c.dir === 'rtl' ? '→' : '←'} ${e(back[0])}</a>` : ''}
    ${eyebrow ? `<p class="eyebrow">${e(eyebrow)}</p>` : ''}
    <h1 tabindex="-1">${e(title)}</h1>
    ${lead ? `<p class="lead">${e(lead)}</p>` : ''}
  </div></section>`;
}

function rows(items) {
  return `<ol class="rows">${items.map(({ num, title, text, href, tag }) => `
    <li><a class="row" href="${href}" data-cursor="140"><span class="row-num">${pad(num)}</span><span class="row-title">${e(title)}${tag ? `<small>${e(tag)}</small>` : ''}</span><span class="row-text">${e(text)}</span>${arrow}</a></li>`).join('')}</ol>`;
}

/* `buttons` is markup built by action(); the heading and text are plain copy. */
function band(heading, text, buttons) {
  return `<section class="band"><div class="wrap band-inner"><div><h2>${e(heading)}</h2>${text ? `<p>${e(text)}</p>` : ''}</div><div class="actions">${buttons}</div></div></section>`;
}

const serviceRow = ([slug, s], num) => ({ num, title: s.title, text: s.summary, href: `/services/${slug}` });
const isCore = ([, s]) => s.kind === 'Core service';

export function servicesPage(c) {
  const { t } = c;
  const entries = Object.entries(c.services);
  let n = 0;
  return `${hero(c, { eyebrow: t.shared.menu.services, title: t.directory.title, lead: t.directory.lead })}
  <section class="wrap group" aria-labelledby="core-title">
    <div class="group-head"><h2 id="core-title">${e(t.directory.coreTitle)}</h2><p>${e(t.directory.coreText)}</p></div>
    ${rows(entries.filter(isCore).map((entry) => serviceRow(entry, ++n)))}
  </section>
  <section class="wrap group" aria-labelledby="also-title">
    <div class="group-head"><h2 id="also-title">${e(t.directory.extraTitle)}</h2><p>${e(t.directory.extraText)}</p></div>
    ${rows(entries.filter((entry) => !isCore(entry)).map((entry) => serviceRow(entry, ++n)))}
  </section>
  <section class="wrap group" aria-labelledby="referral-title">
    <div class="group-head"><h2 id="referral-title">${e(t.partnerReferrals.title)}</h2><p>${e(t.partnerReferrals.responsibility)}</p></div>
    ${rows(c.referralTopics.map((topic) => ({ num: ++n, title: topic.title, text: topic.text, href: `/services/partner-referrals#${topic.slug}`, tag: t.partnerReferrals.badge })))}
  </section>
  ${band(t.directory.finalTitle, t.directory.finalText, action(t.shared.actions.discussProject, '/inquire'))}`;
}

export function servicePage(c, slug) {
  const { t } = c;
  const service = c.services[slug];
  const others = Object.entries(c.services).filter(([key]) => key !== slug);
  const kind = service.kind === 'Core service' ? t.servicePage.coreService : t.directory.extraTitle;
  return `${hero(c, { eyebrow: kind, title: service.title, lead: service.intro, back: [t.servicePage.allServices, '/services'] })}
  <section class="wrap split">
    <h2>${e(t.servicePage.startConversation)}</h2>
    <div><p class="body">${e(service.details)}</p><p class="body muted">${e(service.who)}</p><div class="actions">${action(service.action, `/inquire?service=${slug}`)}</div></div>
  </section>
  <section class="wrap split" aria-labelledby="how-title">
    <h2 id="how-title">${e(t.servicePage.howItWorks)}</h2>
    <ol class="steps">${service.steps.map(([title, text], i) => `<li><span class="step-num">${pad(i + 1)}</span><h3>${e(title)}</h3><p>${e(text)}</p></li>`).join('')}</ol>
  </section>
  <section class="wrap split" aria-labelledby="share-title">
    <h2 id="share-title">${e(t.servicePage.whatToShare)}</h2>
    <ul class="checks">${service.share.map((item) => `<li>${e(item)}</li>`).join('')}</ul>
  </section>
  <section class="wrap group" aria-labelledby="more-title">
    <div class="group-head"><h2 id="more-title">${e(t.servicePage.moreServices)}</h2></div>
    ${rows(others.map(([key, s], i) => serviceRow([key, s], i + 1)))}
  </section>
  ${band(t.servicePage.readyToStart, service.summary, action(service.action, `/inquire?service=${slug}`))}`;
}

export function referralsPage(c) {
  const { t } = c;
  const p = t.partnerReferrals;
  return `${hero(c, { eyebrow: t.shared.menu.partnerReferrals, title: p.title, lead: p.lead, back: [t.servicePage.allServices, '/services'] })}
  <section class="wrap split"><h2>${e(t.servicePage.howItWorks)}</h2><div><p class="body">${e(p.responsibility)}</p><p class="body muted">${e(p.nextStep)}</p></div></section>
  ${c.referralTopics.map((topic) => `<section class="wrap split topic" id="${topic.slug}" aria-labelledby="${topic.slug}-title">
    <h2 id="${topic.slug}-title">${e(topic.title)}</h2>
    <div><p class="body">${e(topic.text)}</p><div class="actions">${action(p.requestAction, `/inquire?service=partner-referrals&amp;topic=${encodeURIComponent(topic.value)}`, 'secondary')}</div></div>
  </section>`).join('')}
  ${band(p.otherTitle, p.otherText, action(p.requestAction, '/inquire?service=partner-referrals'))}`;
}

export function aboutPage(c) {
  const { t } = c;
  const a = t.about;
  return `${hero(c, { eyebrow: t.shared.menu.about, title: a.title, lead: a.lead })}
  <section class="wrap split"><h2>${e(a.audienceTitle)}</h2><div><p class="body">${e(a.audienceText)}</p></div></section>
  <section class="wrap split" aria-labelledby="work-title">
    <h2 id="work-title">${e(a.processTitle)}</h2>
    <ol class="steps">
      ${a.steps.map(([title, text], i) => `<li><span class="step-num">${pad(i + 1)}</span><h3>${e(title)}</h3><p>${e(text)}</p></li>`).join('\n      ')}
    </ol>
  </section>
  ${band(a.finalTitle, a.finalText, `${action(t.shared.actions.exploreServices, '/services')}${action(t.shared.actions.discussProject, '/inquire', 'secondary')}`)}`;
}

export function contactPage(c) {
  const { t } = c;
  const paths = Object.entries(c.inquiryOptions).map(([slug, option], i) => ({
    num: i + 1, title: option.title, text: option.prompt, href: `/inquire?service=${slug}`,
  }));
  return `${hero(c, { eyebrow: t.shared.menu.contact, title: t.contact.title, lead: t.contact.lead })}
  <section class="wrap group" aria-labelledby="paths-title">
    <div class="group-head"><h2 id="paths-title">${e(t.contact.pathsTitle)}</h2><p>${e(t.contact.pathsText)}</p></div>
    ${rows(paths)}
  </section>`;
}

/* The option values and the topic values stay the English names the route understands; only the shown text is translated. */
export function inquiryPage(c, selected, values = {}, message = '') {
  const { t } = c;
  const q = t.inquiry;
  const options = Object.entries(c.inquiryOptions).map(([value, option]) => `<option value="${value}" data-prompt="${e(option.prompt)}"${selected === value ? ' selected' : ''}>${e(option.title)}</option>`).join('');
  const topics = c.referralTopics.map((topic) => `<option value="${e(topic.value)}"${values.topic === topic.value ? ' selected' : ''}>${e(topic.title)}</option>`).join('');
  const prompt = c.inquiryOptions[selected].prompt;
  return `${hero(c, { eyebrow: q.eyebrow, title: q.title, lead: q.lead })}
  <section class="wrap form-section"><form method="post" action="/inquire" class="form">
    ${message ? `<p class="form-error" role="alert">${e(message)}</p>` : ''}
    <p class="form-note">${e(q.demoNote)}</p>
    <div class="field"><label for="service">${e(q.serviceLabel)}</label><select id="service" name="service">${options}</select></div>
    <div class="field" id="topic-field"><label for="topic">${e(q.referralTopicLabel)}</label><select id="topic" name="topic"><option value="">${e(q.selectTopic)}</option>${topics}</select></div>
    <div class="field"><label for="name">${e(q.name)}</label><input id="name" name="name" autocomplete="name" maxlength="120" required value="${e(values.name)}"></div>
    <div class="field"><label for="email">${e(q.email)}</label><input id="email" type="email" name="email" autocomplete="email" maxlength="254" required value="${e(values.email)}"></div>
    <div class="field"><label for="message">${e(q.message)}</label><span class="field-hint" id="message-hint">${e(prompt)}</span><textarea id="message" name="message" aria-describedby="message-hint" rows="5" minlength="10" maxlength="2000" required>${e(values.message)}</textarea></div>
    <button class="action primary" type="submit">${roll(q.submit)} ${arrow}</button>
  </form></section>`;
}

export function completePage(c) {
  const q = c.t.inquiry;
  return `${hero(c, { eyebrow: q.eyebrow, title: q.completeTitle, lead: q.completeText })}
  <section class="wrap group"><div class="actions">${action(q.backToServices, '/services')}</div></section>`;
}

export function notFoundPage(c) {
  const { t } = c;
  return `${hero(c, { eyebrow: '404', title: t.notFound.title, lead: t.notFound.lead })}
  <section class="wrap group"><div class="actions">${action(t.shared.actions.exploreServices, '/services')}</div></section>`;
}
