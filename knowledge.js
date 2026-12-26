const $ = (selector) => document.querySelector(selector);
const icon = (name) => '<svg class="icon" aria-hidden="true"><use href="#i-' + name + '"/></svg>';
const topics = sections.flatMap((section) =>
  section.topics.map((topic) => ({ ...topic, group: section.name })),
);
const findTopic = (id) => topics.find((t) => t.id === id);
const navigation = $('#navigation nav');
const toggle = $('#toggle');
const query = $('#query');
const matches = $('#matches');
const contact = $('#contact');
const compact = matchMedia('(max-width: 900px)');
let current,
  results = [],
  active = -1;

navigation.innerHTML = sections
  .map(
    (section) => `
  <details>
    <summary>${icon(section.icon)}${section.name}${icon('chevron-down')}</summary>
    ${section.topics.map((t) => `<a href="#${t.id}">${t.title}</a>`).join('')}
  </details>`,
  )
  .join('');

function showNav(open) {
  if (open) closeSearch();
  toggle.setAttribute('aria-expanded', String(open));
  document.body.classList.toggle('drawer', open);
  $('#shade').hidden = !open;
  $('#article').inert = open;
  $('#support').inert = open;
  if (open) {
    const selected = navigation.querySelector('[aria-current]');
    selected.closest('details').open = true;
    selected.focus({ preventScroll: true });
    selected.scrollIntoView({ block: 'nearest' });
  }
}
toggle.onclick = () => showNav(toggle.getAttribute('aria-expanded') !== 'true');
$('#mobile-nav').onclick = () => showNav(true);
$('#shade').onclick = () => showNav(false);
compact.addEventListener('change', () => showNav(false));
navigation.addEventListener('click', (event) => {
  const link = event.target.closest('a');
  if (!link) return;
  showNav(false);
  if (link.hash === location.hash) {
    event.preventDefault();
    window.scrollTo(0, 0);
  }
});

function render() {
  current = findTopic(location.hash.slice(1)) || topics[0];
  const { group, title, lead, heading, links, steps, note, pending } = current;
  document.title = title + ' · База знаний · Инспектор 01';
  $('#section-name').textContent = group;
  $('h1').textContent = title;
  $('.movie').hidden = !!pending;
  const guide = links
    ? links
        .map(
          ([id, label, description]) =>
            `<a class="role" href="#${id}"><span><strong>${label}</strong>${description}</span>${icon('arrow-right')}</a>`,
        )
        .join('')
    : `<ol>${(steps || []).map((step) => '<li>' + step + '</li>').join('')}</ol>`;
  $('#copy').innerHTML = pending
    ? `<div class="soon">${icon('book-open')}<h2>Готовим инструкции</h2><p>Здесь появятся материалы для этой роли. Пока можно посмотреть общие инструкции.</p><a href="#start">С чего начать ${icon('arrow-right')}</a></div>`
    : `<p>${lead}</p><h2>${heading}</h2>${guide}${note ? '<p class="note">' + note + '</p>' : ''}`;
  $('#pager').innerHTML = [-1, 1]
    .map((dir) => {
      const t = topics[topics.indexOf(current) + dir];
      return t
        ? `<a href="#${t.id}">${dir === -1 ? icon('arrow-left') : ''}<span><small>${dir === -1 ? 'Предыдущая тема' : 'Следующая тема'}</small>${t.title}</span>${dir === 1 ? icon('arrow-right') : ''}</a>`
        : '<span></span>';
    })
    .join('');
  navigation.querySelector('[aria-current]')?.removeAttribute('aria-current');
  const selected = navigation.querySelector('a[href="#' + current.id + '"]');
  selected.setAttribute('aria-current', 'page');
  for (const d of navigation.querySelectorAll('details')) d.open = d.contains(selected);
  showNav(false);
  closeSearch();
  query.value = '';
  syncQuery();
  window.scrollTo(0, 0);
  if (!compact.matches) selected.scrollIntoView({ block: 'nearest' });
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
    $('#copy').animate([{ opacity: 0.4 }, { opacity: 1 }], { duration: 280 });
}
window.addEventListener('hashchange', () => {
  render();
  $('h1').focus({ preventScroll: true });
});
history.scrollRestoration = 'manual';

const normalize = (s) =>
  s
    .toLowerCase()
    .replaceAll('ё', 'е')
    .replace(/[^a-zа-я0-9]+/g, ' ')
    .trim();
