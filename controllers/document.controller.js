const documentService = require('../services/document.service');

class DocumentController {
  async create(req, res) {
    try {
      req.body.owner = req.user.id;
      const document = await documentService.create(req.body);
      res.status(201).json({
        message: 'Document uploaded successfully',
        document
      });
    } catch (error) {
      res.status(400).json({ message: error.message });
    }
  }

  async getAll(req, res) {
    try {
      const documents = await documentService.getAll({ ...req.query, owner: req.user.id });
      res.json(documents);
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  }

  async getById(req, res) {
    try {
      const document = await documentService.getById(req.params.id);
      res.json(document);
    } catch (error) {
      res.status(404).json({ message: error.message });
    }
  }

  async update(req, res) {
    try {
      const document = await documentService.update(req.params.id, req.body);
      res.json({
        message: 'Document updated',
        document
      });
    } catch (error) {
      res.status(400).json({ message: error.message });
    }
  }

  async deleteById(req, res) {
    try {
      await documentService.delete(req.params.id, req.user.id);
      res.json({ message: 'Document deleted successfully' });
    } catch (error) {
      res.status(404).json({ message: error.message });
    }
  }
}

module.exports = new DocumentController();

