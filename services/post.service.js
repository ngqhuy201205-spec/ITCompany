const Post = require('../models/post.model');
const Group = require('../models/group.model');

class PostService {
  async create(data) {
    const post = new Post(data);
    await post.save();
    await post.populate('author', 'name avatar');
    await post.populate('group', 'name');
    return post;
  }

  async getAll(query = {}) {
    const page = parseInt(query.page) || 1;
    const limit = parseInt(query.limit) || 10;
    const skip = (page - 1) * limit;
    const filter = {};
    
    if (query.group) filter.group = query.group;
    if (query.search) filter.content = { $regex: query.search, $options: 'i' };

    const posts = await Post.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('author', 'name avatar role department')
      .populate('group', 'name')
      .lean();

    const total = await Post.countDocuments(filter);

    return {
      posts,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    };
  }

  async getById(id) {
    const post = await Post.findById(id)
      .populate('author', 'name avatar role department')
      .populate('group', 'name')
      .lean();
    
    if (!post) throw new Error('Post not found');
    
    return post;
  }

  async update(id, data) {
    const post = await Post.findByIdAndUpdate(id, data, { new: true, runValidators: true })
      .populate('author', 'name avatar')
      .populate('group', 'name');
    
    if (!post) throw new Error('Post not found');
    
    return post;
  }

  async delete(id) {
    const post = await Post.findByIdAndDelete(id);
    if (!post) throw new Error('Post not found');
    return post;
  }
}

module.exports = new PostService();

