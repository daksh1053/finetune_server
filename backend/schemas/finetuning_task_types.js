const mongoose = require("mongoose");
const Schema = mongoose.Schema;
require("../database");


const taskTypesSchema = new Schema(
  {
    description: { type: Schema.Types.String },
    taskTypeName: { type: Schema.Types.String },
    nextAvailableAt: { type: Schema.Types.Date },
    fNoProxyNeeded: { type: Schema.Types.Boolean, default: false },
    priority: { type: Schema.Types.Number, default: 10 },
    dataNeeded: [{ type: Schema.Types.String, enum: ["google", "serp", "s3"] }],
    maxTaskDuration: { type: Schema.Types.Number },
    maxScrollHeight: { type: Schema.Types.Number },
    maxHeightForScreenshot: { type: Schema.Types.Number },
    fKillChromeAfterEveryChromeTask: { type: Schema.Types.Boolean },
    maxFbAdsToCollect: { type: Schema.Types.Number },
    source: { type: Schema.Types.String },
    taskGroup: { type: Schema.Types.String },
    fNoAccountNeeded: { type: Schema.Types.Boolean, default: true },
    maxRetryCounts: { type: Schema.Types.Mixed },
    subTaskTypePriorities: { type: Schema.Types.Mixed },
    metricCalculationFile: {type: Schema.Types.ObjectId},
    fShowInParentSearch: {type:Schema.Types.Boolean},
    parentTaskType: {type:Schema.Types.ObjectId, ref:"finetuning_task_types"},
  },
  { timestamps: true }
);


const taskTypes = mongoose.model("finetuning_task_types", taskTypesSchema);

module.exports = taskTypes;
