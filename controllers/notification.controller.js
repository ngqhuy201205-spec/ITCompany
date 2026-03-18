const notificationService = require('../services/notification.service');

class NotificationController {
  async create(req, res) {
    try {
      req.body.user = req.body.user || req.user.id;
      const notification = await notificationService.create(req.body);
      res.status(201).json({
        message: 'Notification created',
        notification
      });
    } catch (error) {
      res.status(400).json({ message: error.message });
    }
  }

  async getAll(req, res) {
    try {
      const notifications = await notificationService.getByUser(req.user.id, req.query);
      res.json(notifications);
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  }

  async markAsRead(req, res) {
    try {
      const notification = await notificationService.markAsRead(req.params.id, req.user.id);
      res.json({
        message: 'Notification marked as read',
        notification
      });
    } catch (error) {
      res.status(404).json({ message: error.message });
    }
  }

  async markAllRead(req, res) {
    try {
      const result = await notificationService.markAllRead(req.user.id);
      res.json({
        message: 'All notifications marked as read',
        modifiedCount: result.modifiedCount
      });
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  }
}

module.exports = new NotificationController();

