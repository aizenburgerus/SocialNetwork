const pool = require("../db");

async function searchProfiles(term) {
  const result = await pool.query(
    "SELECT user_id AS id, username, avatar, bio FROM profiles WHERE username ILIKE $1 ORDER BY username LIMIT 20",
    [`%${term}%`]
  );
  return result.rows;
}

async function findCurrentProfile(userId) {
  const result = await pool.query(
    "SELECT user_id AS id, username, avatar, bio FROM profiles WHERE user_id = $1",
    [userId]
  );
  return result.rows[0] || null;
}

async function findProfileById(profileId, viewerId) {
  const result = await pool.query(
    `SELECT p.user_id AS id, p.username, p.avatar, p.bio,
      (SELECT COUNT(*) FROM subscriptions WHERE following_id = p.user_id) AS followers,
      (SELECT COUNT(*) FROM subscriptions WHERE follower_id = p.user_id) AS following,
      EXISTS(SELECT 1 FROM subscriptions WHERE follower_id = $2 AND following_id = p.user_id) AS is_following
     FROM profiles p WHERE p.user_id = $1`,
    [profileId, viewerId]
  );
  return result.rows[0] || null;
}

async function profileExists(userId) {
  const result = await pool.query("SELECT 1 FROM profiles WHERE user_id = $1", [userId]);
  return result.rowCount > 0;
}

async function followUser(followerId, followingId) {
  await pool.query(
    "INSERT INTO subscriptions(follower_id, following_id) VALUES($1, $2) ON CONFLICT DO NOTHING",
    [followerId, followingId]
  );
}

async function unfollowUser(followerId, followingId) {
  await pool.query(
    "DELETE FROM subscriptions WHERE follower_id = $1 AND following_id = $2",
    [followerId, followingId]
  );
}

async function updateProfile(userId, { username, hasBio, bio }) {
  const result = await pool.query(
    `UPDATE profiles
     SET username = COALESCE($1, username),
         bio = CASE WHEN $2 THEN $3 ELSE bio END,
         updated_at = NOW()
     WHERE user_id = $4
     RETURNING user_id AS id, username, avatar, bio`,
    [username || null, hasBio, bio ?? null, userId]
  );
  return result.rows[0] || null;
}

async function updateAvatar(userId, avatarUrl) {
  const result = await pool.query(
    "UPDATE profiles SET avatar = $1, updated_at = NOW() WHERE user_id = $2 RETURNING user_id AS id, username, avatar, bio",
    [avatarUrl, userId]
  );
  return result.rows[0] || null;
}

module.exports = {
  searchProfiles,
  findCurrentProfile,
  findProfileById,
  profileExists,
  followUser,
  unfollowUser,
  updateProfile,
  updateAvatar
};
