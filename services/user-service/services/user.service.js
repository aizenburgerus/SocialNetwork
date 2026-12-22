const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const userRepository = require("../repositories/user.repository");

const UPLOAD_DIR = path.join(__dirname, "..", "uploads");
const AVATAR_EXTENSIONS = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp"
};

async function searchProfiles(term = "") {
  return userRepository.searchProfiles(term);
}

async function getCurrentProfile(userId) {
  return userRepository.findCurrentProfile(userId);
}

async function getProfile(profileId, viewerId = 0) {
  return userRepository.findProfileById(profileId, viewerId);
}

async function followUser(followerId, targetId) {
  if (followerId === targetId) {
    const error = new Error("Нельзя подписаться на самого себя");
    error.status = 400;
    throw error;
  }
  if (!(await userRepository.profileExists(targetId))) {
    const error = new Error("Пользователь не найден");
    error.status = 404;
    throw error;
  }
  await userRepository.followUser(followerId, targetId);
}

async function unfollowUser(followerId, targetId) {
  await userRepository.unfollowUser(followerId, targetId);
}

async function updateProfile(userId, body) {
  const hasBio = Object.prototype.hasOwnProperty.call(body, "bio");
  return userRepository.updateProfile(userId, {
    username: body.username,
    hasBio,
    bio: body.bio
  });
}

async function saveAvatar(userId, file) {
  const filename = `${crypto.randomUUID()}${AVATAR_EXTENSIONS[file.mimetype]}`;
  const destination = path.join(UPLOAD_DIR, filename);
  await fs.promises.writeFile(destination, file.buffer, { flag: "wx" });

  const avatarUrl = `/uploads/${filename}`;
  try {
    const profile = await userRepository.updateAvatar(userId, avatarUrl);
    if (!profile) {
      await fs.promises.unlink(destination).catch(() => {});
      return null;
    }
    return { avatarUrl, profile };
  } catch (error) {
    await fs.promises.unlink(destination).catch(() => {});
    throw error;
  }
}

module.exports = {
  searchProfiles,
  getCurrentProfile,
  getProfile,
  followUser,
  unfollowUser,
  updateProfile,
  saveAvatar
};
