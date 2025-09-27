const mongoose = require("mongoose");
const Schema = mongoose.Schema;
require("../database");

const modelSchema = new Schema(
  {
    task_name: String,
    base_model: String,
    dataset_path: String,
    instruction: String,
    input: String,
    output: String,
    format: String,
    eval_size: Number,
    seq_length: Number,
    adapter: String,
    lora_r: Number,
    lora_alpha: Number,
    gradient_accumulation_step: Number,
    micro_batch_size: Number,
    num_epochs: Number,
    lr_scheduler: String,
    learning_rate: String,
    train_on_input: Boolean,
    warmup_step: Number,
    max_steps: Number,
    special_tokens: String,
    max_run_time_hours: Number,
    max_run_time_minutes: Number,
    hub_repo_name: String,
    status: { type: String, default: 'pending' },
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now },
    python_script: {
      type: String,
      required: false
    },
    script_generated_at: {
      type: Date,
      required: false
    }
  },
  { timestamps: true }
);

const model = mongoose.model("finetuning_axolotl_task", modelSchema);

module.exports = model;
