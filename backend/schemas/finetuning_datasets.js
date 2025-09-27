const mongoose = require("mongoose");
const Schema = mongoose.Schema;
require("../database");

const DatasetsSchema = new Schema(
  {
    datasetName: { type: Schema.Types.String },
    rawHfNameOrS3Url: { type: Schema.Types.String },
    targetValSelection: { 
      type: Schema.Types.Mixed,
      validate: {
        validator: function(v) {
          if (typeof v === 'number' || (!isNaN(parseFloat(v)) && isFinite(v))) {
            const num = parseFloat(v);
            return num >= 0 && num <= 100;
          }
          // Return true for any string value, including empty strings
          return typeof v === 'string';
        },
        message: 'Must be a number between 0-100 or a string'
      }
    },
    targetTestSelection: {
      type: Schema.Types.Mixed, 
      validate: {
        validator: function(v) {
          if (typeof v === 'number' || (!isNaN(parseFloat(v)) && isFinite(v))) {
            const num = parseFloat(v);
            return num >= 0 && num <= 100;
          }
          // Return true for any string value, including empty strings
          return typeof v === 'string';
        },
        message: 'Must be a number between 0-100 or a string'
      }
    },
    addInputVariables: { type: [String], default: null },
    addOutputVariables: { type: [String], default: null },
    inputColumn: { type: Schema.Types.String, default: null },
    outputColumn: { type: Schema.Types.String, default: null },
    instructionColumn: { type: Schema.Types.String, default: null },
    assistantRoleName: { type: Schema.Types.String, default: null },
    userRoleName: { type: Schema.Types.String, default: null },
    isInstructionTuned: { type: Schema.Types.Boolean, default: null },
    fieldMessages: { type: Schema.Types.Mixed, default: null },
    messageFieldRole: { type: Schema.Types.Mixed, default: null },
    messageFieldContent: { type: Schema.Types.Mixed, default: null },
    systemRoleName: { type: Schema.Types.Mixed, default: null },
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now },
    taskTypes: [{ type: Schema.Types.ObjectId, ref: "finetuning_task_types" }],
  },
  { timestamps: true, strict: "throw", runValidators: true }
);

const datasets = mongoose.model("finetuning_datasets", DatasetsSchema);
module.exports = datasets;
