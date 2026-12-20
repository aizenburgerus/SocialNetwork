const express = require("express");
const cors = require("cors");
const jwt = require("jsonwebtoken");
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");
const { body, param, query } = require("express-validator");
const pool = require("./db");
const { startUserRegisteredConsumer } = require("./events");
const swaggerUi = require("swagger-ui-express");
const swaggerDocument = require("./swagger");
const validate = require("./middleware/validate");
const { uploadAvatar, validateAvatar } = require("./middleware/avatar-upload");
const { notFoundHandler, errorHandler } = require("./middleware/error-handler");

const app = express();
const PORT = Number(process.env.PORT || 5002);
const UPLOAD_DIR = path.join(__dirname, "uploads");

fs.mkdirSync(UPLOAD_DIR, { recursive: true });

app.use(cors());
app.use(express.json({ limit: "1mb" }));
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerDocument));
app.use("/uploads", express.static(UPLOAD_DIR, {
  dotfiles: "deny",
  index: false,
  fallthrough: false,
  setHeaders(res) {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Cache-Control", "public, max-age=86400");
  }
}));

function optionalAuth(req, res, next) {
  const header = req.headers.authorization || "";
  const match = header.match(/^Bearer\\s+(.+)$/i);
  if (!match) return next();
  try {
    if (!process.env.JWT_SECRET) return next();
    const payload = jwt.verify(match[1], process.env.JWT_SECRET);
    const id = Number(payload.id);
    if (Number.isSafeInteger(id) && id > 0) req.user = { ...payload, id };
    return next();
  } catch {
    return res.status(401).json({ message: "Недействительный токен" });
  }
}

function auth(req, res, next) {
  try {
    const header = req.headers.authorization || "";
    const match = header.match(/^Bearer\s+(.+)$/i);
    if (!match || !process.env.JWT_SECRET) {
      return res.status(401).json({ message: "Требуется авторизация" });
    }
    req.user = jwt.verify(match[1], process.env.JWT_SECRET);
    if (!Number.isSafeInteger(Number(req.user.id)) || Number(req.user.id) < 1) {
      return res.status(401).json({ message: "Недействительный токен" });
    }
    req.user.id = Number(req.user.id);
    next();
  } catch {
    return res.status(401).json({ message: "Требуется авторизация" });
  }
}

const validUserId = param("id").isInt({ min: 1 }).withMessage("ID пользователя должен быть положительным целым числом");
app.get("/health", async (req, res) => {
  try {
    await pool.query("SELECT 1");
    return res.json({ service: "user-service", status: "ok" });
  } catch (error) {
    console.error("UserService health check failed:", error);
    return res.status(503).json({ service: "user-service", status: "database unavailable" });
  }
});

app.get("/users/search",
  query("q").optional().isString().withMessage("Параметр q должен быть строкой").bail()
    .trim().isLength({ min: 1, max: 50 }).withMessage("Поисковый запрос должен содержать от 1 до 50 символов"),
  validate,
  async (req, res) => {
    try {
      const term = req.query.q || "";
      const result = await pool.query(
        "SELECT user_id AS id, username, avatar, bio FROM profiles WHERE username ILIKE $1 ORDER BY username LIMIT 20",
        [`%${term}%`]
      );
      return res.json(result.rows);
    } catch (error) {
      console.error("User search failed:", error);
      return res.status(500).json({ message: "Внутренняя ошибка сервера" });
    }
  }
);

app.get("/users/me", auth, async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT user_id AS id, username, avatar, bio FROM profiles WHERE user_id = $1",
      [req.user.id]
    );
    if (!result.rows[0]) return res.status(404).json({ message: "Профиль не найден" });
    return res.json(result.rows[0]);
  } catch (error) {
    console.error("Current profile lookup failed:", error);
    return res.status(500).json({ message: "Внутренняя ошибка сервера" });
  }
});

