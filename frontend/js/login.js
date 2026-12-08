
const form = document.getElementById("loginForm");
const message = document.getElementById("message");

form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;

    message.textContent = "Выполняется вход...";

    try {
        const response = await fetch("http://localhost:5001/auth/login", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ email, password })
        });

        const data = await response.json();

        if (!response.ok) {
            message.textContent = data.message || "Не удалось выполнить вход";
            return;
        }

        if (!data.token) {
            message.textContent = "Сервер не вернул токен авторизации";
            console.error("Ответ AuthService:", data);
            return;
        }

        localStorage.setItem("token", data.token);

        if (data.user) {
            localStorage.setItem("user", JSON.stringify(data.user));
        } else {
            localStorage.removeItem("user");
        }

        message.textContent = "Вход выполнен успешно!";

        setTimeout(() => {
            window.location.href = "./profile.html";
        }, 1000);

    } catch (error) {
        console.error("Ошибка авторизации:", error);
        message.textContent = "Не удалось подключиться к серверу";
    }
});

