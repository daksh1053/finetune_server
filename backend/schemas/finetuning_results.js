const mongoose = require("mongoose");
const Schema = mongoose.Schema;
require("../database");

const FinetuningResultsSchema = new Schema(
  {
    finetuningResult: {
      
        loss: [Number],
        learningRate: [Number],
        epoch: [Number],
        step: [Number],
        evaluationLoss: [Number],
        trainingSamples: { type: Number },
        trainingSteps: { type: Number },
        totalTrainingTime: { type: Number },
        finalModelPath: { type: String },
      
    },
    inferenceResults: {
      metrics: [{ type: Schema.Types.Mixed }],
      averageInferenceTime: { type: Number },
      resourceUsage: {
        peakMemory: { type: Number },
        averageGpuUtilization: { type: Number }
      },
      errors: [{
        message: String,
        stack: String,
        timestamp: Date
      }]
    },
    // Store complete objects instead of references
    dataset: { type: Schema.Types.Mixed },
    model: { type: Schema.Types.Mixed },
    taskType: { type: Schema.Types.Mixed },
    promptTemplate: { type: Schema.Types.Mixed },
    config: { type: Schema.Types.String },
    nextCoupledTask: { type: Schema.Types.ObjectId, ref: "finetuning_tasks" },
    coupledTo: { type: Schema.Types.ObjectId, ref: "finetuning_tasks" },
    status: {
      type: String,
      enum: ["completed", "failed", "died"],
    },
    type: {
      type: String,
      enum: ["finetuning", "inference"],
    },
    maxRuntime: { type: Number },
    completedAt: { type: Date, default: Date.now }
  },
  { timestamps: true }
);

// Pre-save hook to transform and sort config
FinetuningResultsSchema.pre("save", function (next) {
  if (this.isModified("config")) {
    try {
      const configObj = JSON.parse(this.config);
      this.config = JSON.stringify(sortObjectKeys(configObj), null, 0);
    } catch (error) {
      return next(error);
    }
  }
  next();
});

// Helper function to sort object keys alphabetically
function sortObjectKeys(obj) {
  if (obj.peftConfig) {
    obj.peftConfig = Object.keys(obj.peftConfig)
      .sort()
      .reduce((result, key) => {
        result[key] = obj.peftConfig[key];
        return result;
      }, {});
  }
  return Object.keys(obj)
    .sort()
    .reduce((result, key) => {
      result[key] = obj[key];
      return result;
    }, {});
}

module.exports = mongoose.model("finetuning_results", FinetuningResultsSchema);
