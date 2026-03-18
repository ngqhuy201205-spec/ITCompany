const express = require('express');
const router = express.Router();
const reactionController = require('../controllers/reaction.controller');

router.post('/toggle', reactionController.toggle);
router.get('/post/:id', reactionController.getByPost);
router.get('/comment/:id', reactionController.getByComment);
router.get('/:id/counts', reactionController.getCounts);

module.exports = router;

