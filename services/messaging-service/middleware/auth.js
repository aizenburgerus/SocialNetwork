const { verifyAccessToken } = require("../config/jwt");

module.exports = function auth(req, res, next) {
  try {
    const match = (req.headers.authorization || "").match(/^Bearer\s+(.+)$/i);
    if (!match) return res.status(401).json({ message: "Требуется авторизация" });

    const payload = verifyAccessToken(match[1]);
    const userId = Number(payload.id);
    if (!Number.isSafeInteger(userId) || userId < 1) {
      return res.status(401).json({ message: "Недействительный токен" });
    }

    req.user = { ...payload, id: userId };
    return next();
  } catch {
    return res.status(401).json({ message: "Требуется авторизация" });
  }
};
