const mongoose = require("mongoose");
const Schema = mongoose.Schema;
require("../database");

const modelSchema = new Schema(
  {
    modelName: { type: String, required: true, unique: true },
    modelHfUrl: String,
    modelFamily: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "finetuning_model_families",
    },
    fInstructionTuned: Boolean,
    defaultTokenizerTemplate: String,
    modelSize: Number,
    contextWindow: String,
    modelBy: String,
  },
  { timestamps: true }
);

const Model = mongoose.model("finetuning_models", modelSchema);

module.exports = Model;
