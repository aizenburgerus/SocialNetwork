const { validationResult } = require("express-validator");
module.exports = function validate(req, res, next) {
  const result = validationResult(req);
  if (!result.isEmpty()) return res.status(400).json({
    message: "Ошибка проверки входных данных",
    errors: result.array().map(error => ({ field: error.path || error.param, message: error.msg }))
  });
  next();
};
