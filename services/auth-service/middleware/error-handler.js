function notFoundHandler(req, res) {
    res.status(404).json({
        message: "Запрашиваемый API-метод не найден"
    });
}

function errorHandler(err, req, res, next) {
    // Ошибка, возникшая при разборе некорректного JSON
    if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
        return res.status(400).json({
            message: "Некорректный формат JSON"
        });
    }

    // Слишком большой запрос
    if (err.type === "entity.too.large") {
        return res.status(413).json({
            message: "Размер запроса превышает допустимый предел"
        });
    }

    // Полная информация об ошибке остаётся только на сервере
    console.error("Internal server error:", err);

    res.status(500).json({
        message: "Внутренняя ошибка сервера"
    });
}

module.exports = {
    notFoundHandler,
    errorHandler
};
