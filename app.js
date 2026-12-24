// Укажите адреса по мере публикации разделов.
const links = {
  demo: '',
  access: '',
  knowledge: '',
};

const hero = document.querySelector('.hero');
const header = document.querySelector('header');
const menu = header.querySelector('.toggle');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

function setMenu(open) {
  header.classList.toggle('menu-open', open);
  menu.setAttribute('aria-expanded', String(open));
}

menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') !== 'true'));
document.addEventListener('click', (event) => {
  if (!menu.contains(event.target)) setMenu(false);
});
document.addEventListener('keydown', (event) => {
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

const steps = document.querySelectorAll('.step button');
const slides = document.querySelectorAll('.guide-window .slide');
steps.forEach((button, index) => {
  button.addEventListener('click', () => {
    const opening = button.getAttribute('aria-expanded') === 'false';
    steps.forEach((other, number) => {
      const current = number === index && opening;
      other.setAttribute('aria-expanded', String(current));
      slides[number].classList.toggle('active', opening ? current : number === 0);
    });
  });
});

const track = document.querySelector('.track');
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
reducedMotion.addEventListener('change', scheduleScroll);
renderScroll();
