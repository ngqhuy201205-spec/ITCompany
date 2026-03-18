const Notification = require('../models/notification.model');

class NotificationService {
  async create(data) {
    const notification = new Notification(data);
    await notification.save();
    await notification.populate('user', 'name');
    return notification;
  }

  async getByUser(userId, query = {}) {
    const page = parseInt(query.page) || 1;
    const limit = parseInt(query.limit) || 20;
    const skip = (page - 1) * limit;
    const filter = { user: userId };
    
    if (query.read !== undefined) filter.read = query.read === 'true';

    const notifications = await Notification.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('relatedPost relatedGroup user', 'title content name')
      .lean();

    const unreadCount = await Notification.countDocuments({ user: userId, read: false });
    const total = await Notification.countDocuments({ user: userId });

    return {
      notifications,
      unreadCount,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    };
  }

  async markAsRead(id, userId) {
    const notification = await Notification.findOneAndUpdate(
      { _id: id, user: userId },
      { read: true },
      { new: true }
    );
    if (!notification) throw new Error('Notification not found');
    return notification;
  }

  async markAllRead(userId) {
    const result = await Notification.updateMany(
      { user: userId, read: false },
      { read: true }
    );
    return result;
  }
}

module.exports = new NotificationService();

