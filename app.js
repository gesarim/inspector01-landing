// Укажите адреса по мере публикации разделов.
const links = {
  demo: '',
  access: '',
  knowledge: '',
  privacy: '',
  terms: '',
  support: '',
};

document.querySelector('.copyright time').textContent = new Date().getFullYear();

const hero = document.querySelector('.hero');
const header = document.querySelector('header');
const menu = header.querySelector('.toggle');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

const miniMenu = document.querySelector('.mini');
const mobile = matchMedia('(max-width: 760px)');
const mobileDemo = document.querySelector('.mobile-demo');
const heroDemo = hero.querySelector('.lead .watch');
const tabs = [...miniMenu.querySelectorAll('#mini-links a, #mini-links button')];
const sectionToggle = miniMenu.querySelector('.section-toggle');
const sectionLabel = sectionToggle.querySelector('span');
const sections = ['#overview', '#guide', '#questions'].map((selector) => document.querySelector(selector));
const finalSection = document.querySelector('.final');
const finalDemo = finalSection.querySelector('.watch');
let currentTab;

function positionSelection() {
  if (!currentTab) return;
  miniMenu.style.setProperty('--tab-left', currentTab.offsetLeft + 'px');
  miniMenu.style.setProperty('--tab-width', currentTab.offsetWidth + 'px');
}

function updateMiniMenu() {
  const marker = innerHeight * 0.35;
  const visible = mobile.matches
    ? header.getBoundingClientRect().bottom <= 0 && finalSection.getBoundingClientRect().top > 0
    : sections[0].getBoundingClientRect().top <= marker &&
      finalSection.getBoundingClientRect().top > innerHeight * 0.16;
  const preview = mobile.matches && player.getBoundingClientRect();
  const showDemo =
    mobile.matches &&
    (preview.top >= innerHeight || preview.bottom <= 0) &&
    heroDemo.getBoundingClientRect().bottom <= 0 &&
    finalDemo.getBoundingClientRect().top > innerHeight;
  if (mobileDemo.inert === showDemo) mobileDemo.inert = !showDemo;
  if (visible !== miniMenu.classList.contains('visible')) {
    if (!visible) sectionToggle.setAttribute('aria-expanded', 'false');
    miniMenu.inert = !visible;
    miniMenu.classList.toggle('visible', visible);
  }
  if (!visible) return;
  const index = sections.findLastIndex((section) => section.getBoundingClientRect().top <= marker);
  const tab = tabs[Math.max(0, index)];
  if (tab === currentTab) return;
  currentTab?.removeAttribute('aria-current');
  currentTab = tab;
  sectionLabel.textContent = tab.textContent;
  if (mobile.matches && !reducedMotion.matches) {
    sectionLabel.animate(
      [
        { opacity: 0, transform: 'translateY(4px)' },
        { opacity: 1, transform: 'none' },
      ],
      {
        duration: 230,
        easing: 'ease-out',
      },
    );
  }
  tab.setAttribute('aria-current', 'location');
  positionSelection();
}

sectionToggle.addEventListener('click', () => {
  sectionToggle.setAttribute('aria-expanded', String(sectionToggle.getAttribute('aria-expanded') !== 'true'));
});
miniMenu.addEventListener('focusout', (event) => {
  if (!miniMenu.contains(event.relatedTarget)) sectionToggle.setAttribute('aria-expanded', 'false');
});
const measureTabs = new ResizeObserver(positionSelection);
tabs.forEach((tab) => measureTabs.observe(tab));

function setMenu(open) {
  header.classList.toggle('menu-open', open);
  menu.setAttribute('aria-expanded', String(open));
}

menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') !== 'true'));
document.addEventListener('click', (event) => {
  if (!menu.contains(event.target)) setMenu(false);
  if (!sectionToggle.contains(event.target)) sectionToggle.setAttribute('aria-expanded', 'false');
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && sectionToggle.getAttribute('aria-expanded') === 'true') {
    sectionToggle.setAttribute('aria-expanded', 'false');
    sectionToggle.focus();
  }
  if (event.key === 'Escape' && header.classList.contains('menu-open')) {
    setMenu(false);
    menu.focus();
  }
});
header.addEventListener('focusout', (event) => {
  if (!header.contains(event.relatedTarget)) setMenu(false);
});

for (const button of document.querySelectorAll('[data-open]')) {
  button.addEventListener('click', () => {
    const id = button.dataset.open;
    if (links[id]) {
      window.location.assign(links[id]);
      return;
    }
    const dialog = document.getElementById(id);
    dialog.showModal();
  });
}

for (const dialog of document.querySelectorAll('dialog')) {
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog || event.target.closest('[data-close]')) dialog.close();
  });
}

const accordion = document.querySelector('.accordion');
const steps = accordion.querySelectorAll('.step button');
for (const button of steps) {
  button.addEventListener('click', () => {
    const opening = button.getAttribute('aria-expanded') === 'false';
    for (const step of steps) {
      step.setAttribute('aria-expanded', String(opening && step === button));
    }
  });
}

// Резервируем место для одного раскрытого ответа при любом переносе строк.
const headings = [...accordion.querySelectorAll('h3')];
const answers = [...accordion.querySelectorAll('.answer p')];
const measureAccordion = new ResizeObserver(() => {
  const rowsHeight = headings.reduce((sum, heading) => {
    const border = parseFloat(getComputedStyle(heading.parentElement).borderBottomWidth);
    return sum + heading.getBoundingClientRect().height + border;
  }, 0);
  const answerHeight = Math.max(...answers.map((answer) => answer.getBoundingClientRect().height));
  accordion.style.setProperty('--accordion-height', Math.ceil(rowsHeight + answerHeight) + 'px');
});
for (const element of [...headings, ...answers]) measureAccordion.observe(element);

const track = document.querySelector('.track');
// Игнорируем небольшое боковое отклонение трекпада при вертикальной прокрутке.
track.addEventListener(
  'wheel',
  (event) => {
    if (
      event.ctrlKey ||
      event.shiftKey ||
      !event.cancelable ||
      event.deltaX === 0 ||
      Math.abs(event.deltaX) >= Math.abs(event.deltaY)
    )
      return;
    event.preventDefault();
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? innerHeight : 1;
    window.scrollBy({ top: event.deltaY * unit, behavior: 'instant' });
  },
  { passive: false },
);

const previous = document.querySelector('.previous');
const next = document.querySelector('.next');
function updateControls() {
  previous.disabled = track.scrollLeft < 1;
  next.disabled = track.scrollLeft >= track.scrollWidth - track.clientWidth - 1;
}
function moveTrack(direction) {
  const distance = track.children[1].offsetLeft - track.children[0].offsetLeft;
  track.scrollBy({ left: distance * direction, behavior: reducedMotion.matches ? 'instant' : 'smooth' });
}
previous.addEventListener('click', () => moveTrack(-1));
next.addEventListener('click', () => moveTrack(1));
track.addEventListener('scroll', updateControls, { passive: true });
new ResizeObserver(updateControls).observe(track);
updateControls();

// Заголовки и карточки снова появляются при повторном входе в экран.
const reveal = new IntersectionObserver(
  (entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) entry.target.classList.add('live');
      else if (entry.boundingClientRect.top >= innerHeight * 0.9) entry.target.classList.remove('live');
    }
  },
  { rootMargin: '0px 0px -9% 0px' },
);
document.querySelectorAll('[data-show]').forEach((section) => reveal.observe(section));

const features = document.querySelector('#features');
const cards = features.querySelector('.features');
const hover = matchMedia('(hover: hover) and (pointer: fine)');
let revealTimer;
function showCards() {
  clearTimeout(revealTimer);
  features.classList.add('revealed');
}
features.addEventListener('pointerenter', showCards);
features.addEventListener('focusin', showCards);

