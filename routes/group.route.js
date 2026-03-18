const express = require('express');
const router = express.Router();
const groupController = require('../controllers/group.controller');

router.get('/', groupController.getAll);
router.post('/', groupController.create);
router.get('/:id', groupController.getById);
router.put('/:id', groupController.update);
router.delete('/:id', groupController.deleteById);
router.put('/:id/members', groupController.addMember);

module.exports = router;