app.get("/users/:id", optionalAuth, validUserId, validate, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT p.user_id AS id, p.username, p.avatar, p.bio,
        (SELECT COUNT(*) FROM subscriptions WHERE following_id = p.user_id) AS followers,
        (SELECT COUNT(*) FROM subscriptions WHERE follower_id = p.user_id) AS following,
        EXISTS(SELECT 1 FROM subscriptions WHERE follower_id = $2 AND following_id = p.user_id) AS is_following
       FROM profiles p WHERE p.user_id = $1`,
      [Number(req.params.id), req.user?.id || 0]
    );
    if (!result.rows[0]) return res.status(404).json({ message: "Пользователь не найден" });
    return res.json(result.rows[0]);
  } catch (error) {
    console.error("Public profile lookup failed:", error);
    return res.status(500).json({ message: "Внутренняя ошибка сервера" });
  }
});

app.post("/users/:id/follow", auth, validUserId, validate, async (req, res) => {
  const targetId = Number(req.params.id);
  if (targetId === req.user.id) return res.status(400).json({ message: "Нельзя подписаться на самого себя" });
  try {
    const target = await pool.query("SELECT 1 FROM profiles WHERE user_id = $1", [targetId]);
    if (!target.rowCount) return res.status(404).json({ message: "Пользователь не найден" });
    await pool.query(
      "INSERT INTO subscriptions(follower_id, following_id) VALUES($1, $2) ON CONFLICT DO NOTHING",
      [req.user.id, targetId]
    );
    return res.json({ message: "Подписка оформлена" });
  } catch (error) {
    console.error("Follow operation failed:", error);
    return res.status(500).json({ message: "Внутренняя ошибка сервера" });
  }
});

app.delete("/users/:id/follow", auth, validUserId, validate, async (req, res) => {
  try {
    await pool.query(
      "DELETE FROM subscriptions WHERE follower_id = $1 AND following_id = $2",
      [req.user.id, Number(req.params.id)]
    );
    return res.json({ message: "Подписка отменена" });
  } catch (error) {
    console.error("Unfollow operation failed:", error);
    return res.status(500).json({ message: "Внутренняя ошибка сервера" });
  }
});

app.put("/users/profile", auth,
  body().custom((value, { req }) => {
    if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
      throw new Error("Тело запроса должно быть объектом");
    }
    if (!Object.prototype.hasOwnProperty.call(req.body, "username") &&
        !Object.prototype.hasOwnProperty.call(req.body, "bio")) {
      throw new Error("Укажите username и/или bio");
    }
    if (Object.prototype.hasOwnProperty.call(req.body, "avatar")) {
      throw new Error("Аватар необходимо загружать через POST /users/avatar");
    }
    return true;
  }),
  body("username").optional().isString().withMessage("Имя пользователя должно быть строкой").bail()
    .trim().isLength({ min: 3, max: 50 }).withMessage("Имя пользователя должно содержать от 3 до 50 символов")
    .matches(/^[a-zA-Zа-яА-ЯёЁ0-9_.-]+$/).withMessage("Имя пользователя содержит недопустимые символы"),
  body("bio").optional({ nullable: true }).isString().withMessage("Описание должно быть строкой").bail()
    .isLength({ max: 500 }).withMessage("Описание не должно превышать 500 символов"),
  validate,
  async (req, res) => {
    try {
      const hasBio = Object.prototype.hasOwnProperty.call(req.body, "bio");
      const result = await pool.query(
        `UPDATE profiles
         SET username = COALESCE($1, username),
             bio = CASE WHEN $2 THEN $3 ELSE bio END,
             updated_at = NOW()
         WHERE user_id = $4
         RETURNING user_id AS id, username, avatar, bio`,
        [req.body.username || null, hasBio, req.body.bio ?? null, req.user.id]
      );
      if (!result.rows[0]) return res.status(404).json({ message: "Профиль не найден" });
      return res.json(result.rows[0]);
    } catch (error) {
      if (error.code === "23505") return res.status(409).json({ message: "Имя пользователя уже занято" });
      console.error("Profile update failed:", error);
      return res.status(500).json({ message: "Внутренняя ошибка сервера" });
    }
  }
);

app.post("/users/avatar", auth, uploadAvatar, validateAvatar, async (req, res) => {
  const extensions = { "image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp" };
  const filename = `${crypto.randomUUID()}${extensions[req.file.mimetype]}`;
  const destination = path.join(UPLOAD_DIR, filename);
  try {
    await fs.promises.writeFile(destination, req.file.buffer, { flag: "wx" });
    const avatarUrl = `/uploads/${filename}`;
    const result = await pool.query(
      "UPDATE profiles SET avatar = $1, updated_at = NOW() WHERE user_id = $2 RETURNING user_id AS id, username, avatar, bio",
      [avatarUrl, req.user.id]
    );
    if (!result.rows[0]) {
      await fs.promises.unlink(destination).catch(() => {});
      return res.status(404).json({ message: "Профиль не найден" });
    }

    return res.status(201).json({
      message: "Аватар успешно обновлён",
      avatar: avatarUrl,
      profile: result.rows[0]
    });
  } catch (error) {
    await fs.promises.unlink(destination).catch(() => {});
    console.error("Avatar upload failed:", error);
    return res.status(500).json({ message: "Не удалось сохранить аватар" });
  }
});

app.use(notFoundHandler);
app.use(errorHandler);

app.listen(PORT, () => console.log(`UserService started on port ${PORT}`));
startUserRegisteredConsumer().catch(error => console.error("UserRegistered consumer stopped:", error));
