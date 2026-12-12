const studies = [...document.querySelectorAll('[data-study]')];
const studyLinks = [...document.querySelectorAll('[data-study-target]')];
const chapterNav = document.querySelector('.chapter-nav');
const thread = document.querySelector('.thread');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let activeStudy;
let scenes = [];
let activeScene;
let lastWheel = -Infinity;
let controlledGesture = false;
let isGuiding = false;
let settleTimer;
let currentGoal = 'construction';

const goals = {
  construction: {
    heading: 'Find a construction partner', service: 'Construction Partnerships', image: '/images/construction.webp',
    preview: 'Project stage and what you want in a partner',
    description: 'Tell us about the project and the type of participation you have in mind.',
    hint: 'For example, the intended project and the contribution you’re looking for.',
    label: 'Project stage', options: ['Early idea', 'Feasibility', 'Design and approvals', 'Ready for construction'],
    checklist: ['A short project description', 'The stage and next milestone', 'The role you want a partner to play'],
  },
  business: {
    heading: 'Grow a business', service: 'Business Development', image: '/images/business.webp',
    preview: 'Growth priorities and the relationships that could support them',
    description: 'Share the business opportunity you want to develop and what a useful next step would look like.',
    hint: 'For example, a growth opportunity and the support you need to pursue it.',
    label: 'Growth priority', options: ['Build partnerships', 'Identify growth opportunities', 'Develop an initiative'],
    checklist: ['Your business and target audience', 'The opportunity you want to pursue', 'The result you want to achieve'],
  },
  materials: {
    heading: 'Source materials', service: 'Building Materials', image: '/images/materials.webp',
    preview: 'Specifications, quantities, and delivery needs',
    description: 'Share what you need to source and when it should reach your project.',
    hint: 'For example, the type of material, estimated quantity, and delivery timing.',
    label: 'Sourcing stage', options: ['Exploring options', 'Confirming specifications', 'Ready for a quote'],
    checklist: ['Specifications or a material list', 'Estimated quantities', 'Delivery timing and requirements'],
  },
};
const goalDetail = document.querySelector('#goal-detail');
const inquiryService = document.querySelector('#inquiry-service');
const inquiryMessage = document.querySelector('#inquiry-message');
const inquiryForm = document.querySelector('#study-form');
const inquiryReview = document.querySelector('#inquiry-review');
const inquiryError = document.querySelector('#inquiry-error');
const briefChecklist = document.querySelector('.brief-checklist');
const retainedDetails = new Map();
const retainedMessages = new Map();
const goalImage = document.querySelector('#goal-image');
const goalCaption = document.querySelector('#goal-caption');
const goalPreview = document.querySelector('#goal-preview');

function previewGoal(key) {
  const goal = goals[key];
  goalImage.src = goal.image;
  goalCaption.textContent = goal.service;
  goalPreview.textContent = goal.preview;
}

function updateInquiry() {
  const heading = goals[currentGoal].heading;
  const detail = goalDetail.value;
  document.querySelector('#inquiry-context').textContent = detail ? `${heading} · ${detail}` : heading;
  document.querySelector('#inquiry-hint').textContent = goals[currentGoal].hint;
  inquiryForm.hidden = false;
  inquiryReview.hidden = true;
  clearInquiryError();
}

function clearInquiryError() {
  inquiryError.hidden = true;
  inquiryMessage.removeAttribute('aria-invalid');
}

function readyBriefItems() {
  return [...briefChecklist.querySelectorAll(':checked')].map(input => input.value);
}

function setGoal(key) {
  const goal = goals[key];
  currentGoal = key;
  document.querySelector('#goal-heading').textContent = goal.heading;
  document.querySelector('#goal-description').textContent = goal.description;
  previewGoal(key);
  document.querySelector('#detail-label').textContent = goal.label;
  goalDetail.replaceChildren(new Option('Select an option (optional)', ''), ...goal.options.map(option => new Option(option, option)));
  goalDetail.value = retainedDetails.get(key) ?? '';
  document.querySelector('#goal-checklist').replaceChildren(...goal.checklist.map(text => {
    const item = document.createElement('li');
    item.textContent = text;
    return item;
  }));
  inquiryService.value = key;
  inquiryMessage.value = retainedMessages.get(key) ?? '';
  updateInquiry();
}

