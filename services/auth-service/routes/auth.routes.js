const express = require("express");
const { body } = require("express-validator");
const validate = require("../middleware/validate");
const authController = require("../controllers/auth.controller");
const router = express.Router();
const usernameRules = body("username")
  .isString().withMessage("Имя пользователя должно быть строкой").bail()
  .trim().isLength({ min: 3, max: 50 }).withMessage("Имя пользователя должно содержать от 3 до 50 символов")
  .matches(/^[a-zA-Zа-яА-ЯёЁ0-9_.-]+$/).withMessage("Имя пользователя содержит недопустимые символы");
const emailRules = body("email")
  .isString().withMessage("Email должен быть строкой").bail()
  .trim().isEmail().withMessage("Укажите корректный email")
  .isLength({ max: 100 }).withMessage("Email не должен превышать 100 символов")
  .customSanitizer(value => value.toLowerCase());
const registrationPasswordRules = body("password")
  .isString().withMessage("Пароль должен быть строкой").bail()
  .isLength({ min: 8 }).withMessage("Пароль должен содержать минимум 8 символов")
  .custom(value => {
    if (Buffer.byteLength(value, "utf8") > 72) throw new Error("Пароль не должен превышать 72 байта");
    return true;
  });
router.post("/register", [usernameRules, emailRules, registrationPasswordRules], validate, authController.register);
router.post("/login", [
  emailRules,
  body("password").isString().withMessage("Пароль должен быть строкой").bail()
    .notEmpty().withMessage("Укажите пароль")
    .custom(value => {
      if (Buffer.byteLength(value, "utf8") > 72) throw new Error("Некорректный пароль");
      return true;
    })
], validate, authController.login);
module.exports = router;
