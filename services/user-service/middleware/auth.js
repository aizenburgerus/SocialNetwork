const { verifyAccessToken } = require("../config/jwt");

function optionalAuth(req, res, next) {
  const header = req.headers.authorization || "";
  const match = header.match(/^Bearer\\s+(.+)$/i);
  if (!match) return next();

  try {
    const payload = verifyAccessToken(match[1]);
    const id = Number(payload.id);
    if (Number.isSafeInteger(id) && id > 0) req.user = { ...payload, id };
    return next();
  } catch {
    return res.status(401).json({ message: "Недействительный токен" });
  }
}

function auth(req, res, next) {
  const header = req.headers.authorization || "";
  const match = header.match(/^Bearer\\s+(.+)$/i);
  if (!match) return res.status(401).json({ message: "Требуется авторизация" });

  try {
    const payload = verifyAccessToken(match[1]);
    const id = Number(payload.id);
    if (!Number.isSafeInteger(id) || id < 1) {
      return res.status(401).json({ message: "Недействительный токен" });
    }
    req.user = { ...payload, id };
    return next();
  } catch {
    return res.status(401).json({ message: "Требуется авторизация" });
  }
}

module.exports = { auth, optionalAuth };
