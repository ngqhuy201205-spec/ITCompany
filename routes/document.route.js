const express = require('express');
const router = express.Router();
const documentController = require('../controllers/document.controller');
const { validate, schemas, commonPatterns } = require('../utils/validation');

router.get('/', documentController.getAll);
router.post('/', documentController.create);
router.get('/:id', validate({ id: commonPatterns.mongoId }, 'params'), documentController.getById);
router.put('/:id', validate({ id: commonPatterns.mongoId }, 'params'), documentController.update);
router.delete('/:id', validate({ id: commonPatterns.mongoId }, 'params'), documentController.deleteById);

module.exports = router;

