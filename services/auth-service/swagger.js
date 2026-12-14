const swaggerJsdoc = require("swagger-jsdoc");

const options = {
    definition: {
        openapi: "3.0.3",
        info: {
            title: "A-Network AuthService API",
            version: "1.0.0",
            description: "API микросервиса регистрации и авторизации социальной сети A-Network"
        },
        servers: [
            {
                url: "http://localhost:5001",
                description: "Локальный сервер разработки"
            }
        ],
        tags: [
            {
                name: "Authentication",
                description: "Регистрация и авторизация пользователей"
            },
            {
                name: "Health",
                description: "Проверка состояния сервиса"
            }
        ],
        paths: {
            "/health": {
                get: {
                    tags: ["Health"],
                    summary: "Проверка работоспособности AuthService",
                    responses: {
                        200: {
                            description: "Сервис и база данных доступны"
                        },
                        503: {
                            description: "База данных недоступна"
                        }
                    }
                }
            },
            "/auth/register": {
                post: {
                    tags: ["Authentication"],
                    summary: "Регистрация нового пользователя",
                    requestBody: {
                        required: true,
                        content: {
                            "application/json": {
                                schema: {
                                    type: "object",
                                    required: ["username", "email", "password"],
                                    properties: {
                                        username: {
                                            type: "string",
                                            minLength: 3,
                                            maxLength: 50,
                                            example: "new_user"
                                        },
                                        email: {
                                            type: "string",
                                            format: "email",
                                            maxLength: 100,
                                            example: "user@example.com"
                                        },
                                        password: {
                                            type: "string",
                                            minLength: 8,
                                            maxLength: 72,
                                            example: "SecurePass123"
                                        }
                                    }
                                }
                            }
                        }
                    },
                    responses: {
                        201: {
                            description: "Пользователь успешно зарегистрирован"
                        },
                        400: {
                            description: "Ошибка проверки входных данных"
                        },
                        409: {
                            description: "Имя пользователя или email уже заняты"
                        },
                        503: {
                            description: "Не удалось отправить событие создания профиля"
                        },
                        500: {
                            description: "Внутренняя ошибка сервера"
                        }
                    }
                }
            },
            "/auth/login": {
                post: {
                    tags: ["Authentication"],
                    summary: "Авторизация пользователя",
                    requestBody: {
                        required: true,
                        content: {
                            "application/json": {
                                schema: {
                                    type: "object",
                                    required: ["email", "password"],
                                    properties: {
                                        email: {
                                            type: "string",
                                            format: "email",
                                            example: "user@example.com"
                                        },
                                        password: {
                                            type: "string",
                                            example: "SecurePass123"
                                        }
                                    }
                                }
                            }
                        }
                    },
                    responses: {
                        200: {
                            description: "Успешная авторизация. Возвращает JWT-токен."
                        },
                        400: {
                            description: "Некорректные входные данные"
                        },
                        401: {
                            description: "Неверный email или пароль"
                        },
                        500: {
                            description: "Внутренняя ошибка сервера"
                        }
                    }
                }
            }
        }
    },
    apis: []
};

module.exports = swaggerJsdoc(options);
