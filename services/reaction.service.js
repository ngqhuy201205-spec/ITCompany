const Reaction = require('../models/reaction.model');

class ReactionService {
  async toggle(postId, commentId, type) {
    const targetId = postId || commentId;
    const targetType = postId ? 'post' : 'comment';
    
    const userId = this.userId; // Will be set from controller req.user
    
    const existing = await Reaction.findOne({ [targetType]: targetId, user: userId });
    
    if (existing) {
      if (existing.type === type) {
        await Reaction.findByIdAndDelete(existing._id);
        return { action: 'removed', reaction: null };
      } else {
        existing.type = type;
        await existing.save();
        await existing.populate('user', 'name avatar');
        return { action: 'updated', reaction: existing };
      }
    } 
    
    const reaction = new Reaction({
      [targetType]: targetId,
      user: userId,
      type
    });
    await reaction.save();
    await reaction.populate('user', 'name avatar');
    return { action: 'added', reaction };
  }

  async getByTarget(targetId, targetType) {
    const reactions = await Reaction.find({ [targetType]: targetId })
      .populate('user', 'name avatar')
      .sort({ createdAt: -1 })
      .lean();
    return reactions;
  }

  async getReactionCount(targetId, targetType) {
    const counts = await Reaction.aggregate([
      { $match: { [targetType]: targetId } },
      { $group: { _id: '$type', count: { $sum: 1 } } }
    ]);
    return counts;
  }
}

module.exports = new ReactionService();

