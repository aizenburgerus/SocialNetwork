const bcrypt = require("bcryptjs");
const authRepository = require("../repositories/auth.repository");
const { publishEvent } = require("../events");
const { signAccessToken } = require("../config/jwt");
async function register({ username, email, password }) {
  const passwordHash = await bcrypt.hash(password, 10);
  const user = await authRepository.createUser({ username: username.trim(), email, passwordHash });
  try {
    await publishEvent("user.registered", {
      userId: user.id, username: user.username, email: user.email, registeredAt: user.created_at
    });
    return { user, eventPublished: true };
  } catch (error) {
    error.code = error.code || "EVENT_PUBLISH_FAILED";
    error.user = user;
    throw error;
  }
}
async function login({ email, password }) {
  const user = await authRepository.findUserByEmail(email);
  if (!user || !(await bcrypt.compare(password, user.password_hash))) return null;
  const token = signAccessToken({ id: user.id, email: user.email });
  return { token, user: { id: user.id, username: user.username, email: user.email } };
}
module.exports = { register, login };
