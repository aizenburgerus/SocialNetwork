const express = require("express");
const { body, param } = require("express-validator");
const auth = require("../middleware/auth");
const validate = require("../middleware/validate");
const controller = require("../controllers/messaging.controller");

const router = express.Router();

router.post(
  "/dialog/:userId",
  auth,
  param("userId")
    .isInt({ min: 1 })
    .withMessage("ID собеседника должен быть положительным целым числом"),
  validate,
  controller.createOrGetDialog
);

router.get(
  "/:dialogId",
  auth,
  param("dialogId")
    .isInt({ min: 1 })
    .withMessage("ID диалога должен быть положительным целым числом"),
  validate,
  controller.getMessages
);

router.post(
  "/:dialogId",
  auth,
  param("dialogId")
    .isInt({ min: 1 })
    .withMessage("ID диалога должен быть положительным целым числом"),
  body("content")
    .isString()
    .withMessage("Сообщение должно быть строкой")
    .bail()
    .trim()
    .isLength({ min: 1, max: 4000 })
    .withMessage("Сообщение должно содержать от 1 до 4000 символов"),
  validate,
  controller.sendMessage
);

module.exports = router;
