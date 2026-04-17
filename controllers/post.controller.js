const postService = require('../services/post.service');

class PostController {
  async create(req, res) {
    try {
      req.body.author = req.user.id;
      const post = await postService.create(req.body);
      res.status(201).json({
        success: true,
        message: 'Post created successfully',
        post
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message,
        code: 'POST_CREATE_FAILED'
      });
    }
  }

  async getAll(req, res) {
    try {
      const result = await postService.getAll(req.query);
      res.json({
        success: true,
        posts: result.posts,
        pagination: result.pagination
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message,
        code: 'POSTS_FETCH_FAILED'
      });
    }
  }

  async getById(req, res) {
    try {
      const post = await postService.getById(req.params.id);
      res.json({
        success: true,
        post
      });
    } catch (error) {
      res.status(404).json({
        success: false,
        message: error.message,
        code: 'POST_NOT_FOUND'
      });
    }
  }

  async update(req, res) {
    try {
      const post = await postService.update(req.params.id, req.body);
      res.json({
        success: true,
        message: 'Post updated successfully',
        post
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message,
        code: 'POST_UPDATE_FAILED'
      });
    }
  }

  async deleteById(req, res) {
    try {
      await postService.delete(req.params.id);
      res.json({
        success: true,
        message: 'Post deleted successfully'
      });
    } catch (error) {
      res.status(404).json({
        success: false,
        message: error.message,
        code: 'POST_DELETE_FAILED'
      });
    }
  }
}

module.exports = new PostController();

