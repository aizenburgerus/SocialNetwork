const express = require("express");
const cors = require("cors");
const jwt = require("jsonwebtoken");
const { body, param } = require("express-validator");
const pool = require("./db");
const swaggerUi = require("swagger-ui-express");
const swaggerDocument = require("./swagger");
const validate = require("./middleware/validate");
const { notFoundHandler, errorHandler } = require("./middleware/error-handler");

const app = express();
app.use(cors());
app.use(express.json({ limit: "1mb" }));
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerDocument));

function auth(req, res, next) {
  try {
    const match = (req.headers.authorization || "").match(/^Bearer\s+(.+)$/i);
    if (!match || !process.env.JWT_SECRET) return res.status(401).json({ message: "Требуется авторизация" });
    req.user = jwt.verify(match[1], process.env.JWT_SECRET);
    if (!Number.isSafeInteger(Number(req.user.id)) || Number(req.user.id) < 1)
      return res.status(401).json({ message: "Недействительный токен" });
    req.user.id = Number(req.user.id);
    next();
  } catch {
    return res.status(401).json({ message: "Требуется авторизация" });
  }
}

app.get("/health", async (req, res) => {
  try {
    await pool.query("SELECT 1");
    return res.json({ service: "messaging-service", status: "ok" });
  } catch (error) {
    console.error("MessagingService health check failed:", error);
    return res.status(503).json({ service: "messaging-service", status: "database unavailable" });
  }
});

app.post("/messages/dialog/:userId", auth,
  param("userId").isInt({ min: 1 }).withMessage("ID собеседника должен быть положительным целым числом"),
  validate,
  async (req, res) => {
    const currentUserId = req.user.id;
    const targetUserId = Number(req.params.userId);
    if (currentUserId === targetUserId) return res.status(400).json({ message: "Нельзя создать диалог с самим собой" });
    const firstId = Math.min(currentUserId, targetUserId);
    const secondId = Math.max(currentUserId, targetUserId);
    try {
      const result = await pool.query(
        `INSERT INTO dialogs(user1_id, user2_id)
         VALUES($1, $2)
         ON CONFLICT(user1_id, user2_id)
         DO UPDATE SET user1_id = EXCLUDED.user1_id
         RETURNING *`,
        [firstId, secondId]
      );
      return res.json(result.rows[0]);
    } catch (error) {
      console.error("Dialog creation failed:", error);
      return res.status(500).json({ message: "Внутренняя ошибка сервера" });
    }
  }
);

app.get("/messages/:dialogId", auth,
  param("dialogId").isInt({ min: 1 }).withMessage("ID диалога должен быть положительным целым числом"),
  validate,
  async (req, res) => {
    try {
      const dialogId = Number(req.params.dialogId);
      const dialog = await pool.query(
        "SELECT id FROM dialogs WHERE id = $1 AND (user1_id = $2 OR user2_id = $2)",
        [dialogId, req.user.id]
      );
      if (!dialog.rows[0]) return res.status(404).json({ message: "Диалог не найден или нет доступа" });
      const result = await pool.query(
        "SELECT * FROM messages WHERE dialog_id = $1 ORDER BY created_at",
        [dialogId]
      );
      return res.json(result.rows);
    } catch (error) {
      console.error("Messages lookup failed:", error);
      return res.status(500).json({ message: "Внутренняя ошибка сервера" });
    }
  }
);

app.post("/messages/:dialogId", auth,
  param("dialogId").isInt({ min: 1 }).withMessage("ID диалога должен быть положительным целым числом"),
  body("content").isString().withMessage("Сообщение должно быть строкой").bail()
    .trim().isLength({ min: 1, max: 4000 }).withMessage("Сообщение должно содержать от 1 до 4000 символов"),
  validate,
  async (req, res) => {
    try {
      const dialogId = Number(req.params.dialogId);
      const dialog = await pool.query(
        "SELECT id FROM dialogs WHERE id = $1 AND (user1_id = $2 OR user2_id = $2)",
        [dialogId, req.user.id]
      );
      if (!dialog.rows[0]) return res.status(404).json({ message: "Диалог не найден или нет доступа" });
      const result = await pool.query(
        "INSERT INTO messages(dialog_id, sender_id, message) VALUES($1, $2, $3) RETURNING *",
        [dialogId, req.user.id, req.body.content.trim()]
      );
      return res.status(201).json(result.rows[0]);
    } catch (error) {
      console.error("Message creation failed:", error);
      return res.status(500).json({ message: "Внутренняя ошибка сервера" });
    }
  }
);

app.use(notFoundHandler);
app.use(errorHandler);

const PORT = Number(process.env.PORT || 5004);
app.listen(PORT, () => console.log(`MessagingService started on port ${PORT}`));