// На сенсорном экране карточки появляются при прокрутке.
// При прокрутке без движения мыши даём время на наведение.
const cardObserver = new IntersectionObserver(
  ([entry]) => {
    clearTimeout(revealTimer);
    if (!entry.isIntersecting) {
      features.classList.remove('revealed');
    } else if (entry.intersectionRatio >= 0.3) {
      if (hover.matches && !features.matches(':hover')) revealTimer = setTimeout(showCards, 900);
      else showCards();
    }
  },
  { threshold: [0, 0.3] },
);
cardObserver.observe(cards);

const film = document.querySelector('.film');
const player = film.querySelector('.player');
const video = film.querySelector('video');
const playback = film.querySelector('.playback');
const portrait = matchMedia('(orientation: portrait)');
let manualPause = false;
let expanded = false;

function selectFilm() {
  video.poster = portrait.matches ? 'assets/cover-mobile.jpg' : 'assets/cover.jpg';
  video.load();
  expanded = false;
  scheduleScroll();
}
function updatePlaybackButton() {
  playback.classList.toggle('playing', !video.paused);
  playback.setAttribute('aria-label', video.paused ? 'Воспроизвести видео' : 'Поставить видео на паузу');
}
function startVideo() {
  video.play().catch(updatePlaybackButton);
}
playback.addEventListener('click', () => {
  manualPause = !video.paused;
  if (manualPause) video.pause();
  else startVideo();
});
video.addEventListener('play', updatePlaybackButton);
video.addEventListener('pause', updatePlaybackButton);
portrait.addEventListener('change', selectFilm);

function updateFilm() {
  const box = film.getBoundingClientRect();
  if (box.bottom <= 0 || box.top >= innerHeight || document.hidden) {
    if (!video.paused) video.pause();
    expanded = false;
    return;
  }
  if (reducedMotion.matches) return;
  const progress = Math.max(0, Math.min(1, (0.25 - box.top / innerHeight) / 0.78));
  const eased = progress * progress * (3 - 2 * progress);
  player.style.setProperty('--open', eased);
  if (!expanded && progress >= 0.95) {
    expanded = true;
    if (!manualPause && video.paused) startVideo();
  } else if (expanded && progress < 0.85) {
    expanded = false;
    video.pause();
  }
}
document.addEventListener('visibilitychange', updateFilm);

const panels = [...document.querySelectorAll('.window, .final')];
const main = document.querySelector('main');
let frame = 0;
function renderScroll() {
  frame = 0;
  const top = main.getBoundingClientRect().top;
  const visible = top > 0;
  if (hero.inert === visible) hero.inert = !visible;
  if (visible && !hero.classList.contains('live')) hero.classList.add('live');
  if (top < -innerHeight * 0.55) hero.classList.remove('live');
  updateMiniMenu();
  updateFilm();
  if (reducedMotion.matches) return;
  if (visible) {
    const scroll = Math.max(0, window.scrollY);
    hero.style.setProperty('--drift', -scroll * 0.105 + 'px');
    hero.style.setProperty('--depth', scroll * 0.09 + 'px');
    hero.style.setProperty('--parallax', -scroll * 0.16 + 'px');
  }
  for (const panel of panels) {
    const rect = panel.getBoundingClientRect();
    if (rect.top >= innerHeight || rect.bottom <= 0) continue;
    const distance = rect.top + rect.height / 2 - innerHeight / 2;
    panel.style.setProperty('--shift', Math.min(60, Math.max(-35, distance * 0.085)) + 'px');
  }
}
function scheduleScroll() {
  if (!frame) frame = requestAnimationFrame(renderScroll);
}
window.addEventListener('scroll', scheduleScroll, { passive: true });
window.addEventListener('resize', scheduleScroll);
reducedMotion.addEventListener('change', () => {
  if (reducedMotion.matches) video.pause();
  expanded = false;
  scheduleScroll();
});
selectFilm();
renderScroll();
