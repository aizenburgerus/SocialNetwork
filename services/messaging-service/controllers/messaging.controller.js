const service = require("../services/messaging.service");

async function createOrGetDialog(req, res, next) {
  try {
    const dialog = await service.createOrGetDialog(req.user.id, Number(req.params.userId));
    return res.json(dialog);
  } catch (error) {
    return next(error);
  }
}

async function getMessages(req, res, next) {
  try {
    const messages = await service.getDialogMessages(Number(req.params.dialogId), req.user.id);
    return res.json(messages);
  } catch (error) {
    return next(error);
  }
}

async function sendMessage(req, res, next) {
  try {
    const message = await service.sendMessage(
      Number(req.params.dialogId),
      req.user.id,
      req.body.content
    );
    return res.status(201).json(message);
  } catch (error) {
    return next(error);
  }
}

module.exports = { createOrGetDialog, getMessages, sendMessage };
