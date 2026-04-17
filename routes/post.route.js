const express = require('express');
const router = express.Router();
const postController = require('../controllers/post.controller');
const { validate, schemas, commonPatterns } = require('../utils/validation');

// Apply pagination validation to GET routes
router.get('/', validate(schemas.pagination, 'query'), postController.getAll);
router.post('/', validate(schemas.createPost), postController.create);
router.get('/:id', validate({ id: commonPatterns.mongoId }, 'params'), postController.getById);
router.put('/:id', validate({ id: commonPatterns.mongoId }, 'params'), validate(schemas.updatePost), postController.update);
router.delete('/:id', validate({ id: commonPatterns.mongoId }, 'params'), postController.deleteById);

module.exports = router;

