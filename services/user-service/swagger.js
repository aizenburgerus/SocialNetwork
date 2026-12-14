const swaggerJsdoc = require("swagger-jsdoc");

module.exports = swaggerJsdoc({
  definition: {
    openapi: "3.0.3",
    info: {
      title: "A-Network UserService API",
      version: "1.0.0",
      description: "API профилей пользователей, поиска и подписок социальной сети A-Network"
    },
    servers: [{ url: "http://localhost:5002", description: "Локальный сервер разработки" }],
    tags: [
      { name: "Health", description: "Состояние сервиса" },
      { name: "Users", description: "Профили и поиск пользователей" },
      { name: "Subscriptions", description: "Подписки между пользователями" }
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
          description: "JWT-токен из AuthService. Вставьте только сам токен."
        }
      }
    },
    paths: {
      "/health": {
        get: {
          tags: ["Health"],
          summary: "Проверка состояния UserService и базы данных",
          responses: {
            200: { description: "Сервис доступен" },
            503: { description: "База данных недоступна" }
          }
        }
      },
      "/users/search": {
        get: {
          tags: ["Users"],
          summary: "Поиск пользователей по имени",
          parameters: [{
            name: "q", in: "query", required: false,
            description: "Строка поиска по имени пользователя",
            schema: { type: "string", example: "alex" }
          }],
          responses: { 200: { description: "Список найденных профилей" }, 500: { description: "Ошибка сервера" } }
        }
      },
      "/users/me": {
        get: {
          tags: ["Users"], summary: "Получение профиля текущего пользователя",
          security: [{ bearerAuth: [] }],
          responses: {
            200: { description: "Профиль текущего пользователя" },
            401: { description: "Требуется авторизация" },
            404: { description: "Профиль не найден" },
            500: { description: "Ошибка сервера" }
          }
        }
      },
      "/users/{id}": {
        get: {
          tags: ["Users"], summary: "Получение публичного профиля пользователя",
          parameters: [{ name: "id", in: "path", required: true, schema: { type: "integer", minimum: 1 } }],
          responses: {
            200: { description: "Профиль пользователя, количество подписчиков и подписок" },
            404: { description: "Пользователь не найден" },
            500: { description: "Ошибка сервера" }
          }
        }
      },
      "/users/{id}/follow": {
        post: {
          tags: ["Subscriptions"], summary: "Подписка на пользователя",
          security: [{ bearerAuth: [] }],
          parameters: [{ name: "id", in: "path", required: true, schema: { type: "integer", minimum: 1 } }],
          responses: { 200: { description: "Подписка оформлена" }, 401: { description: "Требуется авторизация" }, 400: { description: "Не удалось подписаться" } }
        },
        delete: {
          tags: ["Subscriptions"], summary: "Отмена подписки на пользователя",
          security: [{ bearerAuth: [] }],
          parameters: [{ name: "id", in: "path", required: true, schema: { type: "integer", minimum: 1 } }],
          responses: { 200: { description: "Подписка отменена" }, 401: { description: "Требуется авторизация" }, 500: { description: "Ошибка сервера" } }
        }
      },
      "/users/profile": {
        put: {
          tags: ["Users"], summary: "Изменение профиля текущего пользователя",
          security: [{ bearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    username: { type: "string", example: "new_username" },
                    avatar: { type: "string", nullable: true, example: "/uploads/avatar.png" },
                    bio: { type: "string", nullable: true, example: "Привет! Это мой профиль." }
                  }
                },
                example: { username: "new_username", avatar: "/uploads/avatar.png", bio: "Привет! Это мой профиль." }
              }
            }
          },
          responses: {
            200: { description: "Профиль обновлён" },
            401: { description: "Требуется авторизация" },
            404: { description: "Профиль не найден" },
            409: { description: "Имя пользователя уже занято" },
            500: { description: "Ошибка сервера" }
          }
        }
      }
    }
  },
  apis: []
});
