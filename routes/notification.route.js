const express = require('express');
const router = express.Router();
const notificationController = require('../controllers/notification.controller');

router.get('/', notificationController.getAll);
router.post('/', notificationController.create);
router.put('/:id/read', notificationController.markAsRead);
router.put('/read-all', notificationController.markAllRead);

module.exports = router;

