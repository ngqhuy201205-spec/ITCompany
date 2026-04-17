const messageService = require('../services/message.service');

class MessageController {
  async create(req, res) {
    try {
      req.body.senderId = req.user.id;
      const message = await messageService.create(req.body);
      // Emit socket event (handled in socket file)
      res.status(201).json({
        success: true,
        message: 'Message sent successfully',
        message
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message,
        code: 'MESSAGE_SEND_FAILED'
      });
    }
  }

  async getAll(req, res) {
    try {
      const messages = await messageService.getAll(req.user.id, req.query);
      res.json({
        success: true,
        messages: messages.messages,
        pagination: messages.pagination
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message,
        code: 'MESSAGES_FETCH_FAILED'
      });
    }
  }

  async getConversation(req, res) {
    try {
      const { userId } = req.params;
      const conversation = await messageService.getConversation(req.user.id, userId, req.query);
      res.json({
        success: true,
        conversation: conversation.messages,
        pagination: conversation.pagination
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message,
        code: 'CONVERSATION_FETCH_FAILED'
      });
    }
  }

  async getGroupMessages(req, res) {
    try {
      const messages = await messageService.getGroupMessages(req.params.groupId, req.query);
      res.json({
        success: true,
        messages: messages.messages,
        pagination: messages.pagination
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message,
        code: 'GROUP_MESSAGES_FETCH_FAILED'
      });
    }
  }

  async getById(req, res) {
    try {
      const message = await messageService.getById(req.params.id, req.user.id);
      res.json({
        success: true,
        message
      });
    } catch (error) {
      res.status(404).json({
        success: false,
        message: error.message,
        code: 'MESSAGE_NOT_FOUND'
      });
    }
  }

  async update(req, res) {
    try {
      const message = await messageService.update(req.params.id, req.body, req.user.id);
      res.json({
        success: true,
        message: 'Message updated successfully',
        message
      });
    } catch (error) {
      res.status(403).json({
        success: false,
        message: error.message,
        code: 'MESSAGE_UPDATE_FAILED'
      });
    }
  }

  async deleteById(req, res) {
    try {
      await messageService.delete(req.params.id, req.user.id);
      res.json({
        success: true,
        message: 'Message deleted successfully'
      });
    } catch (error) {
      res.status(403).json({
        success: false,
        message: error.message,
        code: 'MESSAGE_DELETION_FAILED'
      });
    }
  }

  async markAsRead(req, res) {
    try {
      await messageService.markAsRead(req.params.id, req.user.id);
      res.json({
        success: true,
        message: 'Message marked as read'
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message,
        code: 'MESSAGE_READ_FAILED'
      });
    }
  }
}

module.exports = new MessageController();

