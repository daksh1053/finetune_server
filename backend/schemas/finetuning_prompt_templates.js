const mongoose = require("mongoose");
const Schema = mongoose.Schema;
require("../database");

const promptTemplateSchema = new Schema(
  {
    _id: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },
    name: {
      type: String,
      required: true,
    },
    promptTemplate: {
      type: String,
      required: function() {
        return !this.useTokenizerDefault;
      }
    },
    inputVariables: {
      type: [String],
    },
    outputVariables: {
      type: [String],
    },
    useTokenizerDefault: {
      type: Boolean,
      default: false,
    },
    loopingVariable: {
      type: String,
    },
    createdBy: {
      type: String,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

const promptTemplate = mongoose.model(
  "finetuning_prompt_templates",
  promptTemplateSchema
);

module.exports = promptTemplate;
