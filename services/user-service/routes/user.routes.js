const express = require("express");
const { body, param, query } = require("express-validator");
const { auth, optionalAuth } = require("../middleware/auth");
const validate = require("../middleware/validate");
const { uploadAvatar, validateAvatar } = require("../middleware/avatar-upload");
const userController = require("../controllers/user.controller");

const router = express.Router();
const validUserId = param("id")
  .isInt({ min: 1 })
  .withMessage("ID пользователя должен быть положительным целым числом");

router.get("/search",
  query("q").optional().isString().withMessage("Параметр q должен быть строкой").bail()
    .trim().isLength({ min: 1, max: 50 })
    .withMessage("Поисковый запрос должен содержать от 1 до 50 символов"),
  validate,
  userController.searchProfiles
);

router.get("/me", auth, userController.getCurrentProfile);

router.get("/:id",
  optionalAuth,
  validUserId,
  validate,
  userController.getProfile
);

router.post("/:id/follow",
  auth,
  validUserId,
  validate,
  userController.followUser
);

router.delete("/:id/follow",
  auth,
  validUserId,
  validate,
  userController.unfollowUser
);

router.put("/profile", auth,
  body().custom((value, { req }) => {
    if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
      throw new Error("Тело запроса должно быть объектом");
    }
    if (!Object.prototype.hasOwnProperty.call(req.body, "username") &&
        !Object.prototype.hasOwnProperty.call(req.body, "bio")) {
      throw new Error("Укажите username и/или bio");
    }
    if (Object.prototype.hasOwnProperty.call(req.body, "avatar")) {
      throw new Error("Аватар необходимо загружать через POST /users/avatar");
    }
    return true;
  }),
  body("username").optional().isString().withMessage("Имя пользователя должно быть строкой").bail()
    .trim().isLength({ min: 3, max: 50 })
    .withMessage("Имя пользователя должно содержать от 3 до 50 символов")
    .matches(/^[a-zA-Zа-яА-ЯёЁ0-9_.-]+$/)
    .withMessage("Имя пользователя содержит недопустимые символы"),
  body("bio").optional({ nullable: true }).isString()
    .withMessage("Описание должно быть строкой").bail()
    .isLength({ max: 500 })
    .withMessage("Описание не должно превышать 500 символов"),
  validate,
  userController.updateProfile
);

router.post("/avatar", auth, uploadAvatar, validateAvatar, userController.uploadAvatar);

module.exports = router;
