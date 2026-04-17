const userService = require("../services/user.service");
const User = require("../models/user.model");

class UserController {
  async getAll(req, res) {
    try {
      const users = await userService.getAll(req.query);
      res.json({
        success: true,
        users: users.users,
        pagination: users.pagination
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message,
        code: 'USERS_FETCH_FAILED'
      });
    }
  }

  async getById(req, res) {
    try {
      const user = await userService.getById(req.params.id);
      res.json({
        success: true,
        user
      });
    } catch (error) {
      res.status(404).json({
        success: false,
        message: error.message,
        code: 'USER_NOT_FOUND'
      });
    }
  }

  async getProfile(req, res) {
    try {
      const user = await userService.getById(req.user.id);
      res.json({
        success: true,
        user
      });
    } catch (error) {
      res.status(404).json({
        success: false,
        message: error.message,
        code: 'PROFILE_FETCH_FAILED'
      });
    }
  }

  async updateProfile(req, res) {
    try {
      const user = await userService.update(req.user.id, req.body);
      res.json({
        success: true,
        message: 'Profile updated successfully',
        user
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message,
        code: 'PROFILE_UPDATE_FAILED'
      });
    }
  }

  async update(req, res) {
    try {
      // Only admin can update other users
      if (req.user.role !== 'admin' && req.params.id !== req.user.id) {
        return res.status(403).json({
          success: false,
          message: 'Insufficient permissions',
          code: 'INSUFFICIENT_PERMISSIONS'
        });
      }

      const user = await userService.update(req.params.id, req.body);
      res.json({
        success: true,
        message: 'User updated successfully',
        user
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message,
        code: 'USER_UPDATE_FAILED'
      });
    }
  }

  async deleteById(req, res) {
    try {
      // Only admin can delete users
      if (req.user.role !== 'admin') {
        return res.status(403).json({
          success: false,
          message: 'Insufficient permissions',
          code: 'INSUFFICIENT_PERMISSIONS'
        });
      }

      await userService.delete(req.params.id);
      res.json({
        success: true,
        message: 'User deleted successfully'
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message,
        code: 'USER_DELETION_FAILED'
      });
    }
  }

  async updateStatus(req, res) {
    try {
      const { status } = req.body;
      const user = await userService.updateStatus(req.user.id, status);
      res.json({
        success: true,
        message: 'Status updated successfully',
        user
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message,
        code: 'STATUS_UPDATE_FAILED'
      });
    }
  }

  async searchUsers(req, res) {
    try {
      const users = await userService.search(req.query.q, req.query);
      res.json({
        success: true,
        users: users.users,
        pagination: users.pagination
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message,
        code: 'USER_SEARCH_FAILED'
      });
    }
  }
}

module.exports = new UserController();