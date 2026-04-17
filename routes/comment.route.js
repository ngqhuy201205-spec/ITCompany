const express = require('express');
const router = express.Router();
const commentController = require('../controllers/comment.controller');
const { validate, schemas, commonPatterns } = require('../utils/validation');

// Apply pagination validation to GET routes
router.get('/', validate(schemas.pagination, 'query'), commentController.getAll);
router.post('/', validate(schemas.createComment), commentController.create);
router.get('/:id', validate({ userId: commonPatterns.mongoId }, 'params'), commentController.getById);
router.put('/:id', validate({ userId: commonPatterns.mongoId }, 'params'), validate(schemas.updateComment), commentController.update);
router.delete('/:id', validate({ userId: commonPatterns.mongoId }, 'params'), commentController.deleteById);

module.exports = router;
