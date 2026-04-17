const groupService = require('../services/group.service');

class GroupController {
  async create(req, res) {
    try {
      req.body.createdBy = req.user.id;
      const group = await groupService.create(req.body);
      res.status(201).json({
        success: true,
        message: 'Group created successfully',
        group
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message,
        code: 'GROUP_CREATION_FAILED'
      });
    }
  }

  async getAll(req, res) {
    try {
      const groups = await groupService.getAll({ ...req.query, userId: req.user.id });
      res.json({
        success: true,
        groups: groups.groups,
        pagination: groups.pagination
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message,
        code: 'GROUPS_FETCH_FAILED'
      });
    }
  }

  async getById(req, res) {
    try {
      const group = await groupService.getById(req.params.id, req.user.id);
      res.json({
        success: true,
        group
      });
    } catch (error) {
      res.status(404).json({
        success: false,
        message: error.message,
        code: 'GROUP_NOT_FOUND'
      });
    }
  }

  async update(req, res) {
    try {
      const group = await groupService.update(req.params.id, req.body, req.user.id);
      res.json({
        success: true,
        message: 'Group updated successfully',
        group
      });
    } catch (error) {
      res.status(403).json({
        success: false,
        message: error.message,
        code: 'GROUP_UPDATE_FAILED'
      });
    }
  }

  async deleteById(req, res) {
    try {
      await groupService.delete(req.params.id, req.user.id);
      res.json({
        success: true,
        message: 'Group deleted successfully'
      });
    } catch (error) {
      res.status(403).json({
        success: false,
        message: error.message,
        code: 'GROUP_DELETION_FAILED'
      });
    }
  }

  async addMember(req, res) {
    try {
      const group = await groupService.addMember(req.params.id, req.body.userId, req.user.id);
      res.json({
        success: true,
        message: 'Member added successfully',
        group
      });
    } catch (error) {
      res.status(403).json({
        success: false,
        message: error.message,
        code: 'MEMBER_ADD_FAILED'
      });
    }
  }

  async removeMember(req, res) {
    try {
      const group = await groupService.removeMember(req.params.id, req.body.userId, req.user.id);
      res.json({
        success: true,
        message: 'Member removed successfully',
        group
      });
    } catch (error) {
      res.status(403).json({
        success: false,
        message: error.message,
        code: 'MEMBER_REMOVAL_FAILED'
      });
    }
  }

  async joinGroup(req, res) {
    try {
      const group = await groupService.joinGroup(req.params.id, req.user.id);
      res.json({
        success: true,
        message: 'Joined group successfully',
        group
      });
    } catch (error) {
      res.status(403).json({
        success: false,
        message: error.message,
        code: 'GROUP_JOIN_FAILED'
      });
    }
  }

  async leaveGroup(req, res) {
    try {
      const group = await groupService.leaveGroup(req.params.id, req.user.id);
      res.json({
        success: true,
        message: 'Left group successfully',
        group
      });
    } catch (error) {
      res.status(403).json({
        success: false,
        message: error.message,
        code: 'GROUP_LEAVE_FAILED'
      });
    }
  }
}

module.exports = new GroupController();

