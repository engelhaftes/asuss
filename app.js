
const API_URL = "https://openlibrary.org/search.json?q=";

const input = document.getElementById("searchInput");
const statusEl = document.getElementById("status");
const resultsEl = document.getElementById("results");

let currentController = null;
let debounceTimer = null;
let requestNumber = 0;

// Отображение состояния интерфейса
function setStatus(text, isError = false, onRetry = null) {
    statusEl.textContent = text;
    statusEl.className = isError ? "status error" : "status";

    if (onRetry) {
        const button = document.createElement("button");
        button.textContent = "Повторить";
        button.addEventListener("click", onRetry);

        statusEl.appendChild(button);
    }
}

// Отображение найденных книг
function renderBooks(books) {
    resultsEl.replaceChildren();

    if (books.length === 0) {
        setStatus("Ничего не найдено");
        return;
    }

    setStatus(`Найдено книг: ${books.length}`);

    const fragment = document.createDocumentFragment();

    for (const book of books) {
        const card = document.createElement("div");
        card.className = "card";

        const title = document.createElement("strong");
        title.textContent = book.title || "Название неизвестно";

        const author = document.createElement("div");
        author.textContent = "Автор: " +
            (book.author_name
                ? book.author_name.join(", ")
                : "Неизвестен");

        const year = document.createElement("div");
        year.textContent = "Год первой публикации: " +
            (book.first_publish_year || "Неизвестен");

        card.append(title, author, year);
        fragment.appendChild(card);
    }

    resultsEl.appendChild(fragment);
}

// Выполнение запроса к Open Library
async function fetchBooks(query) {
    if (currentController) {
        currentController.abort();
    }

    const controller = new AbortController();
    currentController = controller;

    const currentRequest = ++requestNumber;
    let isTimeout = false;

    const timeoutId = setTimeout(() => {
        isTimeout = true;
        controller.abort();
    }, 5000);

    resultsEl.replaceChildren();
    setStatus("Загрузка...");

    try {
        const url = API_URL + encodeURIComponent(query);

        const response = await fetch(url, {
            signal: controller.signal
        });

        if (!response.ok) {
            throw new Error(`Ошибка сервера: HTTP ${response.status}`);
        }

        const data = await response.json();

        // Не отображаем результаты устаревшего запроса
        if (currentRequest !== requestNumber) {
            return;
        }

        renderBooks(data.docs || []);

    } catch (error) {
        // Отмена предыдущего запроса не является ошибкой
        if (currentRequest !== requestNumber) {
            return;
        }

        if (error.name === "AbortError" && !isTimeout) {
            return;
        }

        let message;

        if (isTimeout) {
            message = "Превышено время ожидания (5 секунд).";
        } else if (error.message.startsWith("Ошибка сервера")) {
            message = error.message;
        } else {
            message = "Сетевая ошибка. Проверьте подключение.";
        }

        setStatus(message, true, () => fetchBooks(query));

    } finally {
        clearTimeout(timeoutId);

        if (currentController === controller) {
            currentController = null;
        }
    }
}

// Обработка ввода пользователя
input.addEventListener("input", () => {
    const query = input.value.trim();

    clearTimeout(debounceTimer);

    // Отменяем предыдущий запрос при новом вводе
    if (currentController) {
        currentController.abort();
        currentController = null;
    }

    requestNumber++;

    if (!query) {
        resultsEl.replaceChildren();
        setStatus("Введите запрос для поиска");
        return;
    }

    // Задержка перед отправкой запроса — 400 мс
    debounceTimer = setTimeout(() => {
        fetchBooks(query);
    }, 400);
});
