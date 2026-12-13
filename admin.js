const loginView = document.getElementById('loginView');
const adminView = document.getElementById('adminView');
const loginForm = document.getElementById('loginForm');
const loginError = document.getElementById('loginError');
const logoutBtn = document.getElementById('logoutBtn');

const heroForm = document.getElementById('heroForm');
const formTitle = document.getElementById('formTitle');
const formStatus = document.getElementById('formStatus');
const submitBtn = document.getElementById('submitBtn');
const cancelEditBtn = document.getElementById('cancelEditBtn');
const adminList = document.getElementById('adminList');

const photoFileInput = document.getElementById('photoFile');
const photoPreview = document.getElementById('photoPreview');
const photoPlaceholder = document.getElementById('photoPlaceholder');

let adminHeroes = [];
let croppedPhotoBase64 = null; // Готовое обрезанное 3:4 фото

// Проверка сохранённого пароля в сессии браузера
function checkSession() {
  const savedPass = sessionStorage.getItem('memory_admin_pass');
  if (savedPass) {
    loginView.style.display = 'none';
    adminView.style.display = 'block';
    fetchAdminHeroes();
  } else {
    loginView.style.display = 'block';
    adminView.style.display = 'none';
  }
}

// Вход в админ-панель
loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const password = document.getElementById('loginPassword').value.trim();
  const loginBtn = document.getElementById('loginBtn');

  loginBtn.disabled = true;
  loginError.textContent = 'Проверка пароля и подключение к таблице...';

  try {
    const res = await fetch(GAS_WEBAPP_URL, {
      method: 'POST',
      body: JSON.stringify({ action: 'auth', password })
    });
    const data = await res.json();

    if (data.status === 'ok') {
      sessionStorage.setItem('memory_admin_pass', password);
      loginError.textContent = '';
      checkSession();
    } else {
      loginError.textContent = data.message || 'Неверный пароль';
    }
  } catch (err) {
    loginError.textContent = 'Ошибка соединения со скриптом: ' + err.message;
  } finally {
    loginBtn.disabled = false;
  }
});

logoutBtn.addEventListener('click', () => {
  sessionStorage.removeItem('memory_admin_pass');
  checkSession();
});

// Умная обрезка фото под формат 3:4 (750x1000 px) с центрированием по верхней трети (чтобы не резать голову)
function processPhotoTo3x4(file) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target.result;
      img.onload = () => {
        const targetRatio = 3 / 4;
        const srcRatio = img.width / img.height;

        let cropWidth = img.width;
        let cropHeight = img.height;
        let offsetX = 0;
        let offsetY = 0;

        if (srcRatio > targetRatio) {
          // Фото слишком широкое — обрезаем края по бокам по центру
          cropWidth = img.height * targetRatio;
          offsetX = (img.width - cropWidth) / 2;
        } else if (srcRatio < targetRatio) {
          // Фото слишком вытянутое — обрезаем снизу больше, чем сверху (сохраняем портрет)
          cropHeight = img.width / targetRatio;
          offsetY = (img.height - cropHeight) * 0.2;
        }

        const canvas = document.createElement('canvas');
        canvas.width = 750;
        canvas.height = 1000;
        const ctx = canvas.getContext('2d');

        ctx.drawImage(
          img,
          offsetX, offsetY, cropWidth, cropHeight,
          0, 0, 750, 1000
        );

        resolve(canvas.toDataURL('image/jpeg', 0.88));
      };
    };
  });
}

// Обработка выбора фото и вывод превью
photoFileInput.addEventListener('change', async (e) => {
  const file = e.target.files[0];
  if (!file) return;

  photoPlaceholder.textContent = 'Обработка масштаба...';
  croppedPhotoBase64 = await processPhotoTo3x4(file);

  photoPreview.src = croppedPhotoBase64;
  photoPreview.style.display = 'block';
  photoPlaceholder.style.display = 'none';
});

// Вставка готового шаблона биографии для удобства заполнения
document.getElementById('insertTemplateBtn').addEventListener('click', () => {
  const bioField = document.getElementById('bio');
  if (bioField.value.trim() && !confirm('Заменить текущий текст в поле биографии на шаблон?')) {
    return;
  }
  bioField.value =
`Родился [дата и место рождения]. Окончил [школа / учебное заведение].

В [год] году был призван на военную службу [или: ушёл добровольцем]. Проходил службу в составе [наименование части / подразделения] в должности [должность].

Принимал участие в [описание боевых действий, ключевых событий или подвига].

За проявленное мужество и героизм награждён [перечисление наград]. Светлая память о герое навсегда сохранится в наших сердцах.`;
});

