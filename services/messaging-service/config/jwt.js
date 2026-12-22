const fs = require("fs");

function readKey(pathVariable) {
  const keyPath = process.env[pathVariable];
  if (!keyPath) {
    throw new Error(`${pathVariable} is not configured`);
  }
  return fs.readFileSync(keyPath, "utf8");
}

function signAccessToken(payload) {
  const privateKey = readKey("JWT_PRIVATE_KEY_PATH");
  const jwt = require("jsonwebtoken");
  return jwt.sign(payload, privateKey, {
    algorithm: "RS256",
    expiresIn: "7d",
    issuer: "a-network-auth",
    audience: "a-network-services"
  });
}

function verifyAccessToken(token) {
  const publicKey = readKey("JWT_PUBLIC_KEY_PATH");
  const jwt = require("jsonwebtoken");
  return jwt.verify(token, publicKey, {
    algorithms: ["RS256"],
    issuer: "a-network-auth",
    audience: "a-network-services"
  });
}

module.exports = { signAccessToken, verifyAccessToken };
