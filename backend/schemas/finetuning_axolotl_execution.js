const mongoose = require("mongoose");
const Schema = mongoose.Schema;
require("../database");

const executionSchema = new Schema(
  {
    task_name: {
      type: String,
      required: true,
      ref: 'finetuning_axolotl_task'
    },
    execution_status: {
      type: String,
      enum: ['running', 'completed', 'failed'],
      default: 'running'
    },
    start_time: {
      type: Date,
      default: Date.now
    },
    end_time: {
      type: Date
    },
    stdout: {
      type: String
    },
    stderr: {
      type: String
    },
    error_message: {
      type: String
    },
    gpu_metrics: {
      gpu_utilization: Number,
      memory_utilization: Number,
      temperature: Number
    },
    training_metrics: {
      loss: Number,
      epoch: Number,
      learning_rate: Number,
      step: Number
    }
  },
  { timestamps: true }
);

const model = mongoose.model("finetuning_axolotl_execution", executionSchema);

module.exports = model; 