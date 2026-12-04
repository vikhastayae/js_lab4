const BOOKS_KEY = 'readingList';
const FILTER_KEY = 'readingListFilter';
const DRAFT_KEY = 'readingListDraft';
const FILTERS = ['all', 'unread', 'read'];

const bookForm = document.querySelector('#book-form');
const bookTitleInput = document.querySelector('#book-title');
const bookList = document.querySelector('#book-list');
const filterButtons = document.querySelectorAll('[data-filter]');
const messages = document.querySelector('#messages');

let books = [];
let activeFilter = 'all';

function showMessage(text, type = '') {
    messages.textContent = text;
    messages.className = `messages ${type}`.trim();
}

function readBooks() {
    try {
        const savedBooks = localStorage.getItem(BOOKS_KEY);

        if (savedBooks === null) {
            books = [];
            return;
        }

        const parsedBooks = JSON.parse(savedBooks);
        const validBook = (book) =>
            book !== null &&
            typeof book === 'object' &&
            (typeof book.id === 'string' || typeof book.id === 'number') &&
            String(book.id).trim() !== '' &&
            typeof book.title === 'string' &&
            book.title.trim() !== '' &&
            (book.status === 'unread' || book.status === 'read');

        const hasUniqueIds = Array.isArray(parsedBooks) &&
            new Set(parsedBooks.map((book) => String(book.id))).size === parsedBooks.length;

        if (!Array.isArray(parsedBooks) || !parsedBooks.every(validBook) || !hasUniqueIds) {
            throw new Error('Сохраненный список имеет неверный формат.');
        }

        books = parsedBooks;
    } catch (error) {
        books = [];
        showMessage('Не удалось прочитать список. Открыт пустой список. Можно продолжить работу.', 'warning');
    }
}

function readFilter() {
    try {
        const savedFilter = localStorage.getItem(FILTER_KEY);

        if (savedFilter === null) {
            activeFilter = 'all';
        } else if (FILTERS.includes(savedFilter)) {
            activeFilter = savedFilter;
        } else {
            activeFilter = 'all';
            showMessage('Сохраненный фильтр поврежден. Выбран режим «Все».', 'warning');
        }
    } catch (error) {
        activeFilter = 'all';
        showMessage('Не удалось прочитать фильтр. Выбран режим «Все».', 'warning');
    }
}

function readDraft() {
    try {
        const savedDraft = sessionStorage.getItem(DRAFT_KEY);
        bookTitleInput.value = savedDraft ?? '';
    } catch (error) {
        bookTitleInput.value = '';
        showMessage('Не удалось восстановить черновик в этой вкладке.', 'warning');
    }
}

function saveBooks() {
    try {
        localStorage.setItem(BOOKS_KEY, JSON.stringify(books));
        return true;
    } catch (error) {
        showMessage('Запись сохранена в памяти страницы, но браузер не смог сохранить ее в localStorage.', 'warning');
        return false;
    }
}

function saveFilter() {
    try {
        localStorage.setItem(FILTER_KEY, activeFilter);
        return true;
    } catch (error) {
        showMessage('Фильтр выбран, но браузер не смог сохранить его в localStorage.', 'warning');
        return false;
    }
}

function updateFilterButtons() {
    filterButtons.forEach((button) => {
        const isActive = button.dataset.filter === activeFilter;
        button.classList.toggle('active', isActive);
        button.setAttribute('aria-pressed', String(isActive));
    });
}

function createBookCard(book) {
    const card = document.createElement('article');
    card.className = 'book-card';

    const info = document.createElement('div');
    info.className = 'book-info';

    const title = document.createElement('h3');
    title.textContent = book.title;

    const status = document.createElement('p');
    status.className = 'book-status';
    status.textContent = book.status === 'read' ? 'Прочитано' : 'К прочтению';

    info.append(title, status);

    const actions = document.createElement('div');
    actions.className = 'book-actions';

    const toggleButton = document.createElement('button');
    toggleButton.className = 'button button-toggle';
    toggleButton.type = 'button';
    toggleButton.textContent = book.status === 'read' ? 'Вернуть к прочтению' : 'Отметить прочитанным';
    toggleButton.addEventListener('click', () => {
        book.status = book.status === 'read' ? 'unread' : 'read';
        saveBooks();
        renderBooks();
    });

    const deleteButton = document.createElement('button');
    deleteButton.className = 'button button-delete';
    deleteButton.type = 'button';
    deleteButton.textContent = 'Удалить';
    deleteButton.addEventListener('click', () => {
        books = books.filter((item) => item.id !== book.id);
        const saved = saveBooks();
        renderBooks();
        if (saved) {
            showMessage('Запись удалена.', 'success');
        }
    });

    actions.append(toggleButton, deleteButton);
    card.append(info, actions);
    return card;
}

function renderBooks() {
    const visibleBooks = books.filter((book) =>
        activeFilter === 'all' || book.status === activeFilter
    );

    bookList.replaceChildren();

    if (visibleBooks.length === 0) {
        const emptyMessage = document.createElement('p');
        emptyMessage.className = 'empty-state';
        emptyMessage.textContent = books.length === 0
            ? 'Список пока пуст. Добавьте запись выше.'
            : 'В этом режиме записей пока нет.';
        bookList.append(emptyMessage);
        return;
    }

    visibleBooks.forEach((book) => {
        bookList.append(createBookCard(book));
    });
}

function createBookId() {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
        return crypto.randomUUID();
    }

    return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

bookForm.addEventListener('submit', (event) => {
    event.preventDefault();

    const title = bookTitleInput.value.trim();

    if (!title) {
        showMessage('Введите название. Пустую запись добавить нельзя.', 'error');
        bookTitleInput.focus();
        return;
    }

    books.unshift({
        id: createBookId(),
        title,
        status: 'unread'
    });

    const saved = saveBooks();
    bookTitleInput.value = '';

    let draftRemoved = true;
    try {
        sessionStorage.removeItem(DRAFT_KEY);
    } catch (error) {
        draftRemoved = false;
    }

    renderBooks();

    if (!saved) {
        showMessage('Запись добавлена в текущий список, но не сохранена в localStorage.', 'warning');
    } else if (!draftRemoved) {
        showMessage('Запись добавлена, но черновик не удалось удалить из sessionStorage.', 'warning');
    } else {
        showMessage('Запись добавлена.', 'success');
    }
});

bookTitleInput.addEventListener('input', () => {
    try {
        sessionStorage.setItem(DRAFT_KEY, bookTitleInput.value);
    } catch (error) {
        showMessage('Не удалось сохранить черновик в этой вкладке.', 'warning');
    }
});

filterButtons.forEach((button) => {
    button.addEventListener('click', () => {
        activeFilter = button.dataset.filter;
        updateFilterButtons();
        saveFilter();
        renderBooks();
    });
});

readBooks();
readFilter();
readDraft();
updateFilterButtons();
renderBooks();
