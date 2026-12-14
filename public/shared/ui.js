/* Shared behaviour for every Zenith page: the custom cursor, the menu, and the page-to-page transition. */

const root = document.documentElement;
const reducedQuery = matchMedia('(prefers-reduced-motion: reduce)');
export const quiet = () => reducedQuery.matches;

/* ---------- Custom cursor: a dot that leads and a disc that follows. Over actions the disc fills and inverts what is under it. ---------- */

export function initCursor() {
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  /* As in the reference: a small white dot follows instantly and blends by difference. Over links it swells into a large
     inverting disc, while a dim disc trails behind with lag and shrinks away. */
  const dot = document.createElement('div');
  const disc = document.createElement('div');
  dot.className = 'cursor-dot';
  disc.className = 'cursor-disc';
  dot.setAttribute('aria-hidden', 'true');
  disc.setAttribute('aria-hidden', 'true');
  document.body.append(disc, dot);
  const REST = 8;
  const SCALE = 0.72; /* the data-cursor sizes are the full ones; the disc is drawn at this share of them */
  let x = 0, y = 0, dx = 0, dy = 0;
  let size = REST, sizeTarget = REST;
  let discScale = 1, discTarget = 1;
  let shown = false, pressed = false, raf = 0, last = 0;
  const actionSelector = 'a, button, summary, [role="button"], label, select, [data-cursor]';

  function draw(now) {
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    const rate = quiet() ? 1 : 1 - Math.exp(-dt * 6);
    dx += (x - dx) * rate;
    dy += (y - dy) * rate;
    size += (sizeTarget - size) * (quiet() ? 1 : 1 - Math.exp(-dt * 10));
    discScale += (discTarget - discScale) * (quiet() ? 1 : 1 - Math.exp(-dt * 10));
    const shownSize = pressed ? size * 0.86 : size;
    dot.style.width = dot.style.height = `${shownSize}px`;
    dot.style.transform = `translate3d(${x - shownSize / 2}px, ${y - shownSize / 2}px, 0)`;
    disc.style.transform = `translate3d(${dx - 18}px, ${dy - 18}px, 0) scale(${discScale})`;
    const moving = Math.abs(x - dx) + Math.abs(y - dy) > 0.1 || Math.abs(sizeTarget - size) > 0.2 || Math.abs(discTarget - discScale) > 0.01;
    raf = moving ? requestAnimationFrame(draw) : 0;
  }
  const kick = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(draw); } };

  function aim(element) {
    const target = element?.closest?.(actionSelector);
    sizeTarget = target ? (Number(target.getAttribute('data-cursor')) || 100) * SCALE : REST;
    discTarget = target ? 0 : 1;
    kick();
  }

  addEventListener('pointermove', (event) => {
    if (event.pointerType !== 'mouse') return;
    x = event.clientX;
    y = event.clientY;
    if (!shown) {
      shown = true;
      dx = x;
      dy = y;
      root.classList.add('has-cursor');
    }
    dot.removeAttribute('data-hidden');
    disc.removeAttribute('data-hidden');
    aim(event.target);
  }, { passive: true });
  /* What the pointer is over can change without the pointer moving (a menu closes under it, a page starts to leave), so the
     disc is re-aimed when a transition ends or a click lands, or it would stay swollen over nothing. */
  let recheck = 0;
  const refresh = () => {
    clearTimeout(recheck);
    recheck = setTimeout(() => { if (shown) aim(root.classList.contains('leaving') ? null : document.elementFromPoint(x, y)); }, 60);
  };
  new MutationObserver(() => { if (root.classList.contains('leaving')) aim(null); }).observe(root, { attributes: true, attributeFilter: ['class'] }); /* a page that is leaving has nothing left to point at */
  document.addEventListener('transitionend', refresh, true);
  document.addEventListener('click', () => { refresh(); setTimeout(refresh, 700); }, true);
  addEventListener('pointerdown', (event) => { if (event.pointerType === 'mouse') { pressed = true; kick(); } });
  addEventListener('pointerup', () => { pressed = false; kick(); });
  root.addEventListener('pointerleave', () => { dot.setAttribute('data-hidden', ''); disc.setAttribute('data-hidden', ''); });
}

/* ---------- Menu: opens on hover for a mouse, on click or tap for everyone else, and closes with Escape. ---------- */

export function initMenu() {
  const menu = document.querySelector('#menu');
  if (menu) {
    const toggle = menu.querySelector('.menu-toggle');
    const hoverCapable = matchMedia('(hover: hover) and (pointer: fine)');
    const setOpen = (open) => {
      menu.toggleAttribute('data-open', open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? (menu.dataset.labelClose || 'Close menu') : (menu.dataset.labelOpen || 'Open menu'));
    };
    toggle.addEventListener('click', () => setOpen(!menu.hasAttribute('data-open')));
    menu.addEventListener('pointerenter', (event) => { if (event.pointerType === 'mouse' && hoverCapable.matches) setOpen(true); });
    menu.addEventListener('pointerleave', (event) => { if (event.pointerType === 'mouse' && hoverCapable.matches) setOpen(false); });
    menu.addEventListener('keydown', (event) => { if (event.key === 'Escape') { setOpen(false); toggle.focus(); } });
    menu.addEventListener('focusout', (event) => { if (!menu.contains(event.relatedTarget)) setOpen(false); });
    menu.querySelectorAll('a, .menu-close button').forEach((el) => el.addEventListener('click', () => setOpen(false)));
  }
}

/* ---------- Page transition ----------
   A click on a link to another page first lets the current page finish a short exit (the home page's particles dissolve,
   an inner page's dust gathers), then loads the next page, which plays the matching arrival. The kind of page being left
   is remembered for the arrival in sessionStorage. */

export const LEAVE_MS = 800;
const KEY = 'zenith-from';

export function takeArrival() {
  try {
    const from = sessionStorage.getItem(KEY);
    sessionStorage.removeItem(KEY);
    return from;
  } catch { return null; }
}

export function interceptPageLinks(kind, exit, ms = LEAVE_MS) {
  let leaving = false;
  document.addEventListener('click', (event) => {
    const link = event.target.closest?.('a[href]');
    if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (link.target || link.hasAttribute('download')) return;
    const url = new URL(link.href, location.href);
    if (url.origin !== location.origin || (url.pathname === location.pathname && url.search === location.search)) return;
    event.preventDefault();
    if (leaving) return;
    leaving = true;
    try { sessionStorage.setItem(KEY, kind); } catch { /* storage can be unavailable in a preview frame */ }
    root.classList.add('leaving');
    if (quiet()) { location.assign(url); return; }
    exit(ms);
    setTimeout(() => location.assign(url), ms);
  });
  /* Returning with the back button restores the page from memory in its exited state: load it afresh instead. */
  addEventListener('pageshow', (event) => { if (event.persisted) location.reload(); });
}