// Сохранение записи
heroForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const password = sessionStorage.getItem('memory_admin_pass');
  if (!password) return checkSession();

  submitBtn.disabled = true;
  formStatus.textContent = 'Сохранение в таблицу и загрузка фото...';

  const payloadData = {
    id: document.getElementById('heroId').value || '',
    category: document.getElementById('category').value,
    sort_order: parseInt(document.getElementById('sortOrder').value, 10) || 0,
    full_name: document.getElementById('fullName').value.trim(),
    years: document.getElementById('years').value.trim(),
    rank: document.getElementById('rank').value.trim(),
    awards: document.getElementById('awards').value.trim(),
    short_quote: document.getElementById('shortQuote').value.trim(),
    bio: document.getElementById('bio').value.trim(),
    photo_url: document.getElementById('existingPhotoUrl').value || '',
    photo_base64: croppedPhotoBase64 || ''
  };

  try {
    const res = await fetch(GAS_WEBAPP_URL, {
      method: 'POST',
      body: JSON.stringify({
        action: 'save',
        password,
        data: payloadData
      })
    });
    const result = await res.json();

    if (result.status === 'ok') {
      resetForm();
      formStatus.textContent = 'Готово! Карточка опубликована на сайте.';
      setTimeout(() => (formStatus.textContent = ''), 4000);
      fetchAdminHeroes();
    } else {
      formStatus.textContent = 'Ошибка: ' + result.message;
    }
  } catch (err) {
    formStatus.textContent = 'Ошибка сети: ' + err.message;
  } finally {
    submitBtn.disabled = false;
  }
});

// Загрузка списка добавленных карточек
async function fetchAdminHeroes() {
  try {
    const res = await fetch(GAS_WEBAPP_URL);
    const result = await res.json();
    adminHeroes = result.heroes || [];

    document.getElementById('totalCount').textContent = adminHeroes.length;

    if (adminHeroes.length === 0) {
      adminList.innerHTML = '<div style="color: var(--text-muted); padding: 16px 0;">Пока не добавлено ни одного участника.</div>';
      return;
    }

    adminList.innerHTML = adminHeroes.map(h => `
      <div class="admin-row">
        <div class="admin-row-info">
          <img class="admin-thumb" src="${h.photo_url || 'https://placehold.co/100x130/EFECE4/63625C?text=Фото'}" alt="" />
          <div>
            <div style="font-weight: 600;">${h.full_name}</div>
            <div style="font-size: 12px; color: var(--text-muted); margin-top: 3px;">
              <span class="badge">${CATEGORIES[h.category] || h.category}</span>
              ${h.years ? ` · ${h.years}` : ''}
            </div>
          </div>
        </div>
        <div style="display: flex; gap: 8px;">
          <button class="btn-secondary" onclick="editHero('${h.id}')">Изменить</button>
          <button class="btn-danger" onclick="deleteHero('${h.id}')">Удалить</button>
        </div>
      </div>
    `).join('');
  } catch (err) {
    adminList.textContent = 'Ошибка загрузки списка: ' + err.message;
  }
}

// Редактирование
function editHero(id) {
  const h = adminHeroes.find(item => item.id === id);
  if (!h) return;

  formTitle.textContent = 'Редактировать карточку';
  document.getElementById('heroId').value = h.id;
  document.getElementById('existingPhotoUrl').value = h.photo_url || '';
  document.getElementById('category').value = h.category;
  document.getElementById('sortOrder').value = h.sort_order || 0;
  document.getElementById('fullName').value = h.full_name;
  document.getElementById('years').value = h.years || '';
  document.getElementById('rank').value = h.rank || '';
  document.getElementById('awards').value = h.awards || '';
  document.getElementById('shortQuote').value = h.short_quote || '';
  document.getElementById('bio').value = h.bio || '';

  croppedPhotoBase64 = null;
  if (h.photo_url) {
    photoPreview.src = h.photo_url;
    photoPreview.style.display = 'block';
    photoPlaceholder.style.display = 'none';
  } else {
    photoPreview.style.display = 'none';
    photoPlaceholder.style.display = 'block';
  }

  submitBtn.textContent = 'Сохранить изменения';
  cancelEditBtn.style.display = 'inline-block';
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// Удаление
async function deleteHero(id) {
  if (!confirm('Удалить эту карточку с сайта?')) return;
  const password = sessionStorage.getItem('memory_admin_pass');

  try {
    const res = await fetch(GAS_WEBAPP_URL, {
      method: 'POST',
      body: JSON.stringify({ action: 'delete', password, id })
    });
    const result = await res.json();
    if (result.status === 'ok') {
      fetchAdminHeroes();
    } else {
      alert('Ошибка: ' + result.message);
    }
  } catch (err) {
    alert('Ошибка сети: ' + err.message);
  }
}

function resetForm() {
  heroForm.reset();
  croppedPhotoBase64 = null;
  document.getElementById('heroId').value = '';
  document.getElementById('existingPhotoUrl').value = '';
  formTitle.textContent = 'Добавить участника';
  submitBtn.textContent = 'Опубликовать на сайте';
  photoPreview.style.display = 'none';
  photoPlaceholder.style.display = 'block';
  photoPlaceholder.textContent = 'Фото 3:4\nАвтоматически подгоняется под формат карточки';
  cancelEditBtn.style.display = 'none';
}

cancelEditBtn.addEventListener('click', resetForm);

checkSession();
