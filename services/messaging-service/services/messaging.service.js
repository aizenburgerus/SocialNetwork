const repository = require("../repositories/messaging.repository");

async function createOrGetDialog(currentUserId, targetUserId) {
  if (currentUserId === targetUserId) {
    const error = new Error("Нельзя создать диалог с самим собой");
    error.status = 400;
    throw error;
  }

  const firstId = Math.min(currentUserId, targetUserId);
  const secondId = Math.max(currentUserId, targetUserId);
  return repository.findOrCreateDialog(firstId, secondId);
}

async function getDialogMessages(dialogId, userId) {
  const dialog = await repository.findDialogForUser(dialogId, userId);
  if (!dialog) {
    const error = new Error("Диалог не найден или нет доступа");
    error.status = 404;
    throw error;
  }
  return repository.getMessages(dialogId);
}

async function sendMessage(dialogId, userId, content) {
  const dialog = await repository.findDialogForUser(dialogId, userId);
  if (!dialog) {
    const error = new Error("Диалог не найден или нет доступа");
    error.status = 404;
    throw error;
  }
  return repository.createMessage(dialogId, userId, content.trim());
}

module.exports = { createOrGetDialog, getDialogMessages, sendMessage };
