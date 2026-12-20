function notFoundHandler(req, res) {
  res.status(404).json({ message: "Запрашиваемый API-метод не найден" });
}

function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
    return res.status(400).json({ message: "Некорректный формат JSON" });
  }
  if (err.status === 404) {
    return res.status(404).json({ message: "Файл или ресурс не найден" });
  }
  if (err.type === "entity.too.large") {
    return res.status(413).json({ message: "Размер запроса превышает допустимый предел" });
  }
  if (err.code === "LIMIT_FILE_SIZE") {
    return res.status(413).json({ message: "Размер изображения не должен превышать 5 МБ" });
  }
  if (err.code === "LIMIT_UNEXPECTED_FILE" || err.code === "LIMIT_FILE_COUNT") {
    return res.status(400).json({ message: "Ожидается один файл в поле avatar" });
  }
  if (err.name === "MulterError") {
    return res.status(400).json({ message: "Не удалось обработать загруженный файл" });
  }
  if (err.message === "UNSUPPORTED_AVATAR_TYPE") {
    return res.status(415).json({ message: "Допустимы только изображения JPEG, PNG и WebP" });
  }

  console.error("UserService internal error:", err);
  return res.status(500).json({ message: "Внутренняя ошибка сервера" });
}

module.exports = { notFoundHandler, errorHandler };
