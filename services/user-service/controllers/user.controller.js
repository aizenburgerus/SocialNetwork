const userService = require("../services/user.service");

async function searchProfiles(req, res) {
  try {
    return res.json(await userService.searchProfiles(req.query.q || ""));
  } catch (error) {
    console.error("User search failed:", error);
    return res.status(500).json({ message: "Внутренняя ошибка сервера" });
  }
}

async function getCurrentProfile(req, res) {
  try {
    const profile = await userService.getCurrentProfile(req.user.id);
    if (!profile) return res.status(404).json({ message: "Профиль не найден" });
    return res.json(profile);
  } catch (error) {
    console.error("Current profile lookup failed:", error);
    return res.status(500).json({ message: "Внутренняя ошибка сервера" });
  }
}

async function getProfile(req, res) {
  try {
    const profile = await userService.getProfile(Number(req.params.id), req.user?.id || 0);
    if (!profile) return res.status(404).json({ message: "Пользователь не найден" });
    return res.json(profile);
  } catch (error) {
    console.error("Public profile lookup failed:", error);
    return res.status(500).json({ message: "Внутренняя ошибка сервера" });
  }
}

async function followUser(req, res) {
  try {
    await userService.followUser(req.user.id, Number(req.params.id));
    return res.json({ message: "Подписка оформлена" });
  } catch (error) {
    if (error.status) return res.status(error.status).json({ message: error.message });
    console.error("Follow operation failed:", error);
    return res.status(500).json({ message: "Внутренняя ошибка сервера" });
  }
}

async function unfollowUser(req, res) {
  try {
    await userService.unfollowUser(req.user.id, Number(req.params.id));
    return res.json({ message: "Подписка отменена" });
  } catch (error) {
    console.error("Unfollow operation failed:", error);
    return res.status(500).json({ message: "Внутренняя ошибка сервера" });
  }
}

async function updateProfile(req, res) {
  try {
    const profile = await userService.updateProfile(req.user.id, req.body);
    if (!profile) return res.status(404).json({ message: "Профиль не найден" });
    return res.json(profile);
  } catch (error) {
    if (error.code === "23505") {
      return res.status(409).json({ message: "Имя пользователя уже занято" });
    }
    console.error("Profile update failed:", error);
    return res.status(500).json({ message: "Внутренняя ошибка сервера" });
  }
}

async function uploadAvatar(req, res) {
  try {
    const result = await userService.saveAvatar(req.user.id, req.file);
    if (!result) return res.status(404).json({ message: "Профиль не найден" });
    return res.status(201).json({
      message: "Аватар успешно обновлён",
      avatar: result.avatarUrl,
      profile: result.profile
    });
  } catch (error) {
    console.error("Avatar upload failed:", error);
    return res.status(500).json({ message: "Не удалось сохранить аватар" });
  }
}

module.exports = {
  searchProfiles,
  getCurrentProfile,
  getProfile,
  followUser,
  unfollowUser,
  updateProfile,
  uploadAvatar
};
