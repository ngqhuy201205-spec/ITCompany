const documentService = require('../services/document.service');

class DocumentController {
  async create(req, res) {
    try {
      req.body.owner = req.user.id;
      const document = await documentService.create(req.body);
      res.status(201).json({
        success: true,
        message: 'Document uploaded successfully',
        document
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message,
        code: 'DOCUMENT_UPLOAD_FAILED'
      });
    }
  }

  async getAll(req, res) {
    try {
      const result = await documentService.getAll({ ...req.query, owner: req.user.id });
      res.json({
        success: true,
        documents: result.documents,
        pagination: result.pagination
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message,
        code: 'DOCUMENTS_FETCH_FAILED'
      });
    }
  }

  async getById(req, res) {
    try {
      const document = await documentService.getById(req.params.id);
      res.json({
        success: true,
        document
      });
    } catch (error) {
      res.status(404).json({
        success: false,
        message: error.message,
        code: 'DOCUMENT_NOT_FOUND'
      });
    }
  }

  async update(req, res) {
    try {
      const document = await documentService.update(req.params.id, req.body);
      res.json({
        success: true,
        message: 'Document updated',
        document
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message,
        code: 'DOCUMENT_UPDATE_FAILED'
      });
    }
  }

  async deleteById(req, res) {
    try {
      await documentService.delete(req.params.id, req.user.id);
      res.json({
        success: true,
        message: 'Document deleted successfully'
      });
    } catch (error) {
      res.status(404).json({
        success: false,
        message: error.message,
        code: 'DOCUMENT_DELETE_FAILED'
      });
    }
  }
}

module.exports = new DocumentController();

