import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';

const services = {
  'construction-partnerships': {
    title: 'Construction Partnerships', image: 'construction.webp', alt: 'A crane above an active construction site',
    intro: 'Explore ways to participate in construction projects, from defining the opportunity to discussing how a partnership could work.',
    details: 'Tell us where your project stands, what you want to achieve, and the role you want to play. We can start by discussing the opportunity, your priorities, and how each party might contribute.',
    action: 'Discuss a Construction Partnership', prompt: 'Project stage, goals, and the type of participation you have in mind',
  },
  'business-development': {
    title: 'Business Development', image: 'business.webp', alt: 'Colleagues discussing plans in a sunlit meeting room',
    intro: 'Identify growth opportunities, build new partnerships, and develop your next business initiative.',
    details: 'Share your company’s priorities and the opportunities you are exploring. We can discuss the relationships, resources, and decisions that would help you move forward.',
    action: 'Discuss Your Business Goals', prompt: 'Your company, growth goals, and what support you’re looking for',
  },
  'building-materials': {
    title: 'Building Materials', image: 'materials.webp', alt: 'Layers of pale stone and terracotta building material samples',
    intro: 'Start a sourcing inquiry for building materials shaped by the specifications and timing of your project.',
    details: 'Share the materials you need, the specifications and quantities you already know, and the delivery requirements for the project.',
    action: 'Request a Materials Quote', prompt: 'Material specifications, quantities, and delivery requirements',
  },
};
const referralTopics = ['Financing', 'Visa', 'Company setup', 'Legal'];
const inquiryOptions = {
  general: { title: 'General inquiry', prompt: 'Tell us a little about what you need' },
  ...services,
  'partner-referrals': { title: 'Partner Referrals', prompt: 'Tell us what kind of introduction would help' },
};

