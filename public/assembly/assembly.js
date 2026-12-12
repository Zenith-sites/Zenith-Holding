const sections = [...document.querySelectorAll('.scene')];
const chapterLinks = [...document.querySelectorAll('.chapters a')];
const root = document.documentElement;
const motion = document.querySelector('#motion');
const motionLabel = document.querySelector('#motion-label');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const stages = new Map([...document.querySelectorAll('.stage')].map(stage => [stage.dataset.form, stage]));
let active;
let paused = false;
let frame = 0;
let lastWheel = -Infinity;
let guided = false;
let controlledGesture = false;
let releaseTimer;

const copper = [238, 166, 111];
const pale = [248, 215, 173];
const stone = [218, 199, 169];
const cool = [184, 211, 199];
const deep = [183, 109, 77];
const yaw = { overview: -.71, construction: -.68, business: -.45, materials: -.78 };
const box = (x, y, z, width, height, depth, color = copper, rotation = 0) => ({ x, y, z, width, height, depth, color, rotation });

function ring(x, y, z, width, height, color, rotation) {
  const horizontal = side => box(x, y + side * (height - .16) / 2, z, width, .16, .23, color, rotation);
  const vertical = side => {
    const offset = side * (width - .16) / 2;
    return box(x + offset * Math.cos(rotation), y, z + offset * Math.sin(rotation), .16, height - .32, .23, color, rotation);
  };
  return [horizontal(-1), horizontal(1), vertical(-1), vertical(1)];
}

const constructionPosts = [-1, 1].flatMap(x => [-.72, .72].map(z => box(x, -.02, z, .19, 2.05, .19, pale)));
const constructionBeams = [-.92, -.28, .37, .99].flatMap(y => [
  box(0, y, -.72, 2.16, .11, .13, copper), box(0, y, .72, 2.16, .11, .13, pale),
  box(-1, y, 0, .14, .11, 1.55, cool), box(1, y, 0, .14, .11, 1.55, copper),
]);
const shapes = {
  overview: [
    box(0, -.94, 0, 2.78, .2, 1.72, deep), box(-.63, -.18, .02, .92, 1.4, 1.12, copper),
    box(.26, .35, -.30, 1.02, 1.87, .94, pale), box(.86, -.35, .47, .83, 1.02, .76, stone),
    box(.42, -.46, -.49, 1.94, .18, .69, copper), box(-.54, .63, .09, 1.22, .12, 1.15, pale),
  ],
  construction: [...constructionPosts, ...constructionBeams, box(-.02, -.28, 0, .14, 1.22, .13, cool)],
  business: [
    ...ring(-.73, -.1, .15, 1.23, 1.53, cool, .08),
    ...ring(.04, .13, .02, 1.22, 1.83, pale, -.64),
    ...ring(.76, -.06, -.02, 1.18, 1.48, copper, .19),
  ],
  materials: [
    box(.07, -.73, .03, 2.71, .24, 1.76, deep, -.04), box(-.15, -.31, .03, 2.42, .19, 1.59, copper, -.06),
    box(.16, .06, -.07, 2.39, .17, 1.58, stone, .11), box(-.14, .44, .03, 2.22, .19, 1.48, cool, -.09),
    box(.09, .80, 0, 2.1, .15, 1.34, pale, .05),
  ],
};

function surfaces(boxes) {
  const faces = [];
  let total = 0;
  for (const piece of boxes) {
    const sizes = [piece.width, piece.height, piece.depth];
    for (let axis = 0; axis < 3; axis++) {
      const a = (axis + 1) % 3;
      const b = (axis + 2) % 3;
      for (const side of [-1, 1]) {
        total += sizes[a] * sizes[b];
        faces.push({ piece, sizes, axis, a, b, side, limit: total });
      }
    }
  }
  return { faces, total };
}

