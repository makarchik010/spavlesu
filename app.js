let allHeroes = [];
let activeCategory = 'ww2';

const heroesGrid = document.getElementById('heroesGrid');
const sectionTitle = document.getElementById('currentSectionTitle');
const modal = document.getElementById('heroModal');
const modalBody = document.getElementById('modalBody');
const modalClose = document.getElementById('modalClose');

async function loadHeroes() {
  try {
    const response = await fetch(GAS_WEBAPP_URL);
    const result = await response.json();

    if (result.status !== 'ok') {
      throw new Error(result.message || 'Ошибка ответа сервера');
    }

    allHeroes = result.heroes || [];
    updateCounts();
    renderCategory(activeCategory);
  } catch (err) {
    heroesGrid.innerHTML = `<div class="empty-state">Не удалось загрузить данные: ${err.message}</div>`;
  }
}

function updateCounts() {
  ['ww2', 'local', 'svo'].forEach(cat => {
    const count = allHeroes.filter(h => h.category === cat).length;
    const el = document.getElementById(`count-${cat}`);
    if (el) el.textContent = count > 0 ? `(${count})` : '';
  });
}

function renderCategory(category) {
  activeCategory = category;
  sectionTitle.textContent = CATEGORIES[category];

  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.category === category);
  });

  const filtered = allHeroes.filter(h => h.category === category);

  if (filtered.length === 0) {
    heroesGrid.innerHTML = `<div class="empty-state">В этом разделе пока нет записей.</div>`;
    return;
  }

  heroesGrid.innerHTML = filtered.map(hero => `
    <article class="hero-card" onclick="openHeroModal('${hero.id}')">
      <div class="hero-photo-wrap">
        <img
          class="hero-photo"
          src="${hero.photo_url || 'https://placehold.co/600x800/EFECE4/63625C?text=Нет+фото'}"
          alt="${escapeHtml(hero.full_name)}"
          loading="lazy"
        />
      </div>
      ${hero.years ? `<div class="hero-years">${escapeHtml(hero.years)}</div>` : ''}
      <h3 class="hero-name">${escapeHtml(hero.full_name)}</h3>
      ${hero.rank ? `<div class="hero-rank">${escapeHtml(hero.rank)}</div>` : ''}
    </article>
  `).join('');
}

function openHeroModal(id) {
  const hero = allHeroes.find(h => h.id === id);
  if (!hero) return;

  modalBody.innerHTML = `
    <div>
      <img
        class="modal-photo"
        src="${hero.photo_url || 'https://placehold.co/600x800/EFECE4/63625C?text=Нет+фото'}"
        alt="${escapeHtml(hero.full_name)}"
      />
    </div>
    <div>
      <div class="modal-category">${CATEGORIES[hero.category]}</div>
      <h2 class="modal-name">${escapeHtml(hero.full_name)}</h2>
      ${hero.years ? `<div class="modal-years">${escapeHtml(hero.years)}</div>` : ''}

      ${(hero.rank || hero.awards) ? `
        <div class="modal-meta-block">
          ${hero.rank ? `<div><span class="modal-meta-label">Звание / должность:</span> ${escapeHtml(hero.rank)}</div>` : ''}
          ${hero.awards ? `<div><span class="modal-meta-label">Награды:</span> ${escapeHtml(hero.awards)}</div>` : ''}
        </div>
      ` : ''}

      ${hero.short_quote ? `<blockquote class="modal-quote">«${escapeHtml(hero.short_quote)}»</blockquote>` : ''}

      <div class="modal-bio">${escapeHtml(hero.bio || 'Биография уточняется.')}</div>
    </div>
  `;

  modal.classList.add('open');
  document.body.style.overflow = 'hidden';
}

function closeModal() {
  modal.classList.remove('open');
  document.body.style.overflow = '';
}

modalClose.addEventListener('click', closeModal);
modal.addEventListener('click', (e) => {
  if (e.target === modal) closeModal();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeModal();
});

document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.addEventListener('click', () => renderCategory(btn.dataset.category));
});

function escapeHtml(str) {
  if (!str) return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

loadHeroes();
