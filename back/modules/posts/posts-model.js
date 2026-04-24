const { Schema, model } = require("mongoose");

const postsSchema = new Schema(
  {
    folderName: { type: String, required: true },
    description: { type: String, default: "" },
    filePath: { type: String, default: null },
    fileName: { type: String, default: null },
    mimeType: { type: String, default: null },
    size: { type: Number, default: null },
    posted: {type: Boolean, default: false},
  },
  { timestamps: true }
);

module.exports = model("Posts", postsSchema);