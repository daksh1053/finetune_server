const mongoose = require("mongoose");
const Schema = mongoose.Schema;
require("../database");

const finetuningTasksBoardSchema = new Schema(
  {
    taskId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "FinetuningTask",
      required: true,
    },
    taskType: {
      type: String,
      enum: ["finetuning", "inference"],
      required: true,
    },
    pythonScript: {
      type: String,
      required: true,
    },
    status: {
      type: String,
      enum: ["queued", "active", "completed", "failed"],
      default: "queued",
    },
    assignedTo: {
      workerId: {
        type: String,
        default: null,
      },
      timeAssigned  : {
        type: Date,
        default: null,
      },
    },
    priority: {
      type: Number,
      default: 0,
    },
    result: {
      type: mongoose.Schema.Types.Mixed,
    },
    maxRuntime: {
      type: Number,
      default: 3600,
    }
  },
  { timestamps: true }
);

// Index for efficient querying by status and priority
finetuningTasksBoardSchema.index({ status: 1, priority: -1, createdAt: 1 });

const finetuningTasksBoard = mongoose.model(
  "finetuning_tasks_board",
  finetuningTasksBoardSchema
);

module.exports = finetuningTasksBoard; 