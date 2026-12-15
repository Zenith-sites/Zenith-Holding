/* The language screen shown before the preloader. A small greeting in the middle changes to the language that is pointed at
   (or focused, or stepped to with the wheel or arrow keys) and the eight names sit beneath it. Hovering a name does what
   hovering a site button does: its label rolls and the cursor swells. Only English exists so far; the choice is remembered
   so translated pages can follow it later. */

export const LANGUAGES = [
  { code: 'en', name: 'English', english: 'English', hello: 'Welcome' },
  { code: 'ar', name: 'العربية', english: 'Arabic', hello: 'مرحباً', script: 'arab' },
  { code: 'zh-Hans', name: '简体中文', english: 'Chinese (Simplified)', hello: '欢迎', script: 'cjk' },
  { code: 'fr', name: 'Français', english: 'French', hello: 'Bienvenue' },
  { code: 'hi', name: 'हिन्दी', english: 'Hindi', hello: 'स्वागत है', script: 'deva' },
  { code: 'ja', name: '日本語', english: 'Japanese', hello: 'ようこそ', script: 'cjk' },
  { code: 'fa', name: 'فارسی', english: 'Persian', hello: 'خوش آمدید', script: 'arab' },
  { code: 'ru', name: 'Русский', english: 'Russian', hello: 'Добро пожаловать' },
];

const KEY = 'zenith-lang';

export function storedLanguage() {
  try { return LANGUAGES.find((language) => language.code === localStorage.getItem(KEY)) ?? null; } catch { return null; }
}

function remember(language) {
  try { localStorage.setItem(KEY, language.code); } catch { /* storage can be unavailable in a preview frame */ }
}

/* Shows the screen inside `panel` and resolves with the chosen language once the screen has faded away. */
export function chooseLanguage(panel, { still = false, onPick } = {}) {
  const list = panel.querySelector('.lang-list');
  const word = panel.querySelector('.lang-word');
  const controller = new AbortController(); /* every listener below ends with the screen, so opening it again does not stack them */
  const { signal } = controller;
  const items = LANGUAGES.map((language) => {
    const li = document.createElement('li');
    const button = document.createElement('button');
    const roll = document.createElement('span');
    const a = document.createElement('span');
    const b = document.createElement('span');
    button.type = 'button';
    button.className = 'lang-item';
    button.dataset.cursor = '90';
    button.lang = language.code;
    button.setAttribute('aria-label', language.english === language.name ? language.name : `${language.name}, ${language.english}`);
    roll.className = 'roll';
    a.className = 'roll-a';
    b.className = 'roll-b';
    b.setAttribute('aria-hidden', 'true');
    a.textContent = b.textContent = language.name;
    roll.append(a, b);
    button.append(roll);
    li.append(button);
    list.append(li);
    return { li, button, language };
  });
  panel.classList.add('is-entering');
  panel.hidden = false;
  document.documentElement.classList.add('choosing');
  void panel.offsetWidth;
  requestAnimationFrame(() => requestAnimationFrame(() => panel.classList.remove('is-entering')));
  panel.classList.toggle('lang-still', still);

  /* The greeting rolls up and out, the next one rolls in from below. A change that arrives mid-roll waits its turn. */
  let shown = 0;
  let wanted = 0;
  let busy = false;
  function setWord(i) {
    const language = LANGUAGES[i];
    word.textContent = language.hello;
    word.className = `lang-word ${language.script || ''}`;
    word.lang = language.code;
    shown = i;
  }
  function roll() {
    if (busy || shown === wanted) return;
    busy = true;
    if (still) { setWord(wanted); busy = false; return; }
    word.classList.add('out');
    setTimeout(() => {
      if (signal.aborted) return;
      setWord(wanted);
      word.classList.add('pre');
      void word.offsetWidth;
      word.classList.remove('pre');
      setTimeout(() => { busy = false; roll(); }, 380);
    }, 210);
  }
  const greet = (i) => { wanted = i; roll(); };
  setWord(0);

  return new Promise((resolve) => {
    let chosen = false;
    function pick(language) {
      if (chosen) return;
      chosen = true;
      remember(language);
      panel.classList.add('is-leaving');
      panel.querySelectorAll('.lang-item').forEach((button) => { button.disabled = true; });
      items.find((item) => item.language === language).li.classList.add('is-picked');
      const applying = Promise.resolve(onPick?.(language)).catch(() => {}); /* the page is translated while the screen fades out */
      const viaKeyboard = Boolean(panel.dataset.kbd);
      setTimeout(async () => {
        await applying;
        panel.hidden = true;
        panel.classList.remove('is-leaving');
        document.documentElement.classList.remove('choosing');
        list.replaceChildren();
        controller.abort();
        delete panel.dataset.kbd;
        resolve({ ...language, viaKeyboard });
      }, still ? 120 : 520);
    }
    const focusAt = (i) => items[((i % items.length) + items.length) % items.length].button.focus({ preventScroll: true });
    const index = () => Math.max(0, items.findIndex((item) => item.button === document.activeElement));
    items.forEach(({ button, language }, i) => {
      button.addEventListener('pointerenter', () => greet(i), { signal });
      button.addEventListener('focus', () => greet(i), { signal });
      button.addEventListener('click', () => pick(language), { signal });
    });
    list.addEventListener('pointerleave', () => greet(index()), { signal });

    /* Wheel and arrow keys step through the names too, and the page behind never scrolls. */
    let carry = 0;
    panel.addEventListener('wheel', (event) => {
      event.preventDefault();
      event.stopPropagation();
      delete panel.dataset.kbd;
      carry += event.deltaY + event.deltaX;
      if (Math.abs(carry) < 60) return;
      focusAt(index() + (carry > 0 ? 1 : -1));
      carry = 0;
    }, { passive: false, signal });
    panel.addEventListener('keydown', (event) => {
      panel.dataset.kbd = '1';
      if (event.key === 'Tab') { /* focus stays inside the dialog while it is open */
        const at = index();
        if (event.shiftKey ? at === 0 : at === items.length - 1) { event.preventDefault(); focusAt(event.shiftKey ? items.length - 1 : 0); }
        return;
      }
      const next = ['ArrowRight', 'ArrowDown', 'PageDown'].includes(event.key);
      const prev = ['ArrowLeft', 'ArrowUp', 'PageUp'].includes(event.key);
      if (!next && !prev) return;
      event.preventDefault();
      event.stopPropagation();
      focusAt(index() + (next ? 1 : -1));
    }, { capture: true, signal });
    panel.addEventListener('pointerdown', () => { delete panel.dataset.kbd; }, { capture: true, signal });
    panel.addEventListener('touchmove', (event) => { if (event.cancelable) event.preventDefault(); event.stopPropagation(); }, { passive: false, signal });
    items[0].button.focus({ preventScroll: true });
  });
}