const staticFiles = {
  '/styles.css': 'text/css; charset=utf-8',
  '/site.js': 'text/javascript; charset=utf-8',
  '/fonts/instrument-sans.woff2': 'font/woff2',
  '/images/hero.webp': 'image/webp',
  ...Object.fromEntries(Object.values(services).map(({ image }) => [`/images/${image}`, 'image/webp'])),
  '/studies': 'text/html; charset=utf-8',
  '/studies/styles.css': 'text/css; charset=utf-8',
  '/studies/studies.js': 'text/javascript; charset=utf-8',
  '/assembly': 'text/html; charset=utf-8',
  '/assembly/styles.css': 'text/css; charset=utf-8',
  '/assembly/assembly.js': 'text/javascript; charset=utf-8',
  '/particles': 'text/html; charset=utf-8',
  '/particles/styles.css': 'text/css; charset=utf-8',
  '/particles/particles.js': 'text/javascript; charset=utf-8',
  '/fonts/barlow-condensed-600.woff2': 'font/woff2',
  '/fonts/barlow-condensed-700.woff2': 'font/woff2',
  '/vendor/three/three.js': 'text/javascript; charset=utf-8',
  '/vendor/three/LICENSE.txt': 'text/plain; charset=utf-8',
  '/images/study-line.webp': 'image/webp',
  '/images/study-brief.webp': 'image/webp',
};
const prototypePages = { '/studies': '/studies/index.html', '/assembly': '/assembly/index.html', '/particles': '/particles/index.html' };
const htmlEscapes = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escapeHtml = (value = '') => value.replace(/[&<>"']/g, (character) => htmlEscapes[character]);
const arrow = '<span class="arrow" aria-hidden="true"></span>';
const link = (label, href, style = 'text-link') => `<a class="${style}" href="${href}">${label}${arrow}</a>`;
const brand = '<a class="brand" href="/" aria-label="Zenith Holding home"><span class="brand-mark" aria-hidden="true"></span><span>ZENITH<span class="brand-small">HOLDING</span></span></a>';
const navLinks = [['Services', '/services'], ['About', '/about'], ['Contact', '/contact']];

function layout(title, content, path, description = 'Construction partnerships, business development, and building materials for investors and investment companies.') {
  const navigation = navLinks.map(([name, href]) => {
    const current = path === href || path.startsWith(`${href}/`);
    return `<a href="${href}"${current ? ' aria-current="page"' : ''}>${name}</a>`;
  }).join('');
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="${escapeHtml(description)}">
  <title>${escapeHtml(title)}</title>
  <link rel="stylesheet" href="/styles.css">
  <script src="/site.js" defer></script>
</head>
<body>
  <a class="skip" href="#main">Skip to content</a>
  <header class="header">
    <div class="frame header-inner">
      ${brand}
      <button class="menu-toggle" type="button" aria-expanded="false" aria-controls="navigation" hidden>Menu <span aria-hidden="true">+</span></button>
      <nav id="navigation" aria-label="Main navigation">${navigation}${link('Discuss a Project', '/inquire', 'button button-dark')}</nav>
    </div>
  </header>
  <main id="main">${content}</main>
  <footer class="footer">
    <div class="frame footer-inner">${brand}<nav aria-label="Footer navigation"><a href="/services">Services</a><a href="/services/partner-referrals">Partner Referrals</a><a href="/contact">Contact</a></nav><small>© Zenith Holding</small></div>
  </footer>
</body>
</html>`;
}

function serviceCards() {
  return `<div class="service-grid">${Object.entries(services).map(([slug, service]) => `
    <article class="service-card">
      <div class="card-image"><img src="/images/${service.image}" alt="${service.alt}" loading="lazy" width="640" height="440"></div>
      <div class="card-copy"><h3>${service.title}</h3><p>${service.intro}</p><a class="text-link" href="/services/${slug}" aria-label="Explore service: ${service.title}">Explore service${arrow}</a></div>
    </article>`).join('')}</div>`;
}

function referralBlock() {
  return `<section class="referral"><div class="frame referral-inner"><div><h2>Partner referrals</h2><p>We can introduce you to a partner for financing, visa, company setup, or legal support.</p></div>${link('Explore Partner Referrals', '/services/partner-referrals')}</div></section>`;
}

function home() {
  return `<section class="hero" aria-labelledby="hero-heading">
    <img src="/images/hero.webp" alt="" fetchpriority="high" width="1774" height="887">
    <div class="frame hero-inner">
      <h1 id="hero-heading">Bring your next<br class="desktop-break"> project forward.</h1>
      <p>Zenith Holding helps investors and investment companies explore construction partnerships, develop businesses, and source building materials.</p>
      ${link('Explore Services', '/services', 'button button-accent')}
    </div>
  </section>
  <section class="frame section" aria-labelledby="services-heading">
    <div class="section-heading"><h2 id="services-heading">Our services</h2><p>Find the right starting point for your next investment, project, or business initiative.</p></div>
    ${serviceCards()}
  </section>
  <section class="project"><div class="frame project-inner"><h2>Tell us what you’re working on.</h2><div><p>Share a brief overview of your opportunity or project so we can find a starting point together.</p>${link('Discuss a Project', '/inquire', 'button button-accent')}</div></div></section>
  ${referralBlock()}`;
}

function pageHeading(title, text, breadcrumb = '') {
  return `<div class="page-heading"><div class="frame">${breadcrumb}<h1>${title}</h1><p>${text}</p></div></div>`;
}

function servicePage(service, slug) {
  const breadcrumb = '<a class="back" href="/services">← All services</a>';
  return `${pageHeading(service.title, service.intro, breadcrumb)}<section class="frame section detail">
    <div><h2>Start a conversation</h2><p>${service.details}</p>${link(service.action, `/inquire?service=${slug}`, 'button button-dark')}</div>
    <img src="/images/${service.image}" alt="${service.alt}" width="640" height="440">
  </section>`;
}

function inquiry(selected, values = {}, message = '') {
  const options = Object.entries(inquiryOptions).map(([value, option]) => `<option value="${value}" data-prompt="${escapeHtml(option.prompt)}"${selected === value ? ' selected' : ''}>${option.title}</option>`).join('');
  const topics = referralTopics.map((topic) => `<option${values.topic === topic ? ' selected' : ''}>${topic}</option>`).join('');
  const prompt = inquiryOptions[selected].prompt;
  return `${pageHeading('Discuss a project', 'Tell us a little about your project or the support you need.')}
  <section class="frame section form-section"><form method="post" action="/inquire">
    ${message ? `<p class="form-error" role="alert">${message}</p>` : ''}
    <p class="form-note">This draft lets you try the inquiry form. Submissions are discarded.</p>
    <label for="service">Service</label><select id="service" name="service">${options}</select>
    <div id="topic-field"><label for="topic">Referral topic (optional)</label><select id="topic" name="topic"><option value="">Select a topic</option>${topics}</select></div>
    <label for="name">Name</label><input id="name" name="name" autocomplete="name" maxlength="120" required value="${escapeHtml(values.name)}">
    <label for="email">Email</label><input id="email" type="email" name="email" autocomplete="email" maxlength="254" required value="${escapeHtml(values.email)}">
    <label for="message">What would you like to discuss?</label><span class="field-hint" id="message-hint">${escapeHtml(prompt)}</span><textarea id="message" name="message" aria-describedby="message-hint" rows="5" minlength="10" maxlength="2000" required>${escapeHtml(values.message)}</textarea>
    <button class="button button-dark" type="submit">Try the inquiry form ${arrow}</button>
  </form></section>`;
}

function selectedService(candidate) {
  return Object.hasOwn(inquiryOptions, candidate) ? candidate : 'general';
}

function send(res, status, content, type = 'text/html; charset=utf-8') {
  res.writeHead(status, {
    'Content-Type': type,
    'Content-Security-Policy': "default-src 'self'; form-action 'self'; base-uri 'none'",
    'X-Content-Type-Options': 'nosniff',
    'Cache-Control': 'no-store',
  });
  res.end(content);
}

async function handleInquiry(req, res, path) {
  const type = req.headers['content-type']?.split(';', 1)[0];
  if (type !== 'application/x-www-form-urlencoded') {
    send(res, 415, layout('Unsupported form | Zenith Holding', inquiry('general', {}, 'Use the inquiry form to submit this request.'), path));
    return;
  }
  let body = '';
  req.setEncoding('utf8');
  for await (const chunk of req.iterator({ destroyOnReturn: false })) {
    body += chunk;
    if (body.length > 24000) {
      req.resume();
      send(res, 413, layout('Inquiry too large | Zenith Holding', inquiry('general', {}, 'Shorten your message and try again.'), path));
      return;
    }
  }
  const form = new URLSearchParams(body);
  const fields = ['name', 'email', 'message', 'topic'];
  const values = Object.fromEntries(fields.map((field) => [field, (form.get(field) ?? '').trim()]));
  const selected = selectedService(form.get('service'));
  const valid = values.name && values.name.length <= 120 && values.email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email) && values.message.length >= 10 && values.message.length <= 2000;
  if (!valid) {
    send(res, 422, layout('Check your inquiry | Zenith Holding', inquiry(selected, values, 'Enter your name, a valid email address, and a message between 10 and 2,000 characters.'), path));
    return;
  }
  res.writeHead(303, { Location: '/inquire/complete', 'Cache-Control': 'no-store' }).end();
}

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    const path = url.pathname.replace(/\/$/, '') || '/';
    if (req.method === 'POST' && path === '/inquire') {
      await handleInquiry(req, res, path);
      return;
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.setHeader('Allow', path === '/inquire' ? 'GET, HEAD, POST' : 'GET, HEAD');
      send(res, 405, 'Method not allowed', 'text/plain; charset=utf-8');
      return;
    }
    if (Object.hasOwn(staticFiles, path)) {
      const filePath = prototypePages[path] ?? path;
      send(res, 200, await readFile(new URL(`./public${filePath}`, import.meta.url)), staticFiles[path]);
      return;
    }
    const serviceSlug = /^\/services\/([^/]+)$/.exec(path)?.[1];
    let page;
    let title;
    let status = 200;
    if (path === '/') {
      title = 'Zenith Holding | Construction Partnerships, Business Development & Building Materials';
      page = home();
    } else if (path === '/services') {
      title = 'Services';
      page = `${pageHeading('Our services', 'Explore construction partnerships, business development, and building materials.')}<section class="frame section" aria-label="Priority services">${serviceCards()}</section>${referralBlock()}`;
    } else if (Object.hasOwn(services, serviceSlug)) {
      title = services[serviceSlug].title;
      page = servicePage(services[serviceSlug], serviceSlug);
    } else if (path === '/services/partner-referrals') {
      title = 'Partner Referrals';
      page = `${pageHeading(title, 'We help connect you with a partner who can review your request and provide the service.', '<a class="back" href="/services">← All services</a>')}<section class="frame section reading"><h2>Request an introduction</h2><ul class="topics">${referralTopics.map((topic) => `<li>${topic}</li>`).join('')}</ul><p>Share a short description of what you need so we can discuss the referral.</p>${link('Request an Introduction', '/inquire?service=partner-referrals', 'button button-dark')}</section>`;
    } else if (path === '/about') {
      title = 'About';
      page = `${pageHeading('About Zenith Holding', 'Bringing construction partnerships, business development, and building materials into one place.')}<section class="frame section reading"><h2>Who we work with</h2><p>We work with investors, investment companies, and individuals looking to take a construction or business initiative forward.</p>${link('Explore Our Services', '/services', 'button button-dark')}</section>`;
    } else if (path === '/contact') {
      title = 'Contact';
      page = `${pageHeading('Contact Zenith Holding', 'Tell us about your project, your goals, or the service you’re looking for.')}<section class="frame section reading"><h2>Start with an inquiry</h2><p>Choose a service if you know what you need, or select a general inquiry.</p>${link('Open the Inquiry Form', '/inquire', 'button button-dark')}</section>`;
    } else if (path === '/inquire') {
      title = 'Discuss a Project';
      page = inquiry(selectedService(url.searchParams.get('service')));
    } else if (path === '/inquire/complete') {
      title = 'Demo Complete';
      page = `${pageHeading('Inquiry demo complete', 'The form passed validation. Your information was discarded.')}<section class="frame section reading">${link('Back to Services', '/services', 'button button-dark')}</section>`;
    } else {
      status = 404;
      title = 'Page Not Found';
      page = `${pageHeading('Page not found', 'Check the address or return to the service directory.')}<section class="frame section reading">${link('Explore Services', '/services', 'button button-dark')}</section>`;
    }
    send(res, status, layout(path === '/' ? title : `${title} | Zenith Holding`, page, path));
  } catch (error) {
    console.error(error.code ?? error.name);
    if (!res.headersSent) send(res, 500, 'The page could not be loaded.', 'text/plain; charset=utf-8');
  }
});

const port = Number(process.env.PORT ?? 3000);
const host = process.env.HOST ?? '127.0.0.1';
server.listen(port, host, () => console.log(`Zenith Holding is listening on ${host}:${port}`));
