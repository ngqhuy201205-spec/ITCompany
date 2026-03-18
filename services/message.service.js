const Message = require('../models/message.model');

class MessageService {
  async create(data) {
    const message = new Message(data);
    await message.save();
    await message.populate('sender receiver group', 'name avatar');
    return message;
  }

  async getConversation(userId1, userId2) {
    return await Message.find({
      $or: [
        { sender: userId1, receiver: userId2 },
        { sender: userId2, receiver: userId1 }
      ]
    })
      .sort({ createdAt: 1 })
      .populate('sender receiver group', 'name avatar')
      .lean();
  }

  async getGroupMessages(groupId, query = {}) {
    const page = parseInt(query.page) || 1;
    const limit = parseInt(query.limit) || 50;
    const skip = (page - 1) * limit;

    const messages = await Message.find({ group: groupId })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('sender', 'name avatar')
      .populate('group', 'name')
      .lean();

    const total = await Message.countDocuments({ group: groupId });

    return {
      messages,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    };
  }

  async getById(id) {
    const message = await Message.findById(id)
      .populate('sender receiver group', 'name avatar');
    if (!message) throw new Error('Message not found');
    return message;
  }
}

module.exports = new MessageService();

