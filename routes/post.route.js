const express = require('express');
const router = express.Router();
const postController = require('../controllers/post.controller');

router.get('/', postController.getAll);
router.post('/', postController.create);
router.get('/:id', postController.getById);
router.put('/:id', postController.update);
router.delete('/:id', postController.deleteById);

module.exports = router;

