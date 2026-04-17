const Message = require('../models/message.model');

class MessageService {
  async create(data) {
    const message = new Message({
      sender: data.senderId,
      receiver: data.receiverId,
      group: data.groupId,
      content: data.content,
      type: data.type || 'text',
      fileUrl: data.fileUrl
    });
    await message.save();
    await message.populate('sender receiver group', 'name avatar');
    return message;
  }

  async getAll(userId, query = {}) {
    try {
      const page = parseInt(query.page) || 1;
      const limit = parseInt(query.limit) || 20;
      const skip = (page - 1) * limit;

      const messages = await Message.find({
        $or: [
          { sender: userId },
          { receiver: userId }
        ]
      })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('sender receiver group', 'name avatar')
        .lean();

      const total = await Message.countDocuments({
        $or: [
          { sender: userId },
          { receiver: userId }
        ]
      });

      return {
        messages,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit)
        }
      };
    } catch (error) {
      throw new Error(`Failed to fetch messages: ${error.message}`);
    }
  }

  async getConversation(userId1, userId2, query = {}) {
    const page = parseInt(query.page) || 1;
    const limit = parseInt(query.limit) || 50;
    const skip = (page - 1) * limit;

    const filter = {
      $or: [
        { sender: userId1, receiver: userId2 },
        { sender: userId2, receiver: userId1 }
      ]
    };

    const messages = await Message.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('sender receiver group', 'name avatar')
      .lean();

    const total = await Message.countDocuments(filter);

    return {
      messages: messages.reverse(), // Reverse to show in chronological order
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    };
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
      messages: messages.reverse(),
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    };
  }

  async getById(id, userId) {
    const message = await Message.findById(id)
      .populate('sender receiver group', 'name avatar');
    if (!message) throw new Error('Message not found');
    
    // Authorization check: User must be sender or receiver
    if (message.sender._id.toString() !== userId && 
        (message.receiver && message.receiver._id.toString() !== userId)) {
      throw new Error('Not authorized to view this message');
    }
    
    return message;
  }

  async update(id, data, userId) {
    const message = await Message.findOne({ _id: id, sender: userId });
    if (!message) throw new Error('Message not found or not authorized');
    
    message.content = data.content;
    message.isEdited = true;
    await message.save();
    return message;
  }

  async delete(id, userId) {
    const result = await Message.deleteOne({ _id: id, sender: userId });
    if (result.deletedCount === 0) throw new Error('Message not found or not authorized');
    return true;
  }

  async markAsRead(id, userId) {
    const message = await Message.findOneAndUpdate(
      { _id: id, receiver: userId },
      { isRead: true, readAt: new Date() },
      { new: true }
    );
    if (!message) throw new Error('Message not found or not authorized');
    return message;
  }
}

module.exports = new MessageService();

