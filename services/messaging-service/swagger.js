const swaggerJsdoc = require("swagger-jsdoc");

module.exports = swaggerJsdoc({
  definition: {
    openapi: "3.0.3",
    info: {
      title: "A-Network MessagingService API",
      version: "1.0.0",
      description: "API личных диалогов и сообщений социальной сети A-Network"
    },
    servers: [{ url: "http://localhost:5004", description: "Локальный сервер разработки" }],
    tags: [
      { name: "Health", description: "Состояние сервиса" },
      { name: "Dialogs", description: "Личные диалоги" },
      { name: "Messages", description: "Сообщения в диалогах" }
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: "http", scheme: "bearer", bearerFormat: "JWT",
          description: "JWT-токен из AuthService. Вставьте только сам токен."
        }
      }
    },
    paths: {
      "/health": {
        get: {
          tags: ["Health"], summary: "Проверка состояния MessagingService и базы данных",
          responses: { 200: { description: "Сервис доступен" }, 503: { description: "База данных недоступна" } }
        }
      },
      "/messages/dialog/{userId}": {
        post: {
          tags: ["Dialogs"], summary: "Создание диалога или получение существующего",
          security: [{ bearerAuth: [] }],
          parameters: [{ name: "userId", in: "path", required: true, description: "ID пользователя-собеседника", schema: { type: "integer", minimum: 1 } }],
          responses: {
            200: { description: "Диалог создан или найден" },
            400: { description: "Некорректный собеседник или попытка создать диалог с самим собой" },
            401: { description: "Требуется авторизация" },
            500: { description: "Ошибка сервера" }
          }
        }
      },
      "/messages/{dialogId}": {
        get: {
          tags: ["Messages"], summary: "Получение сообщений диалога",
          security: [{ bearerAuth: [] }],
          parameters: [{ name: "dialogId", in: "path", required: true, schema: { type: "integer", minimum: 1 } }],
          responses: {
            200: { description: "Список сообщений" },
            401: { description: "Требуется авторизация" },
            404: { description: "Диалог не найден или нет доступа" },
            500: { description: "Ошибка сервера" }
          }
        },
        post: {
          tags: ["Messages"], summary: "Отправка сообщения в диалог",
          security: [{ bearerAuth: [] }],
          parameters: [{ name: "dialogId", in: "path", required: true, schema: { type: "integer", minimum: 1 } }],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: { type: "object", required: ["content"], properties: { content: { type: "string", minLength: 1, maxLength: 4000, example: "Привет! Как дела?" } } },
                example: { content: "Привет! Как дела?" }
              }
            }
          },
          responses: {
            201: { description: "Сообщение отправлено" },
            400: { description: "Сообщение пустое" },
            401: { description: "Требуется авторизация" },
            404: { description: "Диалог не найден или нет доступа" },
            500: { description: "Ошибка сервера" }
          }
        }
      }
    }
  },
  apis: []
});
