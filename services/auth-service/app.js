const express = require("express");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { body } = require("express-validator");

const swaggerUi = require("swagger-ui-express");
const swaggerDocument = require("./swagger");

const pool = require("./db");
const { publishEvent } = require("./events");

const validate = require("./middleware/validate");
const {
    notFoundHandler,
    errorHandler
} = require("./middleware/error-handler");

const app = express();

app.use(cors());
app.use(express.json({ limit: "1mb" }));

//Документация API
app.use(
    "/api-docs",
    swaggerUi.serve,
    swaggerUi.setup(swaggerDocument)
);

// Проверка состояния сервиса
app.get("/health", async (req, res) => {
    try {
        await pool.query("SELECT 1");

        res.json({
            service: "auth-service",
            status: "ok"
        });
    } catch (error) {
        console.error("AuthService health check failed:", error);

        res.status(503).json({
            service: "auth-service",
            status: "database unavailable"
        });
    }
});

/**
 * @swagger
 * /auth/register:
 *   post:
 *     summary: Регистрация пользователя
 *     tags: [Authentication]
 */

/**
 * Регистрация пользователя
 */
app.post(
    "/auth/register",

    [
        body("username")
            .isString()
            .withMessage("Имя пользователя должно быть строкой")
            .bail()
            .trim()
            .isLength({ min: 3, max: 50 })
            .withMessage("Имя пользователя должно содержать от 3 до 50 символов")
            .matches(/^[a-zA-Zа-яА-ЯёЁ0-9_.-]+$/)
            .withMessage("Имя пользователя содержит недопустимые символы"),

        body("email")
            .isString()
            .withMessage("Email должен быть строкой")
            .bail()
            .trim()
            .isEmail()
            .withMessage("Укажите корректный email")
            .isLength({ max: 100 })
            .withMessage("Email не должен превышать 100 символов")
            .customSanitizer(value => value.toLowerCase()),

        body("password")
            .isString()
            .withMessage("Пароль должен быть строкой")
            .bail()
            .isLength({ min: 8 })
            .withMessage("Пароль должен содержать минимум 8 символов")
            .custom(value => {
                if (Buffer.byteLength(value, "utf8") > 72) {
                    throw new Error("Пароль не должен превышать 72 байта");
                }

                return true;
            })
    ],

    validate,

    async (req, res) => {
        try {
            const { username, email, password } = req.body;

            const hash = await bcrypt.hash(password, 10);

            const result = await pool.query(
                `INSERT INTO auth_users
                    (username, email, password_hash)
                 VALUES ($1, $2, $3)
                 RETURNING id, username, email, created_at`,
                [username.trim(), email, hash]
            );

            const user = result.rows[0];

            try {
                await publishEvent("user.registered", {
                    userId: user.id,
                    username: user.username,
                    email: user.email,
                    registeredAt: user.created_at
                });
            } catch (eventError) {
                console.error(
                    "UserRegistered publish failed:",
                    eventError
                );

                return res.status(503).json({
                    message: "Аккаунт создан, но событие создания профиля не отправлено",
                    user,
                    eventPublished: false
                });
            }

            res.status(201).json({
                message: "Регистрация успешна",
                user,
                eventPublished: true
            });

        } catch (error) {
            if (error.code === "23505") {
                return res.status(409).json({
                    message: "Email или имя пользователя уже заняты"
                });
            }

            console.error("Registration error:", error);

            res.status(500).json({
                message: "Ошибка сервера при регистрации"
            });
        }
    }
);

/**
 * Авторизация пользователя
 */
app.post(
    "/auth/login",

    [
        body("email")
            .isString()
            .withMessage("Email должен быть строкой")
            .bail()
            .trim()
            .isEmail()
            .withMessage("Укажите корректный email")
            .isLength({ max: 100 })
            .withMessage("Email не должен превышать 100 символов")
            .customSanitizer(value => value.toLowerCase()),

        body("password")
            .isString()
            .withMessage("Пароль должен быть строкой")
            .bail()
            .notEmpty()
            .withMessage("Укажите пароль")
            .custom(value => {
                if (Buffer.byteLength(value, "utf8") > 72) {
                    throw new Error("Некорректный пароль");
                }

                return true;
            })
    ],

    validate,

    async (req, res) => {
        try {
            const { email, password } = req.body;

            const result = await pool.query(
                `SELECT id, username, email, password_hash
                 FROM auth_users
                 WHERE email = $1`,
                [email]
            );

            const user = result.rows[0];

            if (
                !user ||
                !(await bcrypt.compare(password, user.password_hash))
            ) {
                return res.status(401).json({
                    message: "Неверный email или пароль"
                });
            }

            if (!process.env.JWT_SECRET) {
                console.error("JWT_SECRET is not configured");

                return res.status(500).json({
                    message: "Сервис авторизации временно недоступен"
                });
            }

            const token = jwt.sign(
                {
                    id: user.id,
                    email: user.email
                },
                process.env.JWT_SECRET,
                {
                    expiresIn: "7d"
                }
            );

            res.json({
                token,
                user: {
                    id: user.id,
                    username: user.username,
                    email: user.email
                }
            });

        } catch (error) {
            console.error("Login error:", error);

            res.status(500).json({
                message: "Ошибка сервера при авторизации"
            });
        }
    }
);

// Обработка неизвестных маршрутов
app.use(notFoundHandler);

// Общая обработка ошибок Express
app.use(errorHandler);

const PORT = Number(process.env.PORT || 5001);

app.listen(PORT, () => {
    console.log(`AuthService started on port ${PORT}`);
});
