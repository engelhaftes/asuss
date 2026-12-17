const BASE_URL = "https://typicode.com";

const extraBlockEl = document.getElementById("extraBlock");
const form = document.getElementById("userForm");
const nameInput = document.getElementById("nameInput");
const emailInput = document.getElementById("emailInput");
const submitBtn = document.getElementById("submitBtn");
const statusEl = document.getElementById("status");
const listEl = document.getElementById("list");

// 5. Универсальная обертка для fetch
async function apiRequest(endpoint, options = {}) {
  const response = await fetch(`${BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      Accept: "application/json",
      ...options.headers,
    },
  });

  if (!response.ok) {
    throw new Error(`HTTP ошибка: ${response.status}`);
  }

  return response.status === 204 ? null : response.json();
}

function setStatus(text, isError = false) {
  statusEl.textContent = text;
  statusEl.className = isError ? "status error" : "status";
}

// Создание карточки пользователя (6. Только textContent, без innerHTML)
function createUserElement(user) {
  const row = document.createElement("div");
  row.className = "item";

  const infoDiv = document.createElement("div");
  infoDiv.className = "user-info";

  const nameEl = document.createElement("strong");
  nameEl.textContent = user.name;

  const emailEl = document.createElement("span");
  emailEl.textContent = `Email: ${user.email}`;

  let currentPhone = user.phone || "Не указан";
  const phoneEl = document.createElement("span");
  phoneEl.textContent = `Телефон: ${currentPhone}`;

  infoDiv.append(nameEl, emailEl, phoneEl);

  const actionsDiv = document.createElement("div");
  actionsDiv.className = "actions";

  // 3. UPDATE (PATCH) — изменение поля phone с откатом при ошибке
  const editPhoneBtn = document.createElement("button");
  editPhoneBtn.textContent = "Изменить телефон";
  editPhoneBtn.addEventListener("click", async () => {
    const newPhone = prompt("Введите новый номер телефона:", currentPhone);
    if (newPhone === null || newPhone.trim() === "" || newPhone.trim() === currentPhone) {
      return;
    }

    const previousPhone = currentPhone;
    currentPhone = newPhone.trim();
    phoneEl.textContent = `Телефон: ${currentPhone}`; // Оптимистичное обновление

    try {
      await apiRequest(`/users/${user.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: currentPhone }),
      });
      setStatus(`Телефон пользователя #${user.id} обновлен`);
    } catch (err) {
      // Откат интерфейса при ошибке сети
      currentPhone = previousPhone;
      phoneEl.textContent = `Телефон: ${currentPhone}`;
      setStatus(`Ошибка обновления телефона: ${err.message}`, true);
    }
  });

  // 4. DELETE — удаление записи после ответа сервера
  const delBtn = document.createElement("button");
  delBtn.textContent = "Удалить";
  delBtn.addEventListener("click", async () => {
    delBtn.disabled = true;
    try {
      await apiRequest(`/users/${user.id}`, { method: "DELETE" });
      row.remove();
      setStatus(`Пользователь #${user.id} удален`);
    } catch (err) {
      delBtn.disabled = false;
      setStatus(`Ошибка удаления: ${err.message}`, true);
    }
  });

  actionsDiv.append(editPhoneBtn, delBtn);
  row.append(infoDiv, actionsDiv);
  return row;
}

// 2. CREATE (POST) — добавление новой записи с защитой от двойного клика
form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const name = nameInput.value.trim();
  const email = emailInput.value.trim();
  if (!name || !email) return;

  submitBtn.disabled = true;
  setStatus("Добавление пользователя...");

  try {
    const created = await apiRequest("/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, phone: "Не указан" }),
    });

    listEl.prepend(createUserElement(created));
    form.reset();
    setStatus(`Пользователь "${created.name}" успешно добавлен`);
  } catch (err) {
    setStatus(`Ошибка создания: ${err.message}`, true);
  } finally {
    submitBtn.disabled = false;
  }
});

// 1. Параллельная загрузка независимых блоков через Promise.allSettled
async function init() {
  const [usersRes, todoRes] = await Promise.allSettled([
    apiRequest("/users"),
    apiRequest("/todos/1"),
  ]);

  if (todoRes.status === "fulfilled") {
    const t = todoRes.value;
    const state = t.completed ? "Выполнено" : "В работе";
    extraBlockEl.textContent = `Задача дня (#${t.id}): ${t.title} [${state}]`;
  } else {
    extraBlockEl.textContent = "Дополнительный блок (Задача #1) временно недоступен";
  }

  if (usersRes.status === "fulfilled") {
    const users = usersRes.value || [];
    listEl.replaceChildren();
    const fragment = document.createDocumentFragment();
    users.forEach((user) => fragment.appendChild(createUserElement(user)));
    listEl.appendChild(fragment);
    setStatus(`Загружено пользователей: ${users.length}`);
  } else {
    setStatus(`Ошибка загрузки пользователей: ${usersRes.reason.message}`, true);
  }
}

init();