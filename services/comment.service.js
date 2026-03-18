const Comment = require('../models/comment.model');

class CommentService {
  async create(data) {
    const comment = new Comment(data);
    await comment.save();
    await comment.populate('author', 'name avatar');
    return comment;
  }

  async getAll(query = {}) {
    const page = parseInt(query.page) || 1;
    const limit = parseInt(query.limit) || 10;
    const skip = (page - 1) * limit;
    const filter = {};
    
    if (query.post) filter.post = query.post;
    if (query.search) filter.content = { $regex: query.search, $options: 'i' };

    const comments = await Comment.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('author', 'name avatar role')
      .populate('post', 'content')
      .lean();

    const total = await Comment.countDocuments(filter);

    return {
      comments,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    };
  }

  async getById(id) {
    const comment = await Comment.findById(id)
      .populate('author', 'name avatar')
      .populate('post', 'content author');
    
    if (!comment) throw new Error('Comment not found');
    
    return comment;
  }

  async update(id, data) {
    const comment = await Comment.findByIdAndUpdate(id, data, { new: true, runValidators: true })
      .populate('author', 'name avatar');
    
    if (!comment) throw new Error('Comment not found');
    
    return comment;
  }

  async delete(id) {
    const comment = await Comment.findByIdAndDelete(id);
    if (!comment) throw new Error('Comment not found');
    return comment;
  }
}

module.exports = new CommentService();

