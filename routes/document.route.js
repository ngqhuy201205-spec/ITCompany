const express = require('express');
const router = express.Router();
const documentController = require('../controllers/document.controller');

router.get('/', documentController.getAll);
router.post('/', documentController.create);
router.get('/:id', documentController.getById);
router.put('/:id', documentController.update);
router.delete('/:id', documentController.deleteById);

module.exports = router;