function sample({ faces, total }) {
  let seed = 45097;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const points = Array.from({ length: 4300 }, () => {
    const pick = random() * total;
    const { piece, sizes, axis, a, b, side } = faces.find(face => face.limit > pick);
    const coords = [0, 0, 0];
    coords[axis] = side * sizes[axis] / 2;
    coords[a] = (random() - .5) * sizes[a];
    coords[b] = (random() - .5) * sizes[b];
    const [x, y, z] = coords;
    const light = (axis === 1 && side > 0 ? 1.15 : axis === 0 && side < 0 ? .77 : .96) * (.79 + random() * .44);
    const [r, g, blue] = piece.color.map(value => Math.min(255, value * light));
    return { x: piece.x + x * Math.cos(piece.rotation) - z * Math.sin(piece.rotation), y: piece.y + y, z: piece.z + x * Math.sin(piece.rotation) + z * Math.cos(piece.rotation), r, g, b: blue, size: .88 + random() * .84 };
  });
  const order = point => Math.round(point.x * 9) * 100 + Math.round(point.y * 12) * 2 + point.z;
  return points.sort((a, b) => order(a) - order(b));
}

const planes = new Map(Object.entries(shapes).map(([key, boxes]) => [key, surfaces(boxes)]));
const models = new Map([...planes].map(([key, mesh]) => [key, sample(mesh)]));
const mix = (a, b, progress) => a + (b - a) * progress;
const quiet = () => paused || reducedMotion.matches;

function drawPlanes(context, shape, project, turn, opacity) {
  if (opacity <= 0) return;
  const panels = [];
  for (const { piece, sizes, axis, a, b, side } of planes.get(shape).faces) {
    const normal = side * (axis === 0 ? .89 * Math.sin(turn + piece.rotation) : axis === 1 ? .45 : .89 * Math.cos(turn + piece.rotation));
    if (normal <= .015) continue;
    const sine = Math.sin(piece.rotation);
    const cosine = Math.cos(piece.rotation);
    const hull = [[-1,-1], [1,-1], [1,1], [-1,1]].map(([along, across]) => {
      const coords = [0,0,0];
      coords[axis] = side * sizes[axis] / 2;
      coords[a] = along * sizes[a] / 2;
      coords[b] = across * sizes[b] / 2;
      const [x,y,z] = coords;
      return project(piece.x + x * cosine - z * sine, piece.y + y, piece.z + x * sine + z * cosine);
    });
    const glow = axis === 1 ? .52 : axis === 2 ? .35 : .27;
    panels.push({ hull, depth: hull.reduce((sum, point) => sum + point.z, 0), shade: piece.color.map(value => Math.round(value * glow)) });
  }
  panels.sort((a, b) => a.depth - b.depth);
  for (const { hull, shade } of panels) {
    context.beginPath();
    context.moveTo(hull[0].x, hull[0].y);
    for (const point of hull.slice(1)) context.lineTo(point.x, point.y);
    context.closePath();
    const top = Math.min(...hull.map(point => point.y));
    const bottom = Math.max(...hull.map(point => point.y));
    const gradient = context.createLinearGradient(0, top, 0, Math.max(top + 1, bottom));
    gradient.addColorStop(0, `rgba(${shade.join(',')},.85)`);
    gradient.addColorStop(1, `rgba(${shade.join(',')},.43)`);
    context.globalAlpha = opacity;
    context.fillStyle = gradient;
    context.fill();
    context.strokeStyle = '#e6b89670';
    context.lineWidth = .65;
    context.stroke();
  }
  context.globalAlpha = 1;
}

