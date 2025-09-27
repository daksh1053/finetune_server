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


    const configSchema = new Schema({
    name: { type: Schema.Types.String },
    config: { type: Schema.Types.String },
    modelFamilies: [
        { type: Schema.Types.ObjectId, ref: "finetuning_model_families" },
    ],
    models: [{ type: Schema.Types.ObjectId, ref: "finetuning_models" }],
    });

// Pre-save hook to transform and sort config
configSchema.pre("save", function (next) {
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
  configSchema.pre("findOneAndUpdate", function (next) {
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

const Config = mongoose.model("finetuning_configs", configSchema);

module.exports = Config;
