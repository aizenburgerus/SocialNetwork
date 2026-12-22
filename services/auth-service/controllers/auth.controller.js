const authService = require("../services/auth.service");
async function register(req, res) {
  try {
    const result = await authService.register(req.body);
    return res.status(201).json({
      message: "Регистрация успешна", user: result.user, eventPublished: result.eventPublished
    });
  } catch (error) {
    if (error.code === "23505") return res.status(409).json({ message: "Email или имя пользователя уже заняты" });
    if (error.code === "EVENT_PUBLISH_FAILED") {
      console.error("UserRegistered publish failed:", error);
      return res.status(503).json({
        message: "Аккаунт создан, но событие создания профиля не отправлено",
        user: error.user, eventPublished: false
      });
    }
    console.error("Registration error:", error);
    return res.status(500).json({ message: "Ошибка сервера при регистрации" });
  }
}
async function login(req, res) {
  try {
    const result = await authService.login(req.body);
    if (!result) return res.status(401).json({ message: "Неверный email или пароль" });
    return res.json(result);
  } catch (error) {
    console.error("Login error:", error);
    return res.status(500).json({ message: "Ошибка сервера при авторизации" });
  }
}
module.exports = { register, login };
