const mongoose = require("mongoose");
const Schema = mongoose.Schema;
const moment = require("moment");
require("../database");

const workersSchema = new Schema(
  {
    name: { type: Schema.Types.String, unique: true },
    maxTasks: { type: Schema.Types.Number, default: 1 },
    ip: { type: Schema.Types.String },
    username: { type: Schema.Types.String },
    password: { type: Schema.Types.String },
    fAvailable: { type: Schema.Types.Boolean, default: true },
    lastActiveAt: { type: Schema.Types.Date, default: moment().toDate() },
    killTasks: [{ type: Schema.Types.ObjectId, ref: "mktg_tasks" }],
    disallowedTaskTypesWithNoProxy: [
      { type: Schema.Types.ObjectId, ref: "task_types" },
    ],
    wipTaskTypesWithNoProxy: [
      { type: Schema.Types.ObjectId, ref: "task_types" },
    ],
    ipChangeFrequency: { type: Schema.Types.Number, default: -1 },
    nextCheckedAt: { type: Schema.Types.Date },
    fKillChromeAfterEveryChromeTask: { type: Schema.Types.Boolean },
    takePullOfBranch: { type: Schema.Types.String },
    fUnavailable: { type: Schema.Types.Boolean },
    lastRefreshedAt: { type: Schema.Types.Date },
    regularChromeKillDuration: { type: Schema.Types.Number },
    fRunFbTasksWithoutProxy: { type: Schema.Types.Boolean },
    nextAvailableAtForFb: { type: Schema.Types.Date },
    fRunMediumTasksWithoutProxy: { type: Schema.Types.Boolean },
    nextAvailableAtForMedium: { type: Schema.Types.Date },
    allowedTaskTypes: [{ type: Schema.Types.ObjectId, ref: "task_types" }],
    noOfThreads: { type: Schema.Types.Number, default: 1 },
    fPendingUpdate: { type: Schema.Types.Boolean, default: false },
    latestRepoPulledAt: { type: Schema.Types.Date },
    fCleanTmpFiles: { type: Schema.Types.Boolean, default: false },
    lastTmpFilesCleanedAt: { type: Schema.Types.Date },
    fDeployReadrelevantPending: { type: Schema.Types.Boolean, default: false },
    readrelevantDeployedAt: { type: Schema.Types.Date },
    fDeployAuthMsPending: { type: Schema.Types.Boolean, default: false },
    authMsDeployedAt: { type: Schema.Types.Date },
    fDeployHiringMsPending: { type: Schema.Types.Boolean, default: false },
    hiringMsDeployedAt: { type: Schema.Types.Date },
    fDeployMadailabPending: { type: Schema.Types.Boolean, default: false },
    madailabDeployedAt: { type: Schema.Types.Date },
    fDeployMarketingNetPending: { type: Schema.Types.Boolean, default: false },
    marketingNetDeployedAt: { type: Schema.Types.Date },
},
  { timestamps: true }
);

const workers = mongoose.model("finetuning_workers", workersSchema);

module.exports = workers;
