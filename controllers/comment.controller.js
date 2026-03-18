const commentService = require('../services/comment.service');

class CommentController {
  async create(req, res) {
    try {
      req.body.author = req.user.id;
      const comment = await commentService.create(req.body);
      res.status(201).json({
        message: 'Comment created successfully',
        comment
      });
    } catch (error) {
      res.status(400).json({ message: error.message });
    }
  }

  async getAll(req, res) {
    try {
      const comments = await commentService.getAll(req.query);
      res.json(comments);
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  }

  async getById(req, res) {
    try {
      const comment = await commentService.getById(req.params.id);
      res.json(comment);
    } catch (error) {
      res.status(404).json({ message: error.message });
    }
  }

  async update(req, res) {
    try {
      const comment = await commentService.update(req.params.id, req.body);
      res.json({
        message: 'Comment updated successfully',
        comment
      });
    } catch (error) {
      res.status(400).json({ message: error.message });
    }
  }

  async deleteById(req, res) {
    try {
      await commentService.delete(req.params.id);
      res.json({ message: 'Comment deleted successfully' });
    } catch (error) {
      res.status(404).json({ message: error.message });
    }
  }
}

module.exports = new CommentController();

