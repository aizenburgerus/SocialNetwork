const pool = require("../db");

async function findOrCreateDialog(user1Id, user2Id) {
  const result = await pool.query(
    `INSERT INTO dialogs(user1_id, user2_id)
     VALUES($1, $2)
     ON CONFLICT(user1_id, user2_id)
     DO UPDATE SET user1_id = EXCLUDED.user1_id
     RETURNING *`,
    [user1Id, user2Id]
  );
  return result.rows[0];
}

async function findDialogForUser(dialogId, userId) {
  const result = await pool.query(
    "SELECT id FROM dialogs WHERE id = $1 AND (user1_id = $2 OR user2_id = $2)",
    [dialogId, userId]
  );
  return result.rows[0] || null;
}

async function getMessages(dialogId) {
  const result = await pool.query(
    "SELECT * FROM messages WHERE dialog_id = $1 ORDER BY created_at",
    [dialogId]
  );
  return result.rows;
}

async function createMessage(dialogId, senderId, content) {
  const result = await pool.query(
    "INSERT INTO messages(dialog_id, sender_id, message) VALUES($1, $2, $3) RETURNING *",
    [dialogId, senderId, content]
  );
  return result.rows[0];
}

module.exports = {
  findOrCreateDialog,
  findDialogForUser,
  getMessages,
  createMessage
};
