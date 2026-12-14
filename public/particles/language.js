/* The language screen shown before the preloader: names that move with the wheel, a drag, or the arrow keys, looping
   endlessly. Hovering a name does what hovering a menu item does. Only English exists so far; the choice is remembered so
   translated pages can follow it later. */

export const LANGUAGES = [
  { code: 'en', name: 'English', english: 'English', ready: true },
  { code: 'ar', name: 'العربية', english: 'Arabic' },
  { code: 'zh-Hans', name: '简体中文', english: 'Chinese (Simplified)' },
  { code: 'fr', name: 'Français', english: 'French' },
  { code: 'hi', name: 'हिन्दी', english: 'Hindi' },
  { code: 'ja', name: '日本語', english: 'Japanese' },
  { code: 'fa', name: 'فارسی', english: 'Persian' },
  { code: 'ru', name: 'Русский', english: 'Russian' },
];

const KEY = 'zenith-lang';

export function storedLanguage() {
  try { return LANGUAGES.find((language) => language.code === localStorage.getItem(KEY)) ?? null; } catch { return null; }
}

function remember(language) {
  try { localStorage.setItem(KEY, language.code); } catch { /* storage can be unavailable in a preview frame */ }
}

/* Shows the screen inside `panel` and resolves with the chosen language once the screen has faded away. */
export function chooseLanguage(panel, { still = false } = {}) {
  const list = panel.querySelector('.lang-list');
  const controller = new AbortController(); /* every listener below ends with the screen, so opening it again does not stack them */
  const { signal } = controller;
  const n = LANGUAGES.length;
  const items = LANGUAGES.map((language) => {
    const li = document.createElement('li');
    const button = document.createElement('button');
    const name = document.createElement('span');
    button.type = 'button';
    button.className = 'lang-item';
    button.dataset.cursor = '90';
    button.setAttribute('aria-label', language.english === language.name ? language.name : `${language.name}, ${language.english}`);
    name.className = 'lang-name';
    name.lang = language.code;
    name.textContent = language.name;
    button.append(name);
    li.append(button);
    list.append(li);
    return { li, button, language };
  });
  panel.hidden = false;
  document.documentElement.classList.add('choosing');
  panel.classList.toggle('lang-still', still);

  let pos = 0;
  let target = 0;
  let raf = 0;
  let last = 0;
  let snapTimer = 0;
  const step = () => Math.min(innerWidth < 600 ? 66 : 86, Math.max(48, innerHeight / 9));

  function layout() {
    const s = step();
    items.forEach(({ li }, i) => {
      let d = (((i - pos) % n) + n) % n;
      if (d > n / 2) d -= n;
      const a = Math.abs(d);
      li.style.transform = `translate3d(0, ${d * s}px, 0)`;
      li.style.opacity = a > 3.2 ? '0' : String(Math.max(0.1, 1 - a * 0.26));
      li.style.pointerEvents = a > 3.2 ? 'none' : '';
      li.style.zIndex = String(10 - Math.round(a));
      li.classList.toggle('is-center', a < 0.5);
    });
  }

  function tick(now) {
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    pos += (target - pos) * (1 - Math.exp(-dt * 9));
    layout();
    raf = Math.abs(target - pos) > 0.002 ? requestAnimationFrame(tick) : 0;
    if (!raf) { pos = target; layout(); }
  }
  const move = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  const snap = () => { target = Math.round(target); move(); };
  const settleLater = () => { clearTimeout(snapTimer); snapTimer = setTimeout(snap, 160); };

  if (!still) layout();

  return new Promise((resolve) => {
    let chosen = false;
    function pick(language) {
      if (chosen) return;
      chosen = true;
      remember(language);
      panel.classList.add('is-leaving');
      panel.querySelectorAll('.lang-item').forEach((button) => { button.disabled = true; });
      items.find((item) => item.language === language).li.classList.add('is-picked');
      setTimeout(() => {
        panel.hidden = true;
        panel.classList.remove('is-leaving');
        document.documentElement.classList.remove('choosing');
        list.replaceChildren();
        controller.abort();
        delete panel.dataset.kbd;
        delete panel.dataset.dragged;
        cancelAnimationFrame(raf);
        clearTimeout(snapTimer);
        resolve(language);
      }, still ? 120 : 520);
    }
    items.forEach(({ button, language }, i) => {
      button.addEventListener('click', (event) => { if (!panel.dataset.dragged) pick(language); else event.preventDefault(); });
      button.addEventListener('focus', () => {
        if (still) return;
        let d = (((i - Math.round(target)) % n) + n) % n;
        if (d > n / 2) d -= n;
        target = Math.round(target) + d;
        move();
        panel.scrollTop = 0;
      });
    });
    if (still) { items[0].button.focus({ preventScroll: true }); return; }

    /* The focus underline is for keyboard use only: wheel, drag and touch move the names without moving focus. */
    panel.addEventListener('keydown', () => { panel.dataset.kbd = '1'; }, { capture: true, signal });
    panel.addEventListener('pointerdown', () => { delete panel.dataset.kbd; }, { capture: true, signal });
    panel.addEventListener('wheel', () => { delete panel.dataset.kbd; }, { passive: true, signal });

    /* Wheel, keys and drag move the names; everything here stays inside the panel so the page behind never scrolls. */
    panel.addEventListener('wheel', (event) => {
      event.preventDefault();
      event.stopPropagation();
      target += Math.max(-1.2, Math.min(1.2, event.deltaY / 90));
      move();
      settleLater();
    }, { passive: false, signal });
    panel.addEventListener('keydown', (event) => {
      const down = event.key === 'ArrowDown' || event.key === 'ArrowRight' || event.key === 'PageDown';
      const up = event.key === 'ArrowUp' || event.key === 'ArrowLeft' || event.key === 'PageUp';
      if (!down && !up) return;
      event.preventDefault();
      event.stopPropagation();
      target = Math.round(target) + (down ? 1 : -1);
      move();
      items[(((target % n) + n) % n)].button.focus({ preventScroll: true });
    }, { signal });
    let drag = null;
    list.addEventListener('pointerdown', (event) => {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      drag = { y: event.clientY, from: target, moved: false };
      delete panel.dataset.dragged;
    }, { signal });
    addEventListener('pointermove', (event) => {
      if (!drag) return;
      const dy = event.clientY - drag.y;
      if (!drag.moved && Math.abs(dy) < 8) return;
      drag.moved = true;
      panel.dataset.dragged = '1';
      target = drag.from - dy / step();
      move();
    }, { signal });
    const release = () => {
      if (!drag) return;
      const moved = drag.moved;
      drag = null;
      if (moved) { snap(); setTimeout(() => { delete panel.dataset.dragged; }, 0); }
    };
    addEventListener('pointerup', release, { signal });
    addEventListener('pointercancel', release, { signal });
    addEventListener('resize', layout, { signal });
    panel.addEventListener('touchmove', (event) => { if (event.cancelable) event.preventDefault(); event.stopPropagation(); }, { passive: false, signal });
    items[0].button.focus({ preventScroll: true });
  });
}
