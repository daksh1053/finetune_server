const mongoose = require("mongoose");
const Schema = mongoose.Schema;
require("../database");

const filesSchema = new Schema(
  {
    file: { type: String },
    type: {
      type: String,
      enum: [
        "inference",
        "finetuning",
        "both"
      ],
    },
    finetuningTask: { type: Schema.Types.ObjectId, ref: 'finetuning_tasks' },
    inferencetask: { type: Schema.Types.ObjectId, ref: 'finetuning_tasks' },
    bothRequired: { type: Boolean, default: false },
    saveToHf: { type: Boolean, default: false },
    hfUploadRepo: { type: String, default: null },
  },
  { timestamps: true }
);

const files = mongoose.model("finetuning_files", filesSchema);

module.exports = files;
