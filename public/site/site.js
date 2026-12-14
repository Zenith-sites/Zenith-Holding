import { initCursor, initMenu, interceptPageLinks, takeArrival, quiet } from '/shared/ui.js';

initCursor();
initMenu();

/* ---------- Dust: a quiet field of warm and cool specks behind the page ----------
   It is also the page transition. Arriving from the home page the specks start close together and bright, as the
   home page's particles have just dissolved, and settle into the field. Leaving, they drift a little toward the centre while fading out, so nothing is left parked on screen while the next page loads. */

const WARM = [244, 140, 24];
const COOL = [64, 137, 221];
const canvas = document.querySelector('#dust');
const arrival = takeArrival();
let gatherTo = () => {};

if (canvas && canvas.getContext) {
  const ctx = canvas.getContext('2d');
  let w = 0, h = 0, dpr = 1, specks = [];
  const pointer = { x: -999, y: -999, sx: -999, sy: -999 };
  let t0 = performance.now();
  let leaveStart = 0, leaveMs = 1;
  const ARRIVE_MS = arrival === 'home' ? 1500 : arrival === 'page' ? 800 : 700;

  const random = (seed) => { let a = seed; return () => { a = (a * 1664525 + 1013904223) % 4294967296; return a / 4294967296; }; };

  function build() {
    dpr = Math.min(devicePixelRatio || 1, 2);
    w = innerWidth; h = innerHeight;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    const count = Math.round(Math.min(520, Math.max(150, (w * h) / 2600)));
    const rnd = random(11);
    specks = Array.from({ length: count }, () => {
      const angle = rnd() * Math.PI * 2;
      return { x: rnd() * w, y: rnd() * h, z: 0.25 + rnd() * 0.75, ph: rnd() * 6.28, a: angle, r: 60 + rnd() * 160, delay: rnd() * 0.3 };
    });
  }

  const ease = (p) => 1 - Math.pow(1 - Math.min(1, Math.max(0, p)), 3);

  function frame(now) {
    const time = (now - t0) / 1000;
    const arrive = (now - t0) / ARRIVE_MS;
    const gather = leaveStart ? Math.min(1, (now - leaveStart) / leaveMs) : 0;
    pointer.sx += (pointer.x - pointer.sx) * 0.12;
    pointer.sy += (pointer.y - pointer.sy) * 0.12;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'lighter';
    for (const s of specks) {
      const settle = arrival ? ease((arrive - s.delay) / (1 - s.delay)) : ease(arrive);
      const away = 1 - settle;
      let x = s.x + Math.sin(time * 0.12 * s.z + s.ph) * 14 * s.z + Math.cos(s.a) * s.r * away * (arrival === 'home' ? 1.6 : 0.5);
      let y = ((s.y - time * 5 * s.z + s.ph * 1000) % h + h) % h + Math.sin(s.a) * s.r * away * (arrival === 'home' ? 1.6 : 0.5);
      const dx = x - pointer.sx, dy = y - pointer.sy;
      const d = Math.hypot(dx, dy);
      if (d < 150) { const k = Math.pow(1 - d / 150, 2) * 70 * s.z; x += (dx / (d || 1)) * k; y += (dy / (d || 1)) * k; }
      if (gather) {
        const g = gather * gather * (3 - 2 * gather);
        x += (w / 2 - x) * g * 0.35;
        y += (h / 2 - y) * g * 0.35 - g * 24 * s.z;
      }
      const mix = 0.5 + 0.5 * Math.sin(x * 0.004 + y * 0.003 + time * 0.2 + s.ph);
      const r = Math.round(COOL[0] + (WARM[0] - COOL[0]) * mix);
      const gr = Math.round(COOL[1] + (WARM[1] - COOL[1]) * mix);
      const b = Math.round(COOL[2] + (WARM[2] - COOL[2]) * mix);
      const twinkle = 0.8 + 0.2 * Math.sin(time * 1.6 + s.ph * 9);
      const boost = 1 + away * (arrival === 'home' ? 1.8 : 0.6) + gather * 0.5;
      const alpha = Math.min(1, (0.24 + 0.42 * s.z) * twinkle * boost) * (arrival ? 1 : ease(arrive)) * (1 - gather * gather);
      const size = (0.9 + s.z * 1.5) * (1 + away * 0.8 - gather * 0.25);
      ctx.fillStyle = `rgba(${r},${gr},${b},${alpha})`;
      ctx.fillRect(x - size / 2, y - size / 2, size, size);
    }
    if (!quiet()) requestAnimationFrame(frame);
  }

  build();
  addEventListener('resize', build);
  addEventListener('pointermove', (event) => { if (event.pointerType === 'mouse') { if (pointer.x === -999) { pointer.sx = event.clientX; pointer.sy = event.clientY; } pointer.x = event.clientX; pointer.y = event.clientY; } }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { pointer.x = pointer.y = -999; pointer.sx = pointer.sy = -999; });
  if (quiet()) { t0 -= 5000; frame(performance.now()); } else requestAnimationFrame((now) => { t0 = now; frame(now); });
  gatherTo = (ms) => { leaveStart = performance.now(); leaveMs = ms; };
}

interceptPageLinks('page', (ms) => gatherTo(ms), 520);

/* ---------- Inquiry form: show the referral topic only for partner referrals, and word the hint to match ---------- */

const serviceSelect = document.querySelector('#service');
if (serviceSelect) {
  const topicField = document.querySelector('#topic-field');
  const topicSelect = document.querySelector('#topic');
  const messageHint = document.querySelector('#message-hint');
  const updateForm = () => {
    const referral = serviceSelect.value === 'partner-referrals';
    topicField.hidden = !referral;
    topicSelect.disabled = !referral;
    messageHint.textContent = serviceSelect.selectedOptions[0].dataset.prompt;
  };
  serviceSelect.addEventListener('change', updateForm);
  updateForm();
}
