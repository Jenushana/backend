const { Op } = require("sequelize");
const { Notification } = require("../models");

// Get notifications for current user (or role/global)
exports.getMyNotifications = async (req, res) => {
  try {
    const userId = req.userId;
    const role = req.role;

    const limit = parseInt(req.query.limit || "15", 10);
    const page = parseInt(req.query.page || "1", 10);
    const offset = (page - 1) * limit;

    const where = {
      isActive: true,
      [Op.or]: [
        { userId },
        { userId: null, targetRole: role },
        { userId: null, targetRole: null },
      ],
    };

    const { rows, count } = await Notification.findAndCountAll({
      where,
      order: [["createdAt", "DESC"]],
      limit,
      offset,
    });

    res.json({
      items: rows,
      total: count,
      page,
      limit,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Mark a single notification as read
exports.markAsRead = async (req, res) => {
  try {
    const id = req.params.id;
    const userId = req.userId;

    const notification = await Notification.findByPk(id);

    if (!notification || !notification.isActive) {
      return res.status(404).json({ message: "Notification not found" });
    }

    // Only allow if belongs to user or global/role-based
    if (
      notification.userId &&
      notification.userId !== userId
    ) {
      return res.status(403).json({ message: "Not allowed to update this notification" });
    }

    await notification.update({ isRead: true });

    res.json(notification);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Mark all notifications for current user as read
exports.markAllAsRead = async (req, res) => {
  try {
    const userId = req.userId;
    const role = req.role;

    const where = {
      isActive: true,
      isRead: false,
      [Op.or]: [
        { userId },
        { userId: null, targetRole: role },
        { userId: null, targetRole: null },
      ],
    };

    await Notification.update(
      { isRead: true },
      { where }
    );

    res.json({ message: "All notifications marked as read" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Create a notification (for future use in admin tools)
exports.createNotification = async (req, res) => {
  try {
    const { userId, targetRole, title, message, type, entityType, entityId } = req.body;

    if (!title) {
      return res.status(400).json({ message: "Title is required" });
    }

    const notification = await Notification.create({
      userId: userId || null,
      targetRole: targetRole || null,
      title,
      message: message || null,
      type: type || null,
      entityType: entityType || null,
      entityId: entityId || null,
    });

    res.status(201).json(notification);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

