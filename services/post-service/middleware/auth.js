const { verifyAccessToken } = require("../config/jwt");

function auth(req, res, next) {
  try {
    const match = (req.headers.authorization || "").match(/^Bearer\s+(.+)$/i);
    if (!match) return res.status(401).json({ message: "Требуется авторизация" });

    req.user = verifyAccessToken(match[1]);
    if (!Number.isSafeInteger(Number(req.user.id)) || Number(req.user.id) < 1) {
      return res.status(401).json({ message: "Недействительный токен" });
    }

    req.user.id = Number(req.user.id);
    return next();
  } catch {
    return res.status(401).json({ message: "Требуется авторизация" });
  }
}

module.exports = auth;
