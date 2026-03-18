const messageService = require('../services/message.service');

class MessageController {
  async create(req, res) {
    try {
      req.body.sender = req.user.id;
      const message = await messageService.create(req.body);
      // Emit socket event (handled in socket file)
      res.status(201).json({
        message: 'Message sent successfully',
        message
      });
    } catch (error) {
      res.status(400).json({ message: error.message });
    }
  }

  async getConversation(req, res) {
    try {
      const { userId } = req.params;
      const conversation = await messageService.getConversation(req.user.id, userId);
      res.json(conversation);
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  }

  async getGroupMessages(req, res) {
    try {
      const messages = await messageService.getGroupMessages(req.params.groupId, req.query);
      res.json(messages);
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  }

  async getById(req, res) {
    try {
      const message = await messageService.getById(req.params.id);
      res.json(message);
    } catch (error) {
      res.status(404).json({ message: error.message });
    }
  }
}

module.exports = new MessageController();

