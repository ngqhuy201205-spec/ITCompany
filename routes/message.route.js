const express = require('express');
const router = express.Router();
const messageController = require('../controllers/message.controller');

router.post('/', messageController.create);
router.get('/conversation/:userId', messageController.getConversation);
router.get('/group/:groupId', messageController.getGroupMessages);
router.get('/:id', messageController.getById);

module.exports = router;

