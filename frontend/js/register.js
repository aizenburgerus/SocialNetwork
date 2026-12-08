
const form = document.getElementById("registerForm");
const message = document.getElementById("message");

form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const username = document.getElementById("username").value.trim();
    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;

    message.textContent = "Выполняется регистрация...";

    try {
        const response = await fetch("http://localhost:5001/auth/register", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                username,
                email,
                password
            })
        });

        const data = await response.json();

        if (!response.ok) {
            message.textContent = data.message || "Ошибка регистрации";
            return;
        }

        message.textContent = data.message || "Регистрация прошла успешно";

        setTimeout(() => {
            window.location.href = "./login.html";
        }, 1500);

    } catch (error) {
        console.error("Ошибка регистрации:", error);
        message.textContent = "Не удалось подключиться к серверу";
    }
});

