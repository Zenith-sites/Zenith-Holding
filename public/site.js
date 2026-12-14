const menuToggle = document.querySelector('.menu-toggle');
const navigation = document.querySelector('#navigation');
const narrowScreen = window.matchMedia('(max-width: 850px)');

function closeMenu() {
  menuToggle.setAttribute('aria-expanded', 'false');
  menuToggle.lastElementChild.textContent = '+';
  navigation.hidden = narrowScreen.matches;
}

function syncMenu() {
  menuToggle.hidden = !narrowScreen.matches;
  closeMenu();
}

menuToggle.addEventListener('click', () => {
  if (!navigation.hidden) {
    closeMenu();
    return;
  }
  navigation.hidden = false;
  menuToggle.setAttribute('aria-expanded', 'true');
  menuToggle.lastElementChild.textContent = '−';
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && menuToggle.getAttribute('aria-expanded') === 'true') {
    closeMenu();
    menuToggle.focus();
  }
});

narrowScreen.addEventListener('change', syncMenu);
syncMenu();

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
