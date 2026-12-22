const repository = require("../repositories/post.repository");

async function getHealth() {
  await repository.getHealth();
}

async function getPosts() {
  return repository.findAll();
}

async function createPost(userId, content, image) {
  return repository.create(userId, content.trim(), image);
}

async function deletePost(postId, userId) {
  const deleted = await repository.deleteOwned(postId, userId);
  return Boolean(deleted);
}

async function toggleLike(postId, userId) {
  const post = await repository.findById(postId);
  if (!post) return { notFound: true };

  const oldLike = await repository.findLike(userId, postId);
  if (oldLike) {
    await repository.deleteLike(oldLike.id);
    return { liked: false };
  }

  await repository.createLike(userId, postId);
  return { liked: true };
}

async function createComment(postId, userId, content) {
  const post = await repository.findById(postId);
  if (!post) return null;
  return repository.createComment(postId, userId, content.trim());
}

async function getComments(postId) {
  return repository.findComments(postId);
}

async function deleteComment(commentId, userId) {
  const deleted = await repository.deleteOwnedComment(commentId, userId);
  return Boolean(deleted);
}

module.exports = {
  getHealth, getPosts, createPost, deletePost, toggleLike,
  createComment, getComments, deleteComment
};
