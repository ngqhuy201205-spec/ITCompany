const express = require('express');
const router = express.Router();
const groupController = require('../controllers/group.controller');
const { validate, schemas, commonPatterns } = require('../utils/validation');

// Apply pagination validation to GET routes
router.get('/', validate(schemas.pagination, 'query'), groupController.getAll);
router.post('/', validate(schemas.createGroup), groupController.create);
router.get('/:id', validate({ id: commonPatterns.mongoId }, 'params'), groupController.getById);
router.put('/:id', validate({ id: commonPatterns.mongoId }, 'params'), validate(schemas.updateGroup), groupController.update);
router.delete('/:id', validate({ id: commonPatterns.mongoId }, 'params'), groupController.deleteById);

// Group member management
router.post('/:id/members', validate({ id: commonPatterns.mongoId }, 'params'), validate({ userId: commonPatterns.mongoId }), groupController.addMember);
router.delete('/:id/members', validate({ id: commonPatterns.mongoId }, 'params'), validate({ userId: commonPatterns.mongoId }), groupController.removeMember);
router.post('/:id/join', validate({ id: commonPatterns.mongoId }, 'params'), groupController.joinGroup);
router.post('/:id/leave', validate({ id: commonPatterns.mongoId }, 'params'), groupController.leaveGroup);

module.exports = router;
