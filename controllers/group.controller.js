const groupService = require('../services/group.service');

class GroupController {
  async create(req, res) {
    try {
      req.body.admin = req.user.id;
      const group = await groupService.create(req.body);
      res.status(201).json({
        message: 'Group created successfully',
        group
      });
    } catch (error) {
      res.status(400).json({ message: error.message });
    }
  }

  async getAll(req, res) {
    try {
      const groups = await groupService.getAll({ ...req.query, userId: req.user.id });
      res.json(groups);
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  }

  async getById(req, res) {
    try {
      const group = await groupService.getById(req.params.id, req.user.id);
      res.json(group);
    } catch (error) {
      res.status(403).json({ message: error.message });
    }
  }

  async update(req, res) {
    try {
      const group = await groupService.update(req.params.id, req.body, req.user.id);
      res.json({
        message: 'Group updated successfully',
        group
      });
    } catch (error) {
      res.status(403).json({ message: error.message });
    }
  }

  async deleteById(req, res) {
    try {
      await groupService.delete(req.params.id, req.user.id);
      res.json({ message: 'Group deleted successfully' });
    } catch (error) {
      res.status(403).json({ message: error.message });
    }
  }

  async addMember(req, res) {
    try {
      const group = await groupService.addMember(req.params.id, req.body.userId, req.user.id);
      res.json({
        message: 'Member added successfully',
        group
      });
    } catch (error) {
      res.status(403).json({ message: error.message });
    }
  }
}

module.exports = new GroupController();

