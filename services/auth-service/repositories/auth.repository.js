const pool = require("../db");
async function createUser({ username, email, passwordHash }) {
  const result = await pool.query(
    `INSERT INTO auth_users (username, email, password_hash) VALUES ($1, $2, $3)
     RETURNING id, username, email, created_at`,
    [username, email, passwordHash]
  );
  return result.rows[0];
}
async function findUserByEmail(email) {
  const result = await pool.query(
    `SELECT id, username, email, password_hash FROM auth_users WHERE email = $1`,
    [email]
  );
  return result.rows[0] || null;
}
module.exports = { createUser, findUserByEmail };
