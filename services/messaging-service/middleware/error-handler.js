function notFoundHandler(req, res) {
  return res.status(404).json({ message: "Запрашиваемый API-метод не найден" });
}

function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
    return res.status(400).json({ message: "Некорректный формат JSON" });
  }
  if (err.type === "entity.too.large") {
    return res.status(413).json({ message: "Размер запроса превышает допустимый предел" });
  }

  if (err.status === 400 || err.status === 404) {
    return res.status(err.status).json({ message: err.message });
  }

  console.error("MessagingService internal error:", err);
  return res.status(500).json({ message: "Внутренняя ошибка сервера" });
}

module.exports = { notFoundHandler, errorHandler };
