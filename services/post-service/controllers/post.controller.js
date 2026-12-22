const service = require("../services/post.service");

function asyncHandler(handler) {
  return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
}

const health = asyncHandler(async (req, res) => {
  try {
    await service.getHealth();
    return res.json({ service: "post-service", status: "ok" });
  } catch (error) {
    console.error("PostService health check failed:", error);
    return res.status(503).json({ service: "post-service", status: "database unavailable" });
  }
});

const getPosts = asyncHandler(async (req, res) => res.json(await service.getPosts()));

const createPost = asyncHandler(async (req, res) => {
  const post = await service.createPost(req.user.id, req.body.content, req.body.image);
  return res.status(201).json(post);
});

const deletePost = asyncHandler(async (req, res) => {
  const deleted = await service.deletePost(Number(req.params.id), req.user.id);
  if (!deleted) return res.status(404).json({ message: "Публикация не найдена или нет доступа" });
  return res.json({ message: "Публикация удалена" });
});

const toggleLike = asyncHandler(async (req, res) => {
  const result = await service.toggleLike(Number(req.params.id), req.user.id);
  if (result.notFound) return res.status(404).json({ message: "Публикация не найдена" });
  return res.json({ liked: result.liked });
});

const createComment = asyncHandler(async (req, res) => {
  const comment = await service.createComment(Number(req.params.id), req.user.id, req.body.content);
  if (!comment) return res.status(404).json({ message: "Публикация не найдена" });
  return res.status(201).json(comment);
});

const getComments = asyncHandler(async (req, res) => {
  return res.json(await service.getComments(Number(req.params.id)));
});

const deleteComment = asyncHandler(async (req, res) => {
  const deleted = await service.deleteComment(Number(req.params.id), req.user.id);
  if (!deleted) return res.status(404).json({ message: "Комментарий не найден или нет доступа" });
  return res.json({ message: "Комментарий удалён" });
});

module.exports = {
  health, getPosts, createPost, deletePost, toggleLike,
  createComment, getComments, deleteComment
};
