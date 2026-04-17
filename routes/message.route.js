const express = require('express');
const router = express.Router();
const messageController = require('../controllers/message.controller');
const { validate, schemas, commonPatterns } = require('../utils/validation');

// Specific routes first (with specific paths)
router.get('/conversation/:userId', validate({ userId: commonPatterns.mongoId }, 'params'), validate(schemas.pagination, 'query'), messageController.getConversation);
router.get('/group/:groupId', validate({ groupId: commonPatterns.mongoId }, 'params'), validate(schemas.pagination, 'query'), messageController.getGroupMessages);

// General routes (with generic parameters)
router.get('/', validate(schemas.pagination, 'query'), messageController.getAll);
router.post('/', validate(schemas.createMessage), messageController.create);
router.get('/:id', validate({ id: commonPatterns.mongoId }, 'params'), messageController.getById);
router.put('/:id', validate({ id: commonPatterns.mongoId }, 'params'), messageController.update);
router.delete('/:id', validate({ id: commonPatterns.mongoId }, 'params'), messageController.deleteById);

// Message actions
router.put('/:id/read', validate({ id: commonPatterns.mongoId }, 'params'), messageController.markAsRead);

module.exports = router;