const index = topics.map((t) => ({
  t,
  title: normalize(t.title),
  group: normalize(t.group),
  text: normalize(
    [t.tags, t.lead, t.heading, ...(t.steps || []), t.note, ...(t.links || []).flat()].join(' '),
  ),
}));
function closeSearch() {
  matches.hidden = true;
  query.setAttribute('aria-expanded', 'false');
  query.removeAttribute('aria-activedescendant');
  active = -1;
}
function syncQuery() {
  $('#query + kbd').hidden = !!query.value;
  $('.erase').hidden = !query.value;
}
function select(i) {
  active = i;
  [...matches.children].forEach((el, n) => el.setAttribute('aria-selected', String(n === i)));
  if (i >= 0) {
    query.setAttribute('aria-activedescendant', 'result-' + i);
    matches.children[i].scrollIntoView({ block: 'nearest' });
  }
}
function search() {
  syncQuery();
  const phrase = normalize(query.value);
  if (!phrase) return closeSearch();
  const tokens = phrase.split(' ');
  const keywords = tokens.filter((w) => !['как', 'где', 'мне', 'на', 'для', 'по', 'в', 'и'].includes(w));
  const words = (keywords.length ? keywords : tokens).map((w) =>
    w.length > 5 ? w.replace(/(иями|ами|ого|ой|ий|ая|ку|ки|ка|ть|а|и|ы|у|е|я|ю|ь)$/, '') : w,
  );
  results = index
    .map(({ t, title, group, text }) => {
      const weights = words.map((w) =>
        title.includes(w) ? 6 : group.includes(w) ? 4 : text.includes(w) ? 1 : 0,
      );
      return {
        t,
        score: weights.includes(0) ? 0 : weights.reduce((a, b) => a + b) + (title.includes(phrase) ? 20 : 0),
      };
    })
    .filter((r) => r.score)
    .sort((a, b) => b.score - a.score)
    .map((r) => r.t);
  matches.innerHTML = results.length
    ? results
        .map(
          (t, i) =>
            `<a id="result-${i}" role="option" aria-selected="false" tabindex="-1" href="#${t.id}"><small>${t.group}</small>${t.title}</a>`,
        )
        .join('')
    : '<p role="status">Ничего не нашли. Попробуйте другое слово, например «журнал» или «объект».</p>';
  matches.hidden = false;
  matches.scrollTop = 0;
  active = -1;
  query.setAttribute('aria-expanded', 'true');
  query.removeAttribute('aria-activedescendant');
}
query.oninput = search;
query.onfocus = () => {
  showNav(false);
  search();
};
query.onclick = search;
query.onkeydown = (e) => {
  if (e.key === 'Tab') closeSearch();
  if (matches.hidden || !results.length) return;
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault();
    select(
      e.key === 'ArrowDown' ? (active + 1) % results.length : active <= 0 ? results.length - 1 : active - 1,
    );
  } else if (e.key === 'Enter' && !e.isComposing) {
    e.preventDefault();
    matches.children[Math.max(0, active)].click();
  }
};
matches.onclick = (e) => {
  const link = e.target.closest('a');
  if (!link) return;
  closeSearch();
  query.blur();
  if (link.hash === '#' + current.id) {
    e.preventDefault();
    render();
  }
};
$('.erase').onclick = () => {
  query.value = '';
  query.focus();
  search();
};
document.addEventListener('click', (e) => {
  if (!e.target.closest('.search') && e.target.id !== 'find') closeSearch();
});
document.addEventListener('keydown', (e) => {
  if (contact.open) return;
  if ((e.ctrlKey || e.metaKey) && e.code === 'KeyK') {
    e.preventDefault();
    query.focus();
    query.select();
  }
  if (e.key === 'Escape') {
    if (!matches.hidden) {
      e.preventDefault();
      closeSearch();
    }
    if (document.body.classList.contains('drawer')) {
      showNav(false);
      toggle.focus();
    }
  }
});
if (/Mac/.test(navigator.platform)) $('kbd').textContent = '⌘ K';
$('#support').onclick = () => contact.showModal();
$('#find').onclick = () => {
  contact.close();
  query.focus();
};
contact.onclick = (e) => {
  if (e.target !== contact) return;
  const rect = contact.getBoundingClientRect();
  if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom)
    contact.close();
};
render();
