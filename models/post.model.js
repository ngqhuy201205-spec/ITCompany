const mongoose = require("mongoose");

const postSchema = new mongoose.Schema(
  {
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User"
    },

    content: {
      type: String
    },

    media: [
      {
        type: String
      }
    ],

    group: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Group"
    },

    isPinned: {
      type: Boolean,
      default: false
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Post", postSchema);