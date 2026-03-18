const mongoose = require('mongoose');

const reactionSchema = new mongoose.Schema({
  post: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Post',
    required: false
  },
  comment: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Comment',
    required: false
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  type: {
    type: String,
    enum: ['like', 'love', 'laugh', 'wow', 'sad'],
    required: true
  }
}, { timestamps: true });

reactionSchema.index({ post: 1, user: 1 }, { unique: true });
reactionSchema.index({ comment: 1, user: 1 }, { unique: true });

module.exports = mongoose.model('Reaction', reactionSchema);

