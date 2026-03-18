const express = require('express');
const router = express.Router();
const commentController = require('../controllers/comment.controller');

router.get('/', commentController.getAll);
router.post('/', commentController.create);
router.get('/:id', commentController.getById);
router.put('/:id', commentController.update);
router.delete('/:id', commentController.deleteById);

module.exports = router;

