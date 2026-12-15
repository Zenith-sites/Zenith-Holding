import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';

import { services, inquiryOptions } from './content.mjs';
import { copyFor, languageFromRequest } from './i18n.mjs';
import { layout, servicesPage, servicePage, referralsPage, aboutPage, contactPage, inquiryPage, completePage, notFoundPage } from './render.mjs';

const staticFiles = {
  '/': 'text/html; charset=utf-8',
  '/shared/base.css': 'text/css; charset=utf-8',
  '/shared/ui.js': 'text/javascript; charset=utf-8',
  '/site/site.css': 'text/css; charset=utf-8',
  '/site/site.js': 'text/javascript; charset=utf-8',
  '/fonts/instrument-sans.woff2': 'font/woff2',
  '/fonts/barlow-condensed-600.woff2': 'font/woff2',
  '/fonts/barlow-condensed-700.woff2': 'font/woff2',
  '/fonts/estedad-400.woff2': 'font/woff2',
  '/fonts/estedad-700.woff2': 'font/woff2',
  '/fonts/ESTEDAD-OFL.txt': 'text/plain; charset=utf-8',
  '/particles/styles.css': 'text/css; charset=utf-8',
  '/particles/particles.js': 'text/javascript; charset=utf-8',
  '/particles/language.js': 'text/javascript; charset=utf-8',
  '/particles/locale.js': 'text/javascript; charset=utf-8',
  '/particles/locales.json': 'application/json; charset=utf-8',
  '/vendor/three/three.js': 'text/javascript; charset=utf-8',
  '/vendor/three/LICENSE.txt': 'text/plain; charset=utf-8',
  '/studies': 'text/html; charset=utf-8',
  '/studies/styles.css': 'text/css; charset=utf-8',
  '/studies/studies.js': 'text/javascript; charset=utf-8',
  '/assembly': 'text/html; charset=utf-8',
  '/assembly/styles.css': 'text/css; charset=utf-8',
  '/assembly/assembly.js': 'text/javascript; charset=utf-8',
  '/images/construction.webp': 'image/webp',
  '/images/materials.webp': 'image/webp',
  '/images/study-line.webp': 'image/webp',
  '/images/study-brief.webp': 'image/webp',
};
/* The particle page is the home page. `/particles` still works and leads there. */
/* The homepage translations are kept in docs/ as the one source (it is also what reviewers edit), so the route reads it from there. */
const prototypePages = { '/particles/locales.json': '/../docs/homepage-locales.json', '/': '/particles/index.html', '/studies': '/studies/index.html', '/assembly': '/assembly/index.html' };

function send(res, status, content, type = 'text/html; charset=utf-8') {
  res.writeHead(status, {
    'Content-Type': type,
    'Content-Security-Policy': "default-src 'self'; form-action 'self'; base-uri 'none'",
    'X-Content-Type-Options': 'nosniff',
    'Cache-Control': 'no-store',
  });
  res.end(content);
}

const selectedService = (candidate) => (Object.hasOwn(inquiryOptions, candidate) ? candidate : 'general');
const page = (c, title, content, path, description) => layout({ title: `${title} | Zenith Holding`, content, path, description, c });

async function handleInquiry(req, res, path) {
  const type = req.headers['content-type']?.split(';', 1)[0];
  const c = copyFor(languageFromRequest(req));
  const { errors } = c.t;
  const again = (status, title, message, selected = 'general', values = {}) => send(res, status, page(c, title, inquiryPage(c, selected, values, message), path));
  if (type !== 'application/x-www-form-urlencoded') return again(415, errors.unsupportedTitle, errors.unsupportedMessage);
  let body = '';
  req.setEncoding('utf8');
  for await (const chunk of req.iterator({ destroyOnReturn: false })) {
    body += chunk;
    if (body.length > 24000) {
      req.resume();
      return again(413, errors.tooLargeTitle, errors.tooLargeMessage);
    }
  }
  const form = new URLSearchParams(body);
  const fields = ['name', 'email', 'message', 'topic'];
  const values = Object.fromEntries(fields.map((field) => [field, (form.get(field) ?? '').trim()]));
  const selected = selectedService(form.get('service'));
  const valid = values.name && values.name.length <= 120 && values.email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email) && values.message.length >= 10 && values.message.length <= 2000;
  if (!valid) return again(422, errors.invalidTitle, errors.invalidMessage, selected, values);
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
      send(res, 405, copyFor(languageFromRequest(req)).t.errors.methodNotAllowed, 'text/plain; charset=utf-8');
      return;
    }
    if (path === '/particles') {
      res.writeHead(302, { Location: '/', 'Cache-Control': 'no-store' }).end();
      return;
    }
    if (Object.hasOwn(staticFiles, path)) {
      const filePath = prototypePages[path] ?? path;
      send(res, 200, await readFile(new URL(`./public${filePath}`, import.meta.url)), staticFiles[path]);
      return;
    }
    const c = copyFor(languageFromRequest(req));
    const { t } = c;
    const serviceSlug = /^\/services\/([^/]+)$/.exec(path)?.[1];
    let status = 200;
    let content;
    let title;
    let description;
    if (path === '/services') {
      title = t.shared.menu.services;
      content = servicesPage(c);
      description = t.meta.directoryDescription;
    } else if (Object.hasOwn(services, serviceSlug)) {
      title = c.services[serviceSlug].title;
      content = servicePage(c, serviceSlug);
      description = c.services[serviceSlug].intro;
    } else if (path === '/services/partner-referrals') {
      title = t.partnerReferrals.title;
      content = referralsPage(c);
      description = t.meta.referralsDescription;
    } else if (path === '/about') {
      title = t.shared.menu.about;
      content = aboutPage(c);
    } else if (path === '/contact') {
      title = t.shared.menu.contact;
      content = contactPage(c);
    } else if (path === '/inquire') {
      title = t.shared.actions.discussProject;
      const selected = selectedService(url.searchParams.get('service'));
      const topic = c.referralTopics.find((item) => item.value === url.searchParams.get('topic'))?.value ?? '';
      content = inquiryPage(c, selected, { topic });
    } else if (path === '/inquire/complete') {
      title = t.meta.completeTitle;
      content = completePage(c);
    } else {
      status = 404;
      title = t.notFound.title;
      content = notFoundPage(c);
    }
    send(res, status, page(c, title, content, path, description));
  } catch (error) {
    console.error(error.code ?? error.name);
    if (!res.headersSent) send(res, 500, copyFor(languageFromRequest(req)).t.errors.pageLoadFailed, 'text/plain; charset=utf-8');
  }
});

const port = Number(process.env.PORT ?? 3000);
const host = process.env.HOST ?? '127.0.0.1';
server.listen(port, host, () => console.log(`Zenith Holding is listening on ${host}:${port}`));
