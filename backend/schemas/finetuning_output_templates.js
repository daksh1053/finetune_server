const mongoose = require("mongoose");
const { Schema } = mongoose;
require("../database");

const outputTemplateSchema = new Schema(
  {
    name: { type: String, required: true },
    outputTemplate: { type: String, required: true },
    taskTypes: [{ type: Schema.Types.ObjectId, ref: "finetuning_task_types" }],
  },
  { timestamps: true }
);

const OutputTemplate = mongoose.model(
  "finetuning_output_templates",
  outputTemplateSchema
);

module.exports = OutputTemplate;
