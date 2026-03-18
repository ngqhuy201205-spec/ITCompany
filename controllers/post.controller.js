const postService = require('../services/post.service');

class PostController {
  async create(req, res) {
    try {
      req.body.author = req.user.id; // Secure author from auth middleware
      const post = await postService.create(req.body);
      res.status(201).json({
        message: 'Post created successfully',
        post
      });
    } catch (error) {
      res.status(400).json({ message: error.message });
    }
  }

  async getAll(req, res) {
    try {
      const posts = await postService.getAll(req.query);
      res.json(posts);
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  }

  async getById(req, res) {
    try {
      const post = await postService.getById(req.params.id);
      res.json(post);
    } catch (error) {
      res.status(404).json({ message: error.message });
    }
  }

  async update(req, res) {
    try {
      const post = await postService.update(req.params.id, req.body);
      res.json({
        message: 'Post updated successfully',
        post
      });
    } catch (error) {
      res.status(400).json({ message: error.message });
    }
  }

  async deleteById(req, res) {
    try {
      await postService.delete(req.params.id);
      res.json({ message: 'Post deleted successfully' });
    } catch (error) {
      res.status(404).json({ message: error.message });
    }
  }
}

module.exports = new PostController();

