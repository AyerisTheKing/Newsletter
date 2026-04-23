// Version: 1.2

// Настройки Supabase (необходимо заменить URL и KEY на свои)
const SUPABASE_URL = 'https://tdlhwokrmuyxsdleepht.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRkbGh3b2tybXV5eHNkbGVlcGh0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njk0MDc3ODAsImV4cCI6MjA4NDk4Mzc4MH0.RlfUmejx2ywHNcFofZM4mNE8nIw6qxaTNzqxmf4N4-4';

const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Элементы DOM
const adminBtn = document.getElementById('adminBtn');
const authModal = document.getElementById('authModal');
const addModal = document.getElementById('addModal');
const closeAuth = document.getElementById('closeAuth');
const closeAdd = document.getElementById('closeAdd');
const loginBtn = document.getElementById('loginBtn');
const adminPassword = document.getElementById('adminPassword');
const authError = document.getElementById('authError');
const publishBtn = document.getElementById('publishBtn');
const logoutBtn = document.getElementById('logoutBtn');
const announcementsList = document.getElementById('announcementsList');

const titleInput = document.getElementById('titleInput');
const linkInput = document.getElementById('linkInput');
const descInput = document.getElementById('descInput');

const TEACHER_PASSWORD = 'elenabelova';

// Проверка авторизации
function isTeacher() {
    return localStorage.getItem('isTeacher') === 'true';
}

// Открытие модалок
adminBtn.addEventListener('click', () => {
    if (isTeacher()) {
        addModal.classList.add('active');
    } else {
        authModal.classList.add('active');
        adminPassword.value = '';
        authError.style.display = 'none';
    }
});

// Закрытие модалок
closeAuth.addEventListener('click', () => authModal.classList.remove('active'));
closeAdd.addEventListener('click', () => addModal.classList.remove('active'));
window.addEventListener('click', (e) => {
    if (e.target === authModal) authModal.classList.remove('active');
    if (e.target === addModal) addModal.classList.remove('active');
});

// Логин
loginBtn.addEventListener('click', () => {
    if (adminPassword.value === TEACHER_PASSWORD) {
        localStorage.setItem('isTeacher', 'true');
        authModal.classList.remove('active');
        addModal.classList.add('active');
        loadAnnouncements(); // Перезагружаем, чтобы показать кнопки удаления
    } else {
        authError.textContent = 'Неверный пароль!';
        authError.style.display = 'block';
    }
});

// Выход
logoutBtn.addEventListener('click', () => {
    localStorage.removeItem('isTeacher');
    addModal.classList.remove('active');
    loadAnnouncements(); // Перезагружаем без кнопок удаления
});

// Загрузка объявлений
async function loadAnnouncements() {
    try {
        const { data, error } = await supabaseClient
            .from('announcements')
            .select('*')
            .order('created_at', { ascending: false });

        if (error) throw error;

        renderAnnouncements(data);
    } catch (error) {
        console.error('Ошибка загрузки:', error);
        announcementsList.innerHTML = `<div class="error-text" style="display:block">Ошибка загрузки данных. Проверьте подключение.</div>`;
    }
}

// Форматирование даты
function formatDate(isoString) {
    const date = new Date(isoString);
    return date.toLocaleDateString('ru-RU', {
        day: '2-digit', month: 'long', year: 'numeric',
        hour: '2-digit', minute: '2-digit'
    });
}

// Рендер карточек
function renderAnnouncements(items) {
    announcementsList.innerHTML = '';
    
    if (items.length === 0) {
        announcementsList.innerHTML = '<div class="loader">Пока нет ни одного объявления.</div>';
        return;
    }

    const teacherMode = isTeacher();

    items.forEach(item => {
        const card = document.createElement('div');
        card.className = 'card';

        let deleteBtnHTML = '';
        if (teacherMode) {
            deleteBtnHTML = `<button class="delete-btn" onclick="deleteAnnouncement('${item.id}')">Удалить</button>`;
        }

        // Проверяем, есть ли протокол в ссылке
        let url = item.link_url;
        if (!url.startsWith('http://') && !url.startsWith('https://')) {
            url = 'https://' + url;
        }

        card.innerHTML = `
            <div class="card-header">
                <div class="card-title">${item.title}</div>
                <div class="card-date">${formatDate(item.created_at)}</div>
            </div>
            ${item.description ? `<div class="card-desc">${item.description}</div>` : ''}
            <a href="${url}" target="_blank" class="card-link">Перейти по ссылке <i class="fas fa-external-link-alt" style="margin-left: 5px; font-size: 0.8rem;"></i></a>
            ${deleteBtnHTML}
        `;
        
        announcementsList.appendChild(card);
    });
}

// Добавление объявления
publishBtn.addEventListener('click', async () => {
    const title = titleInput.value.trim();
    const link_url = linkInput.value.trim();
    const description = descInput.value.trim();

    if (!title || !link_url) {
        alert('Заголовок и ссылка обязательны!');
        return;
    }

    publishBtn.disabled = true;
    publishBtn.textContent = 'Публикация...';

    try {
        const { error } = await supabaseClient
            .from('announcements')
            .insert([{ title, link_url, description }]);

        if (error) throw error;

        // Очищаем форму и закрываем
        titleInput.value = '';
        linkInput.value = '';
        descInput.value = '';
        addModal.classList.remove('active');
        
        loadAnnouncements();
    } catch (error) {
        console.error('Ошибка добавления:', error);
        alert('Не удалось добавить объявление');
    } finally {
        publishBtn.disabled = false;
        publishBtn.textContent = 'Опубликовать';
    }
});

// Удаление объявления
window.deleteAnnouncement = async (id) => {
    if (!confirm('Вы уверены, что хотите удалить это объявление?')) return;

    try {
        const { error } = await supabaseClient
            .from('announcements')
            .delete()
            .eq('id', id);

        if (error) throw error;
        loadAnnouncements();
    } catch (error) {
        console.error('Ошибка удаления:', error);
        alert('Не удалось удалить объявление');
    }
};

// Первичная загрузка
loadAnnouncements();
