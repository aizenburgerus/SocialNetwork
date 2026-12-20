const multer = require("multer");

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 0 },
  fileFilter(req, file, callback) {
    const allowed = ["image/jpeg", "image/png", "image/webp"];
    if (!allowed.includes(file.mimetype)) {
      return callback(new Error("UNSUPPORTED_AVATAR_TYPE"));
    }
    callback(null, true);
  }
});

function hasValidImageSignature(buffer, mimeType) {
  if (mimeType === "image/jpeg") {
    return buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mimeType === "image/png") {
    return buffer.length >= 8 &&
      buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  }
  if (mimeType === "image/webp") {
    return buffer.length >= 12 &&
      buffer.toString("ascii", 0, 4) === "RIFF" &&
      buffer.toString("ascii", 8, 12) === "WEBP";
  }
  return false;
}

function validateAvatar(req, res, next) {
  if (!req.file) {
    return res.status(400).json({ message: "Необходимо выбрать изображение в поле avatar" });
  }
  if (!hasValidImageSignature(req.file.buffer, req.file.mimetype)) {
    return res.status(415).json({ message: "Содержимое файла не соответствует JPEG, PNG или WebP" });
  }
  next();
}

module.exports = { uploadAvatar: upload.single("avatar"), validateAvatar };
