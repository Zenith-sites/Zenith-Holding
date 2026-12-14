/* Page templates for everything except the particle home page. Dark theme shared with the home page. */
import { services, referralTopics, referralNote, inquiryOptions, menuLinks } from './content.mjs';

const htmlEscapes = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const escapeHtml = (value = '') => String(value).replace(/[&<>"']/g, (character) => htmlEscapes[character]);

const arrow = '<span class="arrow" aria-hidden="true"></span>';
const roll = (label) => `<span class="roll"><span class="roll-a">${label}</span><span class="roll-b" aria-hidden="true">${label}</span></span>`;
const action = (label, href, style = 'primary') => `<a class="action ${style}" href="${href}">${roll(label)} ${arrow}</a>`;
const textLink = (label, href) => `<a class="text-link" href="${href}">${label} ${arrow}</a>`;
const brand = (cursor = '') => `<a class="brand" href="/"${cursor ? ' data-cursor="320"' : ''} aria-label="Zenith Holding, home"><span class="brand-mark" aria-hidden="true"></span><span>ZENITH<small>HOLDING</small></span></a>`;
const pad = (n) => String(n).padStart(2, '0');

const DEFAULT_DESCRIPTION = 'Construction partnerships, business development, and building materials for investors and investment companies.';

export function layout({ title, content, path, description = DEFAULT_DESCRIPTION }) {
  const menu = menuLinks.map(([name, href]) => {
    const current = path === href || (href !== '/services' && path.startsWith(`${href}/`)) || (href === '/services' && path.startsWith('/services/') && path !== '/services/partner-referrals');
    return `<li><a href="${href}"${current ? ' aria-current="page"' : ''}>${name}</a></li>`;
  }).join('');
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="${escapeHtml(description)}">
  <meta name="theme-color" content="#0a0b0c">
  <title>${escapeHtml(title)}</title>
  <link rel="stylesheet" href="/shared/base.css">
  <link rel="stylesheet" href="/site/site.css">
  <script type="module" src="/site/site.js"></script>
</head>
<body>
  <a class="skip" href="#main">Skip to content</a>
  <canvas id="dust" aria-hidden="true"></canvas>
  <header class="header">
    ${brand(true)}
    <div class="header-actions">
      <a class="header-link" href="/inquire" data-cursor="100">${roll('Discuss a Project')} ${arrow}</a>
    </div>
    <div class="menu" id="menu">
      <button type="button" class="menu-toggle" aria-expanded="false" aria-controls="menu-list" aria-label="Open menu"><span class="menu-bars" aria-hidden="true"></span></button>
      <ul class="menu-list" id="menu-list">${menu}<li class="menu-close"><button type="button">Close</button></li></ul>
    </div>
  </header>
  <main id="main">${content}</main>
  <footer class="footer">
    <div class="wrap footer-inner">
      <nav aria-label="Footer navigation"><a href="/services">Services</a><a href="/services/partner-referrals">Partner Referrals</a><a href="/about">About</a><a href="/contact">Contact</a><a href="/inquire">Discuss a Project</a></nav>
      <small>© Zenith Holding</small>
    </div>
  </footer>
</body>
</html>`;
}

function hero({ eyebrow, title, lead, back }) {
  return `<section class="page-hero"><div class="wrap">
    ${back ? `<a class="back" href="${back[1]}">← ${back[0]}</a>` : ''}
    ${eyebrow ? `<p class="eyebrow">${eyebrow}</p>` : ''}
    <h1 tabindex="-1">${title}</h1>
    ${lead ? `<p class="lead">${lead}</p>` : ''}
  </div></section>`;
}

function rows(items) {
  return `<ol class="rows">${items.map(({ num, title, text, href, tag }) => `
    <li><a class="row" href="${href}" data-cursor="140"><span class="row-num">${pad(num)}</span><span class="row-title">${title}${tag ? `<small>${tag}</small>` : ''}</span><span class="row-text">${text}</span>${arrow}</a></li>`).join('')}</ol>`;
}

function band(heading, text, buttons) {
  return `<section class="band"><div class="wrap band-inner"><div><h2>${heading}</h2>${text ? `<p>${text}</p>` : ''}</div><div class="actions">${buttons}</div></div></section>`;
}

const serviceEntries = Object.entries(services);
const serviceRow = ([slug, s], num) => ({ num, title: s.title, text: s.summary, href: `/services/${slug}` });

export function servicesPage() {
  const core = serviceEntries.filter(([, s]) => s.kind === 'Core service');
  const extra = serviceEntries.filter(([, s]) => s.kind !== 'Core service');
  let n = 0;
  return `${hero({
    eyebrow: 'Services',
    title: 'What we do',
    lead: 'Construction partnerships, business development, and building materials are our core services. Marketing and partner referrals complete the picture.',
  })}
  <section class="wrap group" aria-labelledby="core-title">
    <div class="group-head"><h2 id="core-title">Core services</h2><p>Three ways to start with Zenith Holding.</p></div>
    ${rows(core.map((entry) => serviceRow(entry, ++n)))}
  </section>
  <section class="wrap group" aria-labelledby="also-title">
    <div class="group-head"><h2 id="also-title">Also available</h2><p>Support that sits alongside a project or a business plan.</p></div>
    ${rows(extra.map((entry) => serviceRow(entry, ++n)))}
  </section>
  <section class="wrap group" aria-labelledby="referral-title">
    <div class="group-head"><h2 id="referral-title">Partner referrals</h2><p>${referralNote}</p></div>
    ${rows(referralTopics.map((topic) => ({ num: ++n, title: topic.title, text: topic.text, href: `/services/partner-referrals#${topic.slug}`, tag: 'Referral' })))}
  </section>
  ${band('Not sure where to start?', 'Tell us a little about your project or goal and we will point you to the right place.', action('Discuss a Project', '/inquire'))}`;
}

export function servicePage(slug) {
  const service = services[slug];
  const others = serviceEntries.filter(([key]) => key !== slug);
  return `${hero({ eyebrow: service.kind, title: service.title, lead: service.intro, back: ['All services', '/services'] })}
  <section class="wrap split">
    <h2>Start a conversation</h2>
    <div><p class="body">${service.details}</p><p class="body muted">${service.who}</p><div class="actions">${action(service.action, `/inquire?service=${slug}`)}</div></div>
  </section>
  <section class="wrap split" aria-labelledby="how-title">
    <h2 id="how-title">How it works</h2>
    <ol class="steps">${service.steps.map(([title, text], i) => `<li><span class="step-num">${pad(i + 1)}</span><h3>${title}</h3><p>${text}</p></li>`).join('')}</ol>
  </section>
  <section class="wrap split" aria-labelledby="share-title">
    <h2 id="share-title">What to share</h2>
    <ul class="checks">${service.share.map((item) => `<li>${item}</li>`).join('')}</ul>
  </section>
  <section class="wrap group" aria-labelledby="more-title">
    <div class="group-head"><h2 id="more-title">More services</h2></div>
    ${rows(others.map(([key, s], i) => serviceRow([key, s], i + 1)))}
  </section>
  ${band('Ready to start?', service.summary, action(service.action, `/inquire?service=${slug}`))}`;
}

export function referralsPage() {
  return `${hero({ eyebrow: 'Partner referrals', title: 'Partner Referrals', lead: 'We help connect you with a partner who can review your request and provide the service.', back: ['All services', '/services'] })}
  <section class="wrap split"><h2>How it works</h2><div><p class="body">${referralNote}</p><p class="body muted">Choose the topic that fits, share a short description of what you need, and we will discuss the referral with you.</p></div></section>
  ${referralTopics.map((topic) => `<section class="wrap split topic" id="${topic.slug}" aria-labelledby="${topic.slug}-title">
    <h2 id="${topic.slug}-title">${topic.title}</h2>
    <div><p class="body">${topic.text}</p><div class="actions">${action('Request an Introduction', `/inquire?service=partner-referrals&amp;topic=${encodeURIComponent(topic.title)}`, 'secondary')}</div></div>
  </section>`).join('')}
  ${band('Need something else?', 'Tell us what kind of introduction would help.', action('Request an Introduction', '/inquire?service=partner-referrals'))}`;
}

export function aboutPage() {
  return `${hero({ eyebrow: 'About', title: 'About Zenith Holding', lead: 'Bringing construction partnerships, business development, and building materials into one place.' })}
  <section class="wrap split"><h2>Who we work with</h2><div><p class="body">We work with investors, investment companies, and individuals looking to take a construction or business initiative forward.</p></div></section>
  <section class="wrap split" aria-labelledby="work-title">
    <h2 id="work-title">How we work</h2>
    <ol class="steps">
      <li><span class="step-num">01</span><h3>Start with your goal</h3><p>Every conversation begins with what you want to achieve and where you are today.</p></li>
      <li><span class="step-num">02</span><h3>Find the right path</h3><p>We match your goal to a service, or to a partner who is better placed to help.</p></li>
      <li><span class="step-num">03</span><h3>Keep it clear</h3><p>You know who is doing what, and what the next step is.</p></li>
    </ol>
  </section>
  ${band('See what we do', 'Explore the services, or tell us about your project.', `${action('Explore Services', '/services')}${action('Discuss a Project', '/inquire', 'secondary')}`)}`;
}

export function contactPage() {
  const paths = Object.entries(inquiryOptions).map(([slug, option], i) => ({
    num: i + 1, title: option.title, text: option.prompt, href: `/inquire?service=${slug}`,
  }));
  return `${hero({ eyebrow: 'Contact', title: 'Contact Zenith Holding', lead: 'Tell us about your project, your goals, or the service you’re looking for.' })}
  <section class="wrap group" aria-labelledby="paths-title">
    <div class="group-head"><h2 id="paths-title">Start with an inquiry</h2><p>Choose a service if you know what you need, or send a general inquiry.</p></div>
    ${rows(paths)}
  </section>`;
}

export function inquiryPage(selected, values = {}, message = '') {
  const options = Object.entries(inquiryOptions).map(([value, option]) => `<option value="${value}" data-prompt="${escapeHtml(option.prompt)}"${selected === value ? ' selected' : ''}>${option.title}</option>`).join('');
  const topics = referralTopics.map(({ title }) => `<option${values.topic === title ? ' selected' : ''}>${title}</option>`).join('');
  const prompt = inquiryOptions[selected].prompt;
  return `${hero({ eyebrow: 'Inquiry', title: 'Discuss a project', lead: 'Tell us a little about your project or the support you need.' })}
  <section class="wrap form-section"><form method="post" action="/inquire" class="form">
    ${message ? `<p class="form-error" role="alert">${message}</p>` : ''}
    <p class="form-note">This draft lets you try the inquiry form. Submissions are discarded.</p>
    <div class="field"><label for="service">Service</label><select id="service" name="service">${options}</select></div>
    <div class="field" id="topic-field"><label for="topic">Referral topic (optional)</label><select id="topic" name="topic"><option value="">Select a topic</option>${topics}</select></div>
    <div class="field"><label for="name">Name</label><input id="name" name="name" autocomplete="name" maxlength="120" required value="${escapeHtml(values.name)}"></div>
    <div class="field"><label for="email">Email</label><input id="email" type="email" name="email" autocomplete="email" maxlength="254" required value="${escapeHtml(values.email)}"></div>
    <div class="field"><label for="message">What would you like to discuss?</label><span class="field-hint" id="message-hint">${escapeHtml(prompt)}</span><textarea id="message" name="message" aria-describedby="message-hint" rows="5" minlength="10" maxlength="2000" required>${escapeHtml(values.message)}</textarea></div>
    <button class="action primary" type="submit">${roll('Try the inquiry form')} ${arrow}</button>
  </form></section>`;
}

export function completePage() {
  return `${hero({ eyebrow: 'Inquiry', title: 'Inquiry demo complete', lead: 'The form passed validation. Your information was discarded.' })}
  <section class="wrap group"><div class="actions">${action('Back to Services', '/services')}</div></section>`;
}

export function notFoundPage() {
  return `${hero({ eyebrow: '404', title: 'Page not found', lead: 'Check the address or return to the services.' })}
  <section class="wrap group"><div class="actions">${action('Explore Services', '/services')}</div></section>`;
}
