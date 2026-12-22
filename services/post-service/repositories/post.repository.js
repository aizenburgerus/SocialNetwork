const pool = require("../db");

async function getHealth() {
  await pool.query("SELECT 1");
}

async function findAll() {
  const result = await pool.query(
    "SELECT p.*, (SELECT COUNT(*) FROM likes l WHERE l.post_id = p.id) AS likes_count FROM posts p ORDER BY p.created_at DESC"
  );
  return result.rows;
}

async function create(userId, content, image) {
  const result = await pool.query(
    "INSERT INTO posts(user_id, content, image) VALUES($1, $2, $3) RETURNING *",
    [userId, content, image || null]
  );
  return result.rows[0];
}

async function deleteOwned(postId, userId) {
  const result = await pool.query(
    "DELETE FROM posts WHERE id = $1 AND user_id = $2 RETURNING id",
    [postId, userId]
  );
  return result.rows[0] || null;
}

async function findById(postId) {
  const result = await pool.query("SELECT id FROM posts WHERE id = $1", [postId]);
  return result.rows[0] || null;
}

async function findLike(userId, postId) {
  const result = await pool.query(
    "SELECT id FROM likes WHERE user_id = $1 AND post_id = $2",
    [userId, postId]
  );
  return result.rows[0] || null;
}

async function deleteLike(likeId) {
  await pool.query("DELETE FROM likes WHERE id = $1", [likeId]);
}

async function createLike(userId, postId) {
  await pool.query("INSERT INTO likes(user_id, post_id) VALUES($1, $2)", [userId, postId]);
}

async function createComment(postId, userId, content) {
  const result = await pool.query(
    "INSERT INTO comments(post_id, user_id, content) VALUES($1, $2, $3) RETURNING *",
    [postId, userId, content]
  );
  return result.rows[0];
}

async function findComments(postId) {
  const result = await pool.query(
    "SELECT * FROM comments WHERE post_id = $1 ORDER BY created_at",
    [postId]
  );
  return result.rows;
}

async function deleteOwnedComment(commentId, userId) {
  const result = await pool.query(
    "DELETE FROM comments WHERE id = $1 AND user_id = $2 RETURNING id",
    [commentId, userId]
  );
  return result.rows[0] || null;
}

module.exports = {
  getHealth, findAll, create, deleteOwned, findById, findLike,
  deleteLike, createLike, createComment, findComments, deleteOwnedComment
};