function positionThread(scene) {
  const height = innerHeight;
  const bounds = scene.getBoundingClientRect();
  const narrow = innerWidth <= 770;
  const anchor = scene.querySelector('.line-figure, .growth-map');
  const box = anchor?.getBoundingClientRect();
  let x = innerWidth * .53;
  let y = height * (narrow ? .21 : .59);
  let length = innerWidth - x;
  let turn = 0;
  if (box) {
    const vertical = scene.id === 'construction' && !narrow;
    x = box.left + box.width * (vertical ? .19 : 0);
    const rule = scene.querySelector('.growth-map li:nth-child(2)');
    y = rule ? rule.getBoundingClientRect().top - bounds.top : box.top - bounds.top + box.height * (vertical ? 0 : .5);
    length = vertical ? box.height : box.width;
    turn = vertical ? 90 : 0;
  }
  thread.style.setProperty('--x', `${x}px`);
  thread.style.setProperty('--y', `${y}px`);
  thread.style.setProperty('--length', `${length}`);
  thread.style.setProperty('--turn', `${turn}deg`);
  thread.style.visibility = bounds.height > height + 3 ? 'hidden' : '';
}

function showScene(scene) {
  if (scene === activeScene) return;
  activeScene?.classList.remove('arriving');
  activeScene = scene;
  scene.classList.add('arriving');
  for (const link of chapterNav.querySelectorAll('a')) {
    if (link.hash === `#${scene.id}`) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
  if (activeStudy.dataset.study === 'line') positionThread(scene);
}

function updateScene() {
  const middle = innerHeight / 2;
  const scene = scenes.find(item => {
    const bounds = item.getBoundingClientRect();
    return bounds.top <= middle && bounds.bottom > middle;
  });
  if (scene) showScene(scene);
}

function releaseGesture() {
  clearTimeout(settleTimer);
  isGuiding = false;
}

function activateStudy(study) {
  if (study === activeStudy) return false;
  releaseGesture();
  controlledGesture = false;
  activeScene?.classList.remove('arriving');
  activeScene = null;
  activeStudy = study;
  scenes = [...study.querySelectorAll('.scene')];
  for (const item of studies) item.hidden = item !== study;
  for (const link of studyLinks) {
    if (link.dataset.studyTarget === study.dataset.study) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
  chapterNav.replaceChildren(...scenes.map(scene => {
    const link = document.createElement('a');
    link.href = `#${scene.id}`;
    const label = document.createElement('span');
    label.textContent = scene.dataset.chapter;
    link.append(label);
    if (scene.dataset.shortChapter) {
      label.className = 'chapter-full';
      const short = document.createElement('span');
      short.className = 'chapter-short';
      short.textContent = scene.dataset.shortChapter;
      short.setAttribute('aria-hidden', 'true');
      link.append(short);
      link.setAttribute('aria-label', `${scene.dataset.shortChapter} · ${scene.dataset.chapter}`);
    }
    return link;
  }));
  return true;
}

function goTo(scene, { focus = false, instant = false } = {}) {
  if (focus) {
    const heading = scene.querySelector('h1, h2');
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
  }
  scene.scrollIntoView({ behavior: instant || reduced.matches ? 'instant' : 'smooth', block: 'start' });
  if (instant || reduced.matches) showScene(scene);
}

function openScene(scene, focus = false) {
  const changed = activateStudy(scene.closest('[data-study]'));
  if (location.protocol === 'https:' || location.protocol === 'http:') history.replaceState(null, '', `#${scene.id}`);
  goTo(scene, { focus, instant: changed });
}

document.addEventListener('click', event => {
  const link = event.target.closest('a[href^="#"]');
  if (!link || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  const goal = link.dataset.goalLink;
  const scene = document.getElementById(link.hash.slice(1));
  if (!scene?.matches('.scene')) return;
  event.preventDefault();
  if (goal) setGoal(goal);
  openScene(scene, true);
});

function carryLabel(button, scene) {
  if (reduced.matches) return;
  const label = button.querySelector('.goal-label');
  const source = label.getBoundingClientRect();
  const destination = document.querySelector('#goal-heading').getBoundingClientRect();
  const sectionTop = scene.getBoundingClientRect().top;
  const copy = document.createElement('span');
  copy.textContent = label.textContent;
  copy.className = 'moving-label';
  copy.setAttribute('aria-hidden', 'true');
  Object.assign(copy.style, { left: `${source.x}px`, top: `${source.y}px`, fontSize: getComputedStyle(label).fontSize });
  document.body.append(copy);
  copy.animate([
    { opacity: 1, transform: 'translate(0, 0) scale(1)' },
    { opacity: .8, offset: .55 },
    { opacity: 0, transform: `translate(${destination.x - source.x}px, ${destination.y - sectionTop - source.y}px) scale(1.24)` },
  ], { duration: 380, easing: 'cubic-bezier(.22,.72,.24,1)' }).onfinish = () => copy.remove();
}

const goalOptions = document.querySelector('.goal-options');
goalOptions.addEventListener('pointerleave', () => {
  if (!goalOptions.contains(document.activeElement)) previewGoal(currentGoal);
});
goalOptions.addEventListener('focusout', event => {
  if (!goalOptions.contains(event.relatedTarget)) previewGoal(currentGoal);
});

for (const button of goalOptions.querySelectorAll('[data-goal]')) {
  button.addEventListener('pointerenter', event => {
    if (event.pointerType !== 'touch') previewGoal(button.dataset.goal);
  });
  button.addEventListener('focus', () => previewGoal(button.dataset.goal));
  button.addEventListener('click', () => {
    const scene = document.querySelector('#goal-details');
    setGoal(button.dataset.goal);
    carryLabel(button, scene);
    openScene(scene, true);
  });
}

goalDetail.addEventListener('change', () => {
  retainedDetails.set(currentGoal, goalDetail.value);
  updateInquiry();
});
inquiryService.addEventListener('change', () => setGoal(inquiryService.value));
inquiryMessage.addEventListener('input', () => {
  retainedMessages.set(currentGoal, inquiryMessage.value);
  clearInquiryError();
});
briefChecklist.addEventListener('change', () => {
  document.querySelector('#brief-progress').textContent = `${readyBriefItems().length} of 3 ready`;
});
inquiryForm.addEventListener('submit', event => {
  event.preventDefault();
  const message = inquiryMessage.value.trim();
  if (!message) {
    inquiryError.textContent = 'Write a short note about what you’d like to discuss.';
    inquiryError.hidden = false;
    inquiryMessage.setAttribute('aria-invalid', 'true');
    inquiryMessage.focus();
    return;
  }
  const goal = goals[currentGoal];
  const checklist = currentGoal === 'construction' ? readyBriefItems() : [];
  document.querySelector('#review-service').textContent = goal.service;
  document.querySelector('#review-preparation-row').hidden = !goalDetail.value;
  document.querySelector('#review-preparation-label').textContent = goal.label;
  document.querySelector('#review-preparation').textContent = goalDetail.value;
  document.querySelector('#review-checklist-row').hidden = !checklist.length;
  document.querySelector('#review-checklist').textContent = checklist.join(' · ');
  document.querySelector('#review-message').textContent = message;
  inquiryForm.hidden = true;
  inquiryReview.hidden = false;
  document.querySelector('#review-heading').focus();
});
document.querySelector('#edit-inquiry').addEventListener('click', () => {
  inquiryReview.hidden = true;
  inquiryForm.hidden = false;
  inquiryMessage.focus();
});

function adjacentScene(down) {
  updateScene();
  if (!activeScene) return null;
  const { top, bottom, height } = activeScene.getBoundingClientRect();
  if (height > innerHeight + 2 && (down ? bottom > innerHeight + 2 : top < -2)) return null;
  return scenes[scenes.indexOf(activeScene) + (down ? 1 : -1)];
}

addEventListener('scroll', updateScene, { passive: true });
addEventListener('resize', () => {
  updateScene();
  if (activeScene && activeStudy.dataset.study === 'line') positionThread(activeScene);
}, { passive: true });
addEventListener('scrollend', releaseGesture);
addEventListener('keydown', event => {
  if (event.defaultPrevented || event.altKey || event.metaKey || event.ctrlKey || event.shiftKey || event.target.closest?.('input, textarea, select, [contenteditable]')) return;
  if (event.key !== 'PageDown' && event.key !== 'PageUp') return;
  const target = adjacentScene(event.key === 'PageDown');
  if (!target) return;
  event.preventDefault();
  goTo(target, { focus: true });
});
addEventListener('wheel', event => {
  if (!event.cancelable || reduced.matches || event.ctrlKey || event.shiftKey || Math.abs(event.deltaX) > Math.abs(event.deltaY) || !event.deltaY) return;
  if (event.target.closest?.('textarea, select')) return;
  const now = performance.now();
  const continuing = now - lastWheel < 150;
  lastWheel = now;
  if (isGuiding || continuing) {
    if (isGuiding || controlledGesture) event.preventDefault();
    return;
  }
  controlledGesture = false;
  const target = adjacentScene(event.deltaY > 0);
  if (!target) return;
  event.preventDefault();
  controlledGesture = isGuiding = true;
  settleTimer = setTimeout(releaseGesture, 950);
  goTo(target);
}, { passive: false });

setGoal('construction');
const initial = document.getElementById(location.hash.slice(1));
openScene(initial?.matches('.scene') ? initial : document.querySelector('#line'));
