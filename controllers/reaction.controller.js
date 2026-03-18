const reactionService = require('../services/reaction.service');

class ReactionController {
  async toggle(req, res) {
    try {
      reactionService.userId = req.user.id;
      const { postId, commentId, type } = req.body;
      if (!postId && !commentId) throw new Error('Post or comment ID required');
      if (!['like', 'love', 'laugh', 'wow', 'sad'].includes(type)) throw new Error('Invalid reaction type');
      
      const result = await reactionService.toggle(postId, commentId, type);
      res.json(result);
    } catch (error) {
      res.status(400).json({ message: error.message });
    }
  }

  async getByPost(req, res) {
    try {
      const reactions = await reactionService.getByTarget(req.params.id, 'post');
      res.json(reactions);
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  }

  async getByComment(req, res) {
    try {
      const reactions = await reactionService.getByTarget(req.params.id, 'comment');
      res.json(reactions);
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  }

  async getCounts(req, res) {
    try {
      const counts = await reactionService.getReactionCount(req.params.id, req.query.targetType || 'post');
      res.json(counts);
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  }
}

module.exports = new ReactionController();

