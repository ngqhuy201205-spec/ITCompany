const express = require('express');
const router = express.Router();
const userController = require('../controllers/user.controller');
const { validate, schemas, commonPatterns } = require('../utils/validation');

// Apply pagination validation to GET routes
router.get('/', validate(schemas.pagination, 'query'), userController.getAll);
router.get('/search', validate(schemas.pagination, 'query'), userController.searchUsers);
router.get('/profile', userController.getProfile);
router.put('/profile', validate(schemas.updateProfile), userController.updateProfile);
router.get('/:id', validate({ id: commonPatterns.mongoId }, 'params'), userController.getById);
router.put('/:id', validate({ id: commonPatterns.mongoId }, 'params'), validate(schemas.updateProfile), userController.update);
router.delete('/:id', validate({ id: commonPatterns.mongoId }, 'params'), userController.deleteById);
router.put('/status', validate({ userId: commonPatterns.mongoId }), userController.updateStatus);

module.exports = router;