const swaggerJsdoc = require("swagger-jsdoc");

module.exports = swaggerJsdoc({
  definition: {
    openapi: "3.0.3",
    info: {
      title: "A-Network PostService API",
      version: "1.0.0",
      description: "API публикаций, отметок «Нравится» и комментариев социальной сети A-Network"
    },
    servers: [{ url: "http://localhost:5003", description: "Локальный сервер разработки" }],
    tags: [
      { name: "Health", description: "Состояние сервиса" },
      { name: "Posts", description: "Публикации" },
      { name: "Likes", description: "Отметки «Нравится»" },
      { name: "Comments", description: "Комментарии к публикациям" }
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
          tags: ["Health"], summary: "Проверка состояния PostService и базы данных",
          responses: { 200: { description: "Сервис доступен" }, 503: { description: "База данных недоступна" } }
        }
      },
      "/posts": {
        get: {
          tags: ["Posts"], summary: "Получение списка публикаций",
          responses: { 200: { description: "Список публикаций с количеством отметок «Нравится»" }, 500: { description: "Ошибка сервера" } }
        },
        post: {
          tags: ["Posts"], summary: "Создание публикации",
          security: [{ bearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object", required: ["content"],
                  properties: {
                    content: { type: "string", minLength: 1, maxLength: 5000, example: "Моя первая публикация!" },
                    image: { type: "string", nullable: true, example: "/uploads/post.png" }
                  }
                },
                example: { content: "Моя первая публикация!", image: null }
              }
            }
          },
          responses: {
            201: { description: "Публикация создана" },
            400: { description: "Текст публикации обязателен" },
            401: { description: "Требуется авторизация" },
            500: { description: "Ошибка сервера" }
          }
        }
      },
      "/posts/{id}": {
        delete: {
          tags: ["Posts"], summary: "Удаление собственной публикации",
          security: [{ bearerAuth: [] }],
          parameters: [{ name: "id", in: "path", required: true, schema: { type: "integer", minimum: 1 } }],
          responses: {
            200: { description: "Публикация удалена" },
            401: { description: "Требуется авторизация" },
            404: { description: "Публикация не найдена или нет доступа" },
            500: { description: "Ошибка сервера" }
          }
        }
      },
      "/posts/{id}/like": {
        post: {
          tags: ["Likes"], summary: "Переключение отметки «Нравится»",
          description: "Если отметки ещё нет, она добавляется. Если уже есть — удаляется.",
          security: [{ bearerAuth: [] }],
          parameters: [{ name: "id", in: "path", required: true, schema: { type: "integer", minimum: 1 } }],
          responses: {
            200: { description: "Результат операции в поле liked: true или false" },
            401: { description: "Требуется авторизация" },
            500: { description: "Ошибка сервера" }
          }
        }
      },
      "/posts/{id}/comments": {
        get: {
          tags: ["Comments"], summary: "Получение комментариев публикации",
          parameters: [{ name: "id", in: "path", required: true, schema: { type: "integer", minimum: 1 } }],
          responses: { 200: { description: "Список комментариев" }, 500: { description: "Ошибка сервера" } }
        },
        post: {
          tags: ["Comments"], summary: "Добавление комментария к публикации",
          security: [{ bearerAuth: [] }],
          parameters: [{ name: "id", in: "path", required: true, schema: { type: "integer", minimum: 1 } }],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: { type: "object", required: ["content"], properties: { content: { type: "string", minLength: 1, maxLength: 2000, example: "Отличная публикация!" } } },
                example: { content: "Отличная публикация!" }
              }
            }
          },
          responses: {
            201: { description: "Комментарий создан" },
            400: { description: "Комментарий пуст" },
            401: { description: "Требуется авторизация" },
            500: { description: "Ошибка сервера" }
          }
        }
      },
      "/comments/{id}": {
        delete: {
          tags: ["Comments"], summary: "Удаление собственного комментария",
          security: [{ bearerAuth: [] }],
          parameters: [{ name: "id", in: "path", required: true, schema: { type: "integer", minimum: 1 } }],
          responses: {
            200: { description: "Комментарий удалён" },
            401: { description: "Требуется авторизация" },
            404: { description: "Комментарий не найден или нет доступа" },
            500: { description: "Ошибка сервера" }
          }
        }
      }
    }
  },
  apis: []
});
