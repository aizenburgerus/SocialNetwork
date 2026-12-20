const API = {
    users: "http://127.0.0.1:5002",
    messages: "http://127.0.0.1:5004"
};

const token = localStorage.getItem("token");
const params = new URLSearchParams(window.location.search);
const dialogId = params.get("dialog");

let currentUser = {};
try {
    currentUser = JSON.parse(localStorage.getItem("user") || "{}");
} catch {
    currentUser = {};
}

const container = document.getElementById("messagesContainer");
const input = document.getElementById("messageInput");
const sendBtn = document.getElementById("sendBtn");
const usernameCache = new Map();

function authHeaders(extra = {}) {
    if (!token) return extra;
    const value = token.startsWith("Bearer ") ? token : `Bearer ${token}`;
    return { ...extra, Authorization: value };
}

async function readResponse(response) {
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
        throw new Error(data.message || `Ошибка запроса: HTTP ${response.status}`);
    }
    return data;
}

async function getUsername(userId) {
    const id = Number(userId);
    if (!Number.isSafeInteger(id) || id < 1) return "Пользователь";

    if (id === Number(currentUser.id) && currentUser.username) {
        return currentUser.username;
    }

    if (usernameCache.has(id)) return usernameCache.get(id);

    try {
        const response = await fetch(`${API.users}/users/${id}`, {
            headers: authHeaders()
        });
        const profile = await readResponse(response);
        const username = profile.username || `Пользователь #${id}`;
        usernameCache.set(id, username);
        return username;
    } catch (error) {
        console.error(`Не удалось получить имя пользователя #${id}:`, error);
        return `Пользователь #${id}`;
    }
}

async function loadMessages() {
    if (!token) {
        container.textContent = "Для просмотра сообщений необходимо войти.";
        return;
    }

    try {
        const response = await fetch(`${API.messages}/messages/${encodeURIComponent(dialogId)}`, {
            headers: authHeaders()
        });
        const messages = await readResponse(response);
        container.replaceChildren();

        if (!Array.isArray(messages) || messages.length === 0) {
            container.textContent = "Сообщений пока нет.";
            return;
        }

        for (const message of messages) {
            const item = document.createElement("div");
            item.className = "mb-3 rounded-lg bg-gray-100 p-3";

            const author = document.createElement("b");
            author.textContent = await getUsername(message.sender_id);

            const text = document.createElement("p");
            text.className = "mt-1 whitespace-pre-wrap break-words";
            text.textContent = message.message || "";

            item.append(author, text);
            container.appendChild(item);
        }

        container.scrollTop = container.scrollHeight;
    } catch (error) {
        console.error(error);
        container.textContent = error.message || "Не удалось загрузить сообщения";
    }
}

async function sendMessage() {
    const content = input.value.trim();
    if (!content) return;

    if (!token) {
        alert("Для отправки сообщений необходимо войти");
        return;
    }

    sendBtn.disabled = true;
    try {
        const response = await fetch(`${API.messages}/messages/${encodeURIComponent(dialogId)}`, {
            method: "POST",
            headers: authHeaders({ "Content-Type": "application/json" }),
            body: JSON.stringify({ content })
        });
        await readResponse(response);
        input.value = "";
        await loadMessages();
    } catch (error) {
        alert(error.message || "Не удалось отправить сообщение");
    } finally {
        sendBtn.disabled = false;
    }
}

sendBtn.addEventListener("click", sendMessage);
input.addEventListener("keydown", event => {
    if (event.key === "Enter") sendMessage();
});

if (!dialogId || !/^\\d+$/.test(dialogId)) {
    container.textContent = "Некорректный идентификатор диалога.";
} else {
    loadMessages();
}
