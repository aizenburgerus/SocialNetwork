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

const validPostId = param("id").isInt({ min: 1 }).withMessage("ID публикации должен быть положительным целым числом");

app.get("/health", async (req, res) => {
  try {
    await pool.query("SELECT 1");
    return res.json({ service: "post-service", status: "ok" });
  } catch (error) {
    console.error("PostService health check failed:", error);
    return res.status(503).json({ service: "post-service", status: "database unavailable" });
  }
});

app.get("/posts", async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT p.*, (SELECT COUNT(*) FROM likes l WHERE l.post_id = p.id) AS likes_count FROM posts p ORDER BY p.created_at DESC"
    );
    return res.json(result.rows);
  } catch (error) {
    console.error("Posts lookup failed:", error);
    return res.status(500).json({ message: "Внутренняя ошибка сервера" });
  }
});

app.post("/posts", auth,
  body("content").isString().withMessage("Текст публикации должен быть строкой").bail()
    .trim().isLength({ min: 1, max: 5000 }).withMessage("Текст публикации должен содержать от 1 до 5000 символов"),
  body("image").optional({ nullable: true }).isString().withMessage("Поле image должно быть строкой")
    .bail().isLength({ max: 2048 }).withMessage("Ссылка на изображение слишком длинная"),
  validate,
  async (req, res) => {
    try {
      const result = await pool.query(
        "INSERT INTO posts(user_id, content, image) VALUES($1, $2, $3) RETURNING *",
        [req.user.id, req.body.content.trim(), req.body.image || null]
      );
      return res.status(201).json(result.rows[0]);
    } catch (error) {
      console.error("Post creation failed:", error);
      return res.status(500).json({ message: "Внутренняя ошибка сервера" });
    }
  }
);

app.delete("/posts/:id", auth, validPostId, validate, async (req, res) => {
  try {
    const result = await pool.query(
      "DELETE FROM posts WHERE id = $1 AND user_id = $2 RETURNING id",
      [Number(req.params.id), req.user.id]
    );
    if (!result.rows[0]) return res.status(404).json({ message: "Публикация не найдена или нет доступа" });
    return res.json({ message: "Публикация удалена" });
  } catch (error) {
    console.error("Post deletion failed:", error);
    return res.status(500).json({ message: "Внутренняя ошибка сервера" });
  }
});

app.post("/posts/:id/like", auth, validPostId, validate, async (req, res) => {
  try {
    const postId = Number(req.params.id);
    const exists = await pool.query("SELECT id FROM posts WHERE id = $1", [postId]);
    if (!exists.rows[0]) return res.status(404).json({ message: "Публикация не найдена" });
    const old = await pool.query("SELECT id FROM likes WHERE user_id = $1 AND post_id = $2", [req.user.id, postId]);
    if (old.rows[0]) {
      await pool.query("DELETE FROM likes WHERE id = $1", [old.rows[0].id]);
      return res.json({ liked: false });
    }
    await pool.query("INSERT INTO likes(user_id, post_id) VALUES($1, $2)", [req.user.id, postId]);
    return res.json({ liked: true });
  } catch (error) {
    console.error("Like operation failed:", error);
    return res.status(500).json({ message: "Внутренняя ошибка сервера" });
  }
});

app.post("/posts/:id/comments", auth, validPostId,
  body("content").isString().withMessage("Комментарий должен быть строкой").bail()
    .trim().isLength({ min: 1, max: 2000 }).withMessage("Комментарий должен содержать от 1 до 2000 символов"),
  validate,
  async (req, res) => {
    try {
      const postId = Number(req.params.id);
      const exists = await pool.query("SELECT id FROM posts WHERE id = $1", [postId]);
      if (!exists.rows[0]) return res.status(404).json({ message: "Публикация не найдена" });
      const result = await pool.query(
        "INSERT INTO comments(post_id, user_id, content) VALUES($1, $2, $3) RETURNING *",
        [postId, req.user.id, req.body.content.trim()]
      );
      return res.status(201).json(result.rows[0]);
    } catch (error) {
      console.error("Comment creation failed:", error);
      return res.status(500).json({ message: "Внутренняя ошибка сервера" });
    }
  }
);

app.get("/posts/:id/comments", validPostId, validate, async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT * FROM comments WHERE post_id = $1 ORDER BY created_at",
      [Number(req.params.id)]
    );
    return res.json(result.rows);
  } catch (error) {
    console.error("Comments lookup failed:", error);
    return res.status(500).json({ message: "Внутренняя ошибка сервера" });
  }
});

app.delete("/comments/:id", auth,
  param("id").isInt({ min: 1 }).withMessage("ID комментария должен быть положительным целым числом"),
  validate,
  async (req, res) => {
    try {
      const result = await pool.query(
        "DELETE FROM comments WHERE id = $1 AND user_id = $2 RETURNING id",
        [Number(req.params.id), req.user.id]
      );
      if (!result.rows[0]) return res.status(404).json({ message: "Комментарий не найден или нет доступа" });
      return res.json({ message: "Комментарий удалён" });
    } catch (error) {
      console.error("Comment deletion failed:", error);
      return res.status(500).json({ message: "Внутренняя ошибка сервера" });
    }
  }
);

app.use(notFoundHandler);
app.use(errorHandler);

const PORT = Number(process.env.PORT || 5003);
app.listen(PORT, () => console.log(`PostService started on port ${PORT}`));
