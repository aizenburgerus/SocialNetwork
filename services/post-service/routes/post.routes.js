const express = require("express");
const { body, param } = require("express-validator");
const auth = require("../middleware/auth");
const validate = require("../middleware/validate");
const controller = require("../controllers/post.controller");

const router = express.Router();

const validPostId = param("id")
  .isInt({ min: 1 })
  .withMessage("ID публикации должен быть положительным целым числом");

router.get("/posts", controller.getPosts);

router.post(
  "/posts",
  auth,
  body("content")
    .isString().withMessage("Текст публикации должен быть строкой").bail()
    .trim().isLength({ min: 1, max: 5000 })
    .withMessage("Текст публикации должен содержать от 1 до 5000 символов"),
  body("image").optional({ nullable: true })
    .isString().withMessage("Поле image должно быть строкой").bail()
    .isLength({ max: 2048 }).withMessage("Ссылка на изображение слишком длинная"),
  validate,
  controller.createPost
);

router.delete("/posts/:id", auth, validPostId, validate, controller.deletePost);

router.post("/posts/:id/like", auth, validPostId, validate, controller.toggleLike);

router.post(
  "/posts/:id/comments",
  auth,
  validPostId,
  body("content")
    .isString().withMessage("Комментарий должен быть строкой").bail()
    .trim().isLength({ min: 1, max: 2000 })
    .withMessage("Комментарий должен содержать от 1 до 2000 символов"),
  validate,
  controller.createComment
);

router.get("/posts/:id/comments", validPostId, validate, controller.getComments);

router.delete(
  "/comments/:id",
  auth,
  param("id").isInt({ min: 1 })
    .withMessage("ID комментария должен быть положительным целым числом"),
  validate,
  controller.deleteComment
);

module.exports = router;
