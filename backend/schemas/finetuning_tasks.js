const mongoose = require("mongoose");
const Schema = mongoose.Schema;
require("../database");

// Helper function to sort object keys alphabetically
function sortObjectKeys(obj) {
  return Object.keys(obj)
    .sort()
    .reduce((result, key) => {
      result[key] = obj[key];
      return result;
    }, {});
}

// Helper function to transform and sort config
function transformAndSortConfig(config) {
  const sortedConfig = sortObjectKeys(config);
  if (sortedConfig.peftConfig) {
    sortedConfig.peftConfig = sortObjectKeys(sortedConfig.peftConfig);
  }
  return JSON.stringify(sortedConfig, null, 0);
}

const FinetuningTaskSchema = new Schema(
  {
    priority: { type: Number },
    dataset: { type: Schema.Types.ObjectId, ref: "finetuning_datasets" },
    model: { type: Schema.Types.ObjectId, ref: "finetuning_models" },
    taskType: { type: Schema.Types.ObjectId, ref: "finetuning_task_types" },
    promptTemplate: {
      type: Schema.Types.ObjectId,
      ref: "finetuning_prompt_templates",
    },
    finetuningFile: { type: Schema.Types.ObjectId, ref: "finetuning_files" },
    config: { type: Schema.Types.String },
    pythonScript: { type: String },
    assignedTo: {
      systemID: { type: String },
      timeAssigned: { type: Date },
    },
    nextCoupledTask: { type: Schema.Types.ObjectId, ref: "finetuning_tasks", default: null },
    coupledTo: { type: Schema.Types.ObjectId, ref: "finetuning_tasks", default: null },
    status: {
      type: String,
      enum: ["pending", "assigned", "terminated", "failed", "completed"],
    },
    type: {
      type: String,
      enum: ["finetuning", "inference"],
    },
    maxRuntime: { type: Number },
  },
  { timestamps: true }
);

// Pre-save hook to transform and sort config
FinetuningTaskSchema.pre("save", function (next) {
  if (this.isModified("config")) {
    try {
      const configObj = JSON.parse(this.config);
      this.config = transformAndSortConfig(configObj);
    } catch (error) {
      return next(error);
    }
  }
  next();
});

// Pre-save hook to transform and sort config
FinetuningTaskSchema.pre("findOneAndUpdate", function (next) {
  const update = this.getUpdate();
  if (update.$set && update.$set.config) {
    try {
      const configObj = JSON.parse(update.$set.config);
      update.$set.config = transformAndSortConfig(configObj);
    } catch (error) {
      return next(error);
    }
  }
  next();
});

module.exports = mongoose.model("finetuning_tasks", FinetuningTaskSchema);