function draw(canvas, target, source = target, time = 1) {
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  const context = canvas.getContext('2d');
  if (!width || !height || !context) return;
  const ratio = Math.min(devicePixelRatio, 1.6);
  const pixelWidth = Math.round(width * ratio);
  const pixelHeight = Math.round(height * ratio);
  if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
  if (canvas.height !== pixelHeight) canvas.height = pixelHeight;
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  context.clearRect(0, 0, width, height);
  const incoming = models.get(target);
  const outgoing = models.get(source);
  const blend = time * time * (3 - 2 * time);
  const scatter = Math.sin(Math.PI * time) * .18;
  const turn = mix(yaw[source], yaw[target], blend) + Math.sin(Math.PI * time) * .19;
  const c = Math.cos(turn);
  const s = Math.sin(turn);
  const scale = Math.min(width * .30, height * .30);
  const centerX = width * .515;
  const centerY = height * .49;
  function project(x, y, z) {
    const depth = x * s + z * c;
    const projectedDepth = y * .45 + depth * .89;
    const perspective = 1 + projectedDepth * .065;
    return {
      x: centerX + (x * c - z * s) * scale * perspective,
      y: centerY - (y * .89 - depth * .45) * scale * perspective,
      z: projectedDepth,
      perspective,
    };
  }
  const dust = incoming.map((end, index) => {
    const start = outgoing[index];
    const x = mix(start.x, end.x, blend);
    const y = mix(start.y, end.y, blend) + scatter * Math.sin(index * 2.39);
    const z = mix(start.z, end.z, blend) + scatter * Math.cos(index * 2.61);
    const point = project(x, y, z);
    return {
      ...point,
      color: `rgb(${Math.round(mix(start.r, end.r, blend))},${Math.round(mix(start.g, end.g, blend))},${Math.round(mix(start.b, end.b, blend))})`,
      size: end.size * Math.max(.78, Math.min(1.3, scale / 95)) * point.perspective,
    };
  }).sort((a, b) => a.z - b.z);
  context.save();
  context.translate(centerX, centerY + scale * 1.4);
  context.scale(1,.22);
  const shadow = context.createRadialGradient(0, 0, 0, 0, 0, scale * 1.45);
  shadow.addColorStop(0, '#090706b5');
  shadow.addColorStop(1, '#09070600');
  context.fillStyle = shadow;
  context.fillRect(-scale * 1.5, -scale * 1.5, scale * 3, scale * 3);
  context.restore();
  if (time < .28) drawPlanes(context, source, project, turn, 1 - time / .28);
  if (time > .62) drawPlanes(context, target, project, turn, (time - .62) / .38);
  for (const point of dust) {
    context.fillStyle = point.color;
    context.globalAlpha = Math.max(.48, Math.min(.97, .72 + point.z * .11));
    context.fillRect(point.x, point.y, point.size, point.size);
  }
  context.globalAlpha = 1;
}

function settle() {
  cancelAnimationFrame(frame);
  frame = 0;
  for (const [key, stage] of stages) {
    if (stage.hasAttribute('data-moving')) {
      stage.removeAttribute('data-moving');
      draw(stage.querySelector('canvas'), key);
    }
  }
}

function showForm(target, source) {
  settle();
  const stage = stages.get(target);
  if (!stage) return;
  const canvas = stage.querySelector('canvas');
  if (!source || !stages.has(source) || quiet()) {
    draw(canvas, target);
    return;
  }
  let start;
  stage.setAttribute('data-moving', '');
  draw(canvas, target, source, 0);
  function paint(now) {
    start ??= now;
    const time = Math.min(1, (now - start) / 400);
    draw(canvas, target, source, time);
    if (time < 1) frame = requestAnimationFrame(paint);
    else {
      stage.removeAttribute('data-moving');
      frame = 0;
    }
  }
  frame = requestAnimationFrame(paint);
}

