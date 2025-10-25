const mongoose = require("mongoose");
const Schema = mongoose.Schema;
require("../database");
const modelFamilySchema = new Schema({
  modelFamilyName: {
    type: String,
  },
  modelBy: {
    type: String,
  },
  // dictSize: {
  //   type: Number,
  // },
  modelArch: {
    type: String,
  }
}, {
  timestamps: true, 
});

const ModelFamily = mongoose.model('finetuning_model_families', modelFamilySchema);

module.exports = ModelFamily;