function markActive(section) {
  if (section === active) return;
  const previous = active?.id;
  active?.removeAttribute('data-active');
  active = section;
  active.setAttribute('data-active', '');
  for (const link of chapterLinks) {
    if (link.hash === `#${active.id}`) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
  showForm(active.id, previous);
}

function activeAtCenter() {
  const middle = innerHeight * .5;
  const section = sections.find(item => {
    const box = item.getBoundingClientRect();
    return box.top <= middle && box.bottom > middle;
  });
  if (section) markActive(section);
}

function nextChapter(down) {
  activeAtCenter();
  if (!active) return null;
  const { top, bottom, height } = active.getBoundingClientRect();
  if (height > innerHeight + 2 && (down ? bottom > innerHeight + 2 : top < -2)) return null;
  return sections[sections.indexOf(active) + (down ? 1 : -1)];
}

function navigate(section, focus = false) {
  if (focus) section.querySelector('h1, h2').focus({ preventScroll: true });
  section.scrollIntoView({ behavior: quiet() ? 'instant' : 'smooth', block: 'start' });
  if (quiet()) markActive(section);
}

function setMotion() {
  root.toggleAttribute('data-quiet', quiet());
  motion.hidden = reducedMotion.matches;
  motion.toggleAttribute('data-paused', paused);
  motionLabel.textContent = paused ? 'Resume motion' : 'Pause motion';
  if (quiet()) settle();
}

motion.addEventListener('click', () => {
  paused = !paused;
  setMotion();
});
reducedMotion.addEventListener('change', setMotion);
setMotion();
root.setAttribute('data-enhanced', '');

const stageSizes = new ResizeObserver(entries => {
  for (const { target } of entries) {
    const stage = target.closest('.stage');
    if (!stage.hasAttribute('data-moving')) draw(target, stage.dataset.form);
  }
});
for (const stage of stages.values()) stageSizes.observe(stage.querySelector('canvas'));

function endGesture() {
  clearTimeout(releaseTimer);
  guided = false;
}

addEventListener('scroll', activeAtCenter, { passive: true });
addEventListener('resize', activeAtCenter, { passive: true });
addEventListener('scrollend', endGesture);
addEventListener('wheel', event => {
  if (!event.cancelable || quiet() || event.ctrlKey || event.shiftKey || !event.deltaY || Math.abs(event.deltaX) > Math.abs(event.deltaY) || event.target.closest?.('input, select, textarea, [contenteditable]')) return;
  const now = performance.now();
  if (now - lastWheel < 150) {
    lastWheel = now;
    if (guided || controlledGesture) event.preventDefault();
    return;
  }
  lastWheel = now;
  if (guided) {
    event.preventDefault();
    return;
  }
  controlledGesture = false;
  const target = nextChapter(event.deltaY > 0);
  if (!target) return;
  event.preventDefault();
  controlledGesture = guided = true;
  releaseTimer = setTimeout(endGesture, 950);
  navigate(target);
}, { passive: false });
addEventListener('keydown', event => {
  if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.target.closest?.('input, select, textarea, [contenteditable]')) return;
  if (event.key !== 'PageDown' && event.key !== 'PageUp') return;
  const target = nextChapter(event.key === 'PageDown');
  if (!target) return;
  event.preventDefault();
  navigate(target, true);
});

const form = document.querySelector('#inquiry-form');
const service = document.querySelector('#service');
const message = document.querySelector('#message');
const hint = document.querySelector('#message-hint');
const error = document.querySelector('#form-error');
const preview = document.querySelector('#inquiry-preview');
const hints = {
  general: 'Give us a short overview.',
  construction: 'Share your project stage and the role you want a partner to play.',
  business: 'Share your growth goal and what support would help.',
  materials: 'Share specifications, quantities, and delivery needs.',
};
const drafts = new Map();

function clearError() {
  message.removeAttribute('aria-invalid');
  error.hidden = true;
}

function selectService(value) {
  service.value = value;
  message.value = drafts.get(value) ?? '';
  hint.textContent = hints[value];
  clearError();
  form.hidden = false;
  preview.hidden = true;
}

service.addEventListener('change', () => selectService(service.value));
message.addEventListener('input', () => {
  drafts.set(service.value, message.value);
  clearError();
});
form.addEventListener('submit', event => {
  event.preventDefault();
  if (!message.value.trim()) {
    error.hidden = false;
    message.setAttribute('aria-invalid', 'true');
    message.focus();
    return;
  }
  document.querySelector('#preview-service').textContent = service.selectedOptions[0].textContent;
  document.querySelector('#preview-message').textContent = message.value.trim();
  form.hidden = true;
  preview.hidden = false;
  document.querySelector('#preview-title').focus();
});
document.querySelector('#edit').addEventListener('click', () => {
  preview.hidden = true;
  form.hidden = false;
  message.focus();
});

document.addEventListener('click', event => {
  const link = event.target.closest('a[href^="#"]');
  if (!link || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  const section = sections.find(item => `#${item.id}` === link.hash);
  if (!section) return;
  event.preventDefault();
  if (link.dataset.service) selectService(link.dataset.service);
  if (location.protocol === 'https:' || location.protocol === 'http:') history.replaceState(null, '', link.hash);
  navigate(section, true);
});

const initial = sections.find(section => `#${section.id}` === location.hash) ?? sections[0];
if (initial !== sections[0]) initial.scrollIntoView({ behavior: 'instant' });
markActive(initial);
