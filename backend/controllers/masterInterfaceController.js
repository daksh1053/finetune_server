const FinetuningDataSetsSchemaInWt = require("../schemas/finetuning_datasets");
const FinetuningModelFamilySchemaInWt = require("../schemas/finetuning_model_families");
const FinetuningModelSchemaInWt = require("../schemas/finetuning_models");
const FineTuningPromptTemplateSchemaInWt = require("../schemas/finetuning_prompt_templates");
const FiletuningFilesSchemaInWt = require("../schemas/finetuning_files");
const FinetuningTaskSchemaInWt = require("../schemas/finetuning_tasks");
const FinetuningResultsSchemaInWt = require("../schemas/finetuning_results");
const FinetuningConfigSchemaInWt = require("../schemas/finetuning_configs");
const FinetuningOutputTemplatesSchemaInWt = require("../schemas/finetuning_output_templates");
const FinetuningTasksBoardSchemaInWt = require("../schemas/finetuning_tasks_board.js");
const FinetuningTaskTypesSchemaInWt = require("../schemas/finetuning_task_types.js");
const constructFinetuningPythonFile = require('../helpers/finetuningPythonFileConstructor');
const constructInferencePythonFile = require('../helpers/finetuningInferencePythonFileConstructor');const mongoose = require("mongoose");
const ObjectId = mongoose.Types.ObjectId;
const path = require("path");
const fsPromises = require("fs/promises");

const escapeSpecialCharsInRegEx = (input) => {
  return input.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, "\\$&");
};

const masterInterfaceController = {
  getTaskTypes: async (req, res) => {
    try {
      const { search, fParent } = req.query;
      const filter = {
        taskTypeName: { $regex: new RegExp(search, "i") }, // Case-insensitive search
      };

      if (fParent) {
        filter.fShowInParentSearch = true;
      }

      const taskTypes = await FinetuningTaskTypesSchemaInWt.find(filter)
        .populate("parentTaskType")
        .select(
          "_id taskTypeName parentTaskType fShowInParentSearch metricCalculationFile"
        );
      console.log(taskTypes.length, search);
      return res.status(200).json(taskTypes);
    } catch (error) {
      console.error(error);
      const errorStatus = error.status;
      res
        .status(errorStatus || 500)
        .json({ message: error.message, status: "failed" });
    }
  },
  getTaskTypeId: async (req, res) => {
    try {
      const { taskTypeName } = req.query;
      const filter = {
        taskTypeName: taskTypeName,
      };

      const taskType = await FinetuningTaskTypesSchemaInWt.findOne(filter)
        .populate("parentTaskType")
        .select(
          "_id taskTypeName parentTaskType fShowInParentSearch metricCalculationFile"
        );
      const response = taskType ? { _id: taskType._id } : null;
      console.log("resposne", response);
      return res.status(200).json(response);
    } catch (error) {
      console.error(error);
      const errorStatus = error.status;
      res
        .status(errorStatus || 500)
        .json({ message: error.message, status: "failed" });
    }
  },
  upsertTaskType: async (req, res) => {
    try {
      const { taskType } = req.body;
      if (!taskType || !taskType.taskTypeName) {
        return res.status(400).json({ error: "Task type name is required" });
      }
      let upsertedTaskType = null;
      if (taskType._id) {
        taskType._id = ObjectId(taskType._id);
      }
      if (taskType.parentTaskType) {
        taskType.parentTaskType = ObjectId(taskType.parentTaskType);
      }
      if (taskType._id) {
        // Update existing task type
        upsertedTaskType = await FinetuningTaskTypesSchemaInWt.findOneAndUpdate(
          { _id: taskType._id },
          taskType,
          { new: true }
        ).populate("parentTaskType");
      } else {
        // Create new task type
        const newTaskType = new FinetuningTaskTypesSchemaInWt(taskType);
        upsertedTaskType = await newTaskType.save();
        upsertedTaskType = await upsertedTaskType.populate("parentTaskType");
      }

      return res.status(200).json({
        status: "success",
        upsertedTaskType: {
          _id: upsertedTaskType._id,
          parentTaskType: upsertedTaskType.parentTaskType,
          fShowInParentSearch: upsertedTaskType.fShowInParentSearch,
          taskTypeName: upsertedTaskType.taskTypeName,
        },
      });
    } catch (error) {
      console.error(error);
      const errorStatus = error.status;
      res
        .status(errorStatus || 500)
        .json({ message: error.message, status: "failed" });
    }
  },
  getDataSets: async (req, res) => {
    try {
      const { search } = req.query;
      const filter = {};
      
      if (search) {
        filter.datasetName = { $regex: new RegExp(escapeSpecialCharsInRegEx(search), "i") };
      }

      const dataSets = await FinetuningDataSetsSchemaInWt.find(filter)
        .populate("taskTypes")
        .lean();

      return res.status(200).json(dataSets);
    } catch (error) {
      console.error("Error in getDataSets:", error);
      const errorStatus = error.status || 500;
      res.status(errorStatus).json({ 
        message: error.message || "Internal server error", 
        status: "failed" 
      });
    }
  },
  getModelFamily: async (req, res) => {
    try {
      const { search, fTokenizer } = req.query;
      const filter = {};
      if (search) {
        filter.modelFamilyName = new RegExp(search, "i");
      }
      if (fTokenizer) {
        filter.fTokenizer = true;
      }
      const families = await FinetuningModelFamilySchemaInWt.find(filter);
      return res.status(200).json(families);
    } catch (error) {
      console.error("Error fetching model families:", error);
      res.status(500).json({ error: "Error fetching model families" });
    }
  },
  upsertDataProcessing: async (req, res) => {;
    try {
      const { dataset } = req.body;
      console.log(dataset);

      let savedDataset;
      if (dataset._id) {
        savedDataset = await FinetuningDataSetsSchemaInWt.findByIdAndUpdate(
          dataset._id,
          dataset,
          { 
            new: true,
            upsert: true
          }
        );
        console.log("true");
      } else {
        const newDataset = new FinetuningDataSetsSchemaInWt(dataset);
        savedDataset = await newDataset.save();
      }
      res.json({ success: true, dataset: savedDataset });
      
    } catch (error) {
      console.error("Error upserting dataset:", error);
      res.status(500).json({ error: "Error upserting dataset" });
    }
  },
  getDataSetId: async (req, res) => {
    try {
      const {
        rawHfNameOrS3Url,
        tokenizerModelFamily,
        tokenCutOff,
        targetValPercent,
        targetTestPercent,
        additionalInfo,
        dataProcessingFile,
        datasetName,
        taskTypes,
      } = req.query;

      // Create an empty search query object
      const query = {};

      // Conditionally add fields to the query object
      if (datasetName) query.datasetName = datasetName;
      if (rawHfNameOrS3Url) query.rawHfNameOrS3Url = rawHfNameOrS3Url;
      if (tokenizerModelFamily)
        query.tokenizerModelFamily = tokenizerModelFamily;
      if (tokenCutOff) query.tokenCutOff = tokenCutOff;
      if (targetValPercent) query.targetValPercent = targetValPercent;
      if (targetTestPercent) query.targetTestPercent = targetTestPercent;
      if (dataProcessingFile) query.dataProcessingFile = dataProcessingFile;

      // If additionalInfo is provided, include it in the query
      if (additionalInfo) {
        if (additionalInfo.labels)
          query["additionalInfo.labels"] = additionalInfo.labels;
        if (additionalInfo.input)
          query["additionalInfo.input"] = additionalInfo.input;
        if (additionalInfo.output)
          query["additionalInfo.output"] = additionalInfo.output;
      }

      if (taskTypes && taskTypes.length > 0) {
        query["taskTypes"] = taskTypes;
      }

      // Find the dataset matching the query
      const dataset = await FinetuningDataSetsSchemaInWt.findOne(query);

      if (dataset) {
        return res.json({ datasetId: dataset._id, success: true });
      } else {
        return res.json({ success: false, message: "Dataset not found" });
      }
    } catch (error) {
      console.error("Error fetching dataset ID:", error);
      return res.status(500).json({ success: false, message: "Server error" });
    }
  },
  getFile: async (req, res) => {
    try {
      const { search, type } = req.query;
      let query = { file: new RegExp(search, "i") };
      if (type) {
        // Include files of the selected type OR type 'both'
        query.type = { $in: [type, 'both'] };
      }
      // Find the files matching the query
      const files = await FiletuningFilesSchemaInWt.find(query);

      if (files) {
        return res.status(200).json(files);
      } else {
        return res.json({ success: false, message: "Get File" });
      }
    } catch (error) {
      console.error("Error fetching dataset ID:", error);
      return res.status(500).json({ success: false, message: "Server error" });
    }
  },
  getModels: async (req, res) => {
    try {
      const { modelName } = req.query;
      const models = await FinetuningModelSchemaInWt.find({
        modelName: { $regex: modelName, $options: "i" },
      }).populate("modelFamily");
      return res.json(models);
    } catch (error) {
      console.error("Error getModels:", error);
      return res.status(500).json({ success: false, message: "Server error" });
    }
  },
  getModelId: async (req, res) => {
    try {
      const {
        modelName,
        modelHfUrl,
        modelSize,
        contextWindow,
        modelBy,
        fInstructionTuned,
        modelFamily,
      } = req.query;

      // Create an empty search query object
      const query = {};

      // Conditionally add fields to the query object
      if (modelName) query.modelName = modelName;
      if (modelHfUrl) query.modelHfUrl = modelHfUrl;
      if (modelSize) query.modelSize = modelSize;
      if (contextWindow) query.contextWindow = contextWindow;
      if (modelBy) query.modelBy = modelBy;
      if (fInstructionTuned) query.fInstructionTuned = fInstructionTuned;
      if (modelFamily) query.modelFamily = modelFamily;

      console.log(query);
      // Find the dataset matching the query
      const model = await FinetuningModelSchemaInWt.findOne(query);

      if (model) {
        return res.json({ modelId: model._id, success: true });
      } else {
        return res.json({ success: false, message: "Model not found" });
      }
    } catch (error) {
      console.error("Error fetching Modle ID:", error);
      return res.status(500).json({ success: false, message: "Server error" });
    }
  },
  upsertModel: async (req, res) => {
    try {
      const {
        modelName,
        modelHfUrl,
        modelSize,
        contextWindow,
        modelBy,
        fInstructionTuned,
        modelFamily,
      } = req.body;

      // Only match on modelName and modelFamily combination
      const criteria = {
        modelName,
        modelFamily
      };

      // Define update data
      const updateData = {
        modelName,
        modelHfUrl,
        modelSize,
        contextWindow,
        modelBy,
        fInstructionTuned,
        modelFamily,
      };

      // Perform upsert
      const model = await FinetuningModelSchemaInWt.findOneAndUpdate(
        criteria,
        { $set: updateData },
        { new: true, upsert: true }
      );

      res.status(200).json(model);
    } catch (error) {
      console.error("Error in upsertModel:", error);
      return res.status(500).json({ success: false, message: "Server error" });
    }
  },
  upsertModelFamily: async (req, res) => {
    try {
      const {
        modelFamilyName,
        modelBy,
        // dictSize,
        modelArch
      } = req.body;

      const updatedModelFamily =
        await FinetuningModelFamilySchemaInWt.findOneAndUpdate(
          { modelFamilyName },
          {
            modelFamilyName,
            modelBy,
            // dictSize,
            modelArch
          },
          { new: true, upsert: true }
        );

      res.status(200).json(updatedModelFamily);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  },
  getTokenizerDefaultTemplate: async (req, res) => {
    try {
      const { modelId, modelRepo, modelFamily } = req.query;
      console.log(req.query);

      if (!modelRepo || !modelFamily) {
        return res.status(400).json({ error: "Tokenizer URL is required" });
      }

      // First check if model already has a template
      const existingModel = await FinetuningModelSchemaInWt.findById(modelId);
      if (existingModel?.defaultTokenizerTemplate) {
        return res.status(200).json({
          success: true,
          chatTemplate: existingModel.defaultTokenizerTemplate
        });
      }

      // If no template exists, fetch from Hugging Face API
      const api = process.env.HUGGING_FACE_TOKEN;
      const response = await axios.get(
        `https://huggingface.co/api/models/${modelFamily}/${modelRepo}`,
        {
          headers: {
            'Authorization': `Bearer ${api}`
          }
        }
      );

      const modelConfig = response.data?.config;
      const tokenizerConfig = modelConfig?.tokenizer_config;
      const chatTemplate = tokenizerConfig?.chat_template;
      
      if (!chatTemplate) {
        return res.status(404).json({
          success: false,
          message: "No chat template found for this model"
        });
      }

      // Update model with the template
      const updatedModel = await FinetuningModelSchemaInWt.findOneAndUpdate(
        { _id: modelId },
        { defaultTokenizerTemplate: chatTemplate },
        { new: true }
      );

      return res.status(200).json({
        success: true,
        chatTemplate
      });

    } catch (error) {
      console.error("Error in getTokenizerDefaultTemplate controller", error);
      return res.status(500).json({
        success: false,
        message: "Failed to fetch tokenizer information",
        error: error.message
      });
    }
  },
  getUniquePromptTemplatesFromFinetuningTasks: async (req, res) => {
    try {
      const { dataset, taskType } = req.query;

      if (!dataset || !taskType) {
        return res
          .status(400)
          .json({ message: "Dataset ID and Task Type ID are required." });
      }

      // Find FinetuningTasks by datasetId and taskTypeId and populate promptTemplate
      const tasks = await FinetuningTaskSchemaInWt.find({
        dataset: dataset,
        taskType: taskType,
      })
        .populate("promptTemplate") // Automatically populate the promptTemplate field
        .lean();

      // Extract unique prompt templates
      const uniquePromptTemplates = [];
      const seenPromptTemplates = new Set();

      tasks.forEach((task) => {
        if (
          task.promptTemplate &&
          !seenPromptTemplates.has(task.promptTemplate._id.toString())
        ) {
          seenPromptTemplates.add(task.promptTemplate._id.toString());
          uniquePromptTemplates.push({
            _id: task.promptTemplate._id,
            promptTemplate: task.promptTemplate.promptTemplate,
            name: task.promptTemplate.name,
            promptVariables: task.promptTemplate.promptVariables,
          });
        }
      });
      return res.status(200).json(uniquePromptTemplates);
    } catch (error) {
      console.error("Error in getPromptTemplates controller", error);
      return res.status(500).json({ success: false, message: "Server error" });
    }
  },
  getPromptTemplateId: async (req, res) => {
    try {
      const { promptTemplateName } = req.query;

      if (!promptTemplateName) {
        return res
          .status(400)
          .json({ error: "Prompt template name is required" });
      }

      // Search for the document using regex
      const template = await FineTuningPromptTemplateSchemaInWt.findOne({
        name: promptTemplateName,
      });

      if (template) {
        return res.json({ _id: template._id });
      } else {
        return res.json({ _id: null });
      }
    } catch (error) {
      console.error("Error in getPromptTemplateId controller", error);
      return res.status(500).json({ success: false, message: "Server error" });
    }
  },
  upsertPromptTemplate: async (req, res) => {
    try {
      const {
        _id,
        name,
        promptTemplate,
        inputVariables,
        outputVariables,
        createdBy,
        useTokenizerDefault
      } = req.body;

      console.log("req.body", req.body);


      // Validate required fields
      if (!name) {
        return res.status(400).json({ error: "Name is required" });
      }

      // For instruction-tuned case
      if (useTokenizerDefault !== undefined) {
        // If useTokenizerDefault is true, promptTemplate can be null
        // If useTokenizerDefault is false, promptTemplate is required
        if (!useTokenizerDefault && !promptTemplate) {
          return res.status(400).json({ error: "Prompt template is required when not using tokenizer default" });
        }

        if (_id) {
          // Update existing template
          const result = await FineTuningPromptTemplateSchemaInWt.findByIdAndUpdate(
            _id,
            {
              name,
              promptTemplate,
              useTokenizerDefault,
              createdBy
            },
            { new: true }
          );
          return res.status(200).json(result);
        } else {
          // Create new template
          const newTemplate = new FineTuningPromptTemplateSchemaInWt({
            _id: new mongoose.Types.ObjectId(),
            name,
            promptTemplate,
            useTokenizerDefault,
            createdBy
          });
          const result = await newTemplate.save();
          return res.status(200).json(result);
        }
      }
      
      // For non-instruction-tuned case
      if (!promptTemplate) {
        return res.status(400).json({ error: "Prompt template is required" });
      }

      if (_id) {
        // Update existing template
        const result = await FineTuningPromptTemplateSchemaInWt.findByIdAndUpdate(
          _id,
          {
            name,
            promptTemplate,
            inputVariables,
            outputVariables,
            createdBy,
          },
          { new: true }
        );
        return res.status(200).json(result);
      } else {
        console.log("bb");
        const newTemplate = new FineTuningPromptTemplateSchemaInWt({
          _id: new mongoose.Types.ObjectId(),
          name,
          promptTemplate,
          inputVariables,
          outputVariables,
          createdBy,
        });
        const result = await newTemplate.save();
        return res.status(200).json(result);
      }
    } catch (error) {
      console.error("Error in upsertPromptTemplate controller", error);
      return res.status(500).json({ success: false, message: error.message });
    }
  },
  getFinetuningTasks: async (req, res) => {
    try {
      const { searchTerm } = req.query;
      const words = searchTerm.split(" ");
      console.log(words, "words");
      const pipeline = [
        {
          $lookup: {
            from: "finetuning_datasets",
            localField: "dataset",
            foreignField: "_id",
            as: "dataset",
          },
        },
        {
          $lookup: {
            from: "finetuning_models",
            localField: "model",
            foreignField: "_id",
            as: "model",
          },
        },
        {
          $lookup: {
            from: "finetuning_prompt_templates",
            localField: "promptTemplate",
            foreignField: "_id",
            as: "promptTemplate",
          },
        },
        {
          $lookup: {
            from: "finetuning_files",
            localField: "finetuningFile",
            foreignField: "_id",
            as: "finetuningFile",
          },
        },
        {
          $lookup: {
            from: "finetuning_task_types",
            localField: "taskType",
            foreignField: "_id",
            as: "taskType",
          },
        },
        {
          $unwind: "$dataset",
        },
        {
          $unwind: "$model",
        },
        {
          $unwind: {
            path: "$promptTemplate",
            preserveNullAndEmptyArrays: true,
          },
        },
        {
          $unwind: {
            path: "$finetuningFile",
            preserveNullAndEmptyArrays: true,
          },
        },
        {
          $unwind: {
            path: "$taskType",
            preserveNullAndEmptyArrays: true,
          },
        },
        {
          $match: {
            $or: words.map((word) => ({
              $or: [
                { "model.modelName": new RegExp(word, "i") },
                { "dataset.datasetName": new RegExp(word, "i") },
              ],
            })),
          },
        },
        {
          $project: {
            priority: 1,
            promptTemplate: 1,
            taskType: 1,
            finetuningFile: 1,
            config: 1,
            fCalculateBatchSize: 1,
            status: 1,
            createdAt: 1,
            type: 1,
            model: 1,
            dataset: 1,
            matchCount: {
              $sum: words.map((word) => ({
                $cond: [
                  {
                    $or: [
                      {
                        $regexMatch: {
                          input: "$model.modelName",
                          regex: word,
                          options: "i",
                        },
                      },
                      {
                        $regexMatch: {
                          input: "$dataset.datasetName",
                          regex: word,
                          options: "i",
                        },
                      },
                    ],
                  },
                  1,
                  0,
                ],
              })),
            },
          },
        },
        {
          $sort: { matchCount: -1 },
        },
      ];

      const results = await FinetuningTaskSchemaInWt.aggregate(pipeline);
      console.log(results);
      return res.json(results);
    } catch (error) {
      console.error("Error in getFineTuningTasks controller", error);
      return res.status(500).json({ success: false, message: "Server error" });
    }
  },
  upsertFinetuningTasks: async (req, res) => {
    try {
        console.log("Starting finetuning task creation");
        const {
          type,
          priority,
          dataset,
          model,
          promptTemplate,
          finetuningFile,
          maxRuntime,
          status,
          config = {}
        } = req.body;
        console.log("req.body", req.body);

        // Fetch the complete documents for references
        const [datasetObj, modelObj, promptTemplateObj] = await Promise.all([
          FinetuningDataSetsSchemaInWt.findById(dataset),
          FinetuningModelSchemaInWt.findById(model),
          FineTuningPromptTemplateSchemaInWt.findById(promptTemplate)
        ]);
        console.log("datasetObj", datasetObj);
        console.log("modelObj", modelObj);
        console.log("promptTemplateObj", promptTemplateObj);

        if (!datasetObj || !modelObj) {
          return res.status(404).json({
            success: false,
            message: 'Dataset or model not found'
          });
        }

        // Check if finetuning file exists and validate based on both_required
        const fileDoc = await FiletuningFilesSchemaInWt.findById(finetuningFile);
        if (!fileDoc) {
          return res.status(404).json({
            success: false,
            message: 'Finetuning file not found'
          });
        }
        console.log("fileDoc", fileDoc);
        // Check if task already exists for this type
        if ((type === 'finetuning' && fileDoc.finetuningTask) || 
            (type === 'inference' && fileDoc.inferencetask)) {
          return res.status(400).json({
            success: false,
            message: `${type} task already exists for this file`
          });
        }
        console.log("fileDoc.bothRequired", fileDoc.bothRequired);

        if (fileDoc.bothRequired == false) {
          if ((type === 'finetuning' && fileDoc.inferencetask) || 
          (type === 'inference' && fileDoc.finetuningTask)) {
            return res.status(400).json({
              success: false,
              message: `${type} task is not allowed to be created as file is not set to both inference and finetuning required`
            });
          }
          
        } else{
          if(type === 'inference' && !fileDoc.finetuningTask){
            return res.status(400).json({
              success: false,
              message: `Inference task is not allowed to be created as finetuning task is not present`
            });
          }
        }

        const newTaskId = new mongoose.Types.ObjectId();
        
        // Generate Python script based on task type
        let pythonScript = '';
        const taskName = `task_${newTaskId}`;

        const datasetJson = datasetObj.toJSON ? datasetObj.toJSON() : JSON.parse(JSON.stringify(datasetObj));
        const promptTemplateJson = promptTemplateObj?.toJSON ? promptTemplateObj.toJSON() : JSON.parse(JSON.stringify(promptTemplateObj));

        if (type === 'finetuning') {
          // Convert Mongoose documents to plain JSON objects


          pythonScript = await constructFinetuningPythonFile({
            modelHfUrl: modelObj.modelHfUrl,
            datasetPath: datasetObj.rawHfNameOrS3Url,
            datasetObj: datasetJson,
            promptTemplateObj: promptTemplateJson,
            taskName,
            hfUploadRepo: fileDoc.hfUploadRepo,
            config
          });
        } else {
          // Prepare parameters for inference script
          if (config.use_lora_adapter && !config.lora_repository_id) {
            return res.status(400).json({
              success: false,
              message: "Lora repository ID is required when use_lora_adapter is true"
            });
          }

          if(!fileDoc.bothRequired){
            pythonScript = await constructInferencePythonFile({
              modelObj: modelObj,
              datasetPath: datasetObj.rawHfNameOrS3Url,
              datasetObj: datasetJson,
              promptTemplateObj: promptTemplateJson,
              taskName,
              hfUploadRepo: fileDoc.hfUploadRepo,
              config
            });
          }
          else{

            const newConfig = {
              ...config,
              use_lora_adapter: true,
              lora_repository_id: fileDoc.hfUploadRepo,
              lora_rank: -1
            }
            
            pythonScript = await constructInferencePythonFile({
              modelObj: modelObj,
              datasetPath: datasetObj.rawHfNameOrS3Url,
              datasetObj: datasetJson,
              promptTemplateObj: promptTemplateJson,
              taskName,
              hfUploadRepo: fileDoc.hfUploadRepo,
              config: newConfig
            });
          }
        }

        // Create new task with generated script
        const setter = {
          _id: newTaskId,
          status: status || 'pending',
          type,
          priority,
          dataset,
          model,
          promptTemplate,
          finetuningFile,
          maxRuntime,
          pythonScript,
        };
        if (config) {
          setter.config = JSON.stringify(config, null, 0);
        }
        // console.log("setter", setter);

        // Create new task
        const result = await FinetuningTaskSchemaInWt.create(setter);
        console.log("result", result._id);

        // Update the finetuning file with task ID
        if (type === 'finetuning') {
          fileDoc.finetuningTask = result._id;
        } else if (type === 'inference') {
          fileDoc.inferencetask = result._id;
        }
        await fileDoc.save();

        // Create board entries based on type and both_required
        try {
          const createBoardEntry = async (taskId, taskType, pythonScriptForTask, nextCoupleId, coupledToId) => {
            return await FinetuningTasksBoardSchemaInWt.create({
              taskId: taskId,
              taskType: taskType,
              pythonScript: pythonScriptForTask,
              status: 'queued',
              priority: priority || 0,
              maxRuntime: maxRuntime || 3600,
              workerId: null,
              nextCoupledTask: nextCoupleId || null,
              coupledTo: coupledToId || null
            });
          };

          let boardEntries = [];

          if (fileDoc.bothRequired) {
            // If both required and both tasks exist, create board entries for both
            if (fileDoc.finetuningTask && fileDoc.inferencetask) {
              // Get both task documents to access their specific Python scripts
              const [finetuningTaskDoc, inferenceTaskDoc] = await Promise.all([
                FinetuningTaskSchemaInWt.findById(fileDoc.finetuningTask),
                FinetuningTaskSchemaInWt.findById(fileDoc.inferencetask)
              ]);

              const result = await FinetuningTaskSchemaInWt.findByIdAndUpdate(fileDoc.finetuningTask, {
                $set: {
                  nextCoupledTask: fileDoc.inferencetask
                }
              });

              const result2 = await FinetuningTaskSchemaInWt.findByIdAndUpdate(fileDoc.inferencetask, {
                $set: {
                  coupledTo: fileDoc.finetuningTask
                }
              });

              const finetuningEntry = await createBoardEntry(
                fileDoc.finetuningTask, 
                'finetuning',
                finetuningTaskDoc.pythonScript,
                fileDoc.inferencetask,
                null
              );
              await new Promise(resolve => setTimeout(resolve, 1000));
              const inferenceEntry = await createBoardEntry(
                fileDoc.inferencetask, 
                'inference',
                inferenceTaskDoc.pythonScript,
                null,
                fileDoc.finetuningTask
              );
              boardEntries = [finetuningEntry, inferenceEntry];
            }
          } else {
            // If not both required, create board entry for current task
            const boardEntry = await createBoardEntry(result._id, type, pythonScript);
            boardEntries = [boardEntry];
          }

          return res.status(200).json({ 
            success: true, 
            data: result,
            boardEntries: boardEntries.map(entry => entry._id),
            message: boardEntries.length > 0 ? 'Task and board entries created successfully' : 'Task created, board entries pending other task creation'
          });

        } catch (boardError) {
          console.error("Board entry creation failed:", boardError);
          await FinetuningTaskSchemaInWt.findByIdAndDelete(result._id);
          
          return res.status(500).json({ 
            success: false, 
            message: `Board operation failed: ${boardError.message}`,
            code: 'QUEUE_TIMEOUT'
          });
        }
      } catch (err) {
        console.error("Error in upsertFinetuningTasks:", err);
        return res.status(500).json({ 
          success: false, 
          message: err.message 
        });
      }
  },

  upsertFinetuningFile: async (req, res) => {
    try {
      const { fileName, fileType, bothRequired, saveToHf, hfUploadRepo } = req.body;

      if (!fileName || !fileType) {
        return res
          .status(400)
          .json({ error: "File name and type are required" });
      }

      // Check if file already exists
      const existingFile = await FiletuningFilesSchemaInWt.findOne({ file: fileName });
      if (existingFile) {
        return res.status(400).json({ 
          success: false, 
          message: "File already exists" 
        });
      }

      // Create new file
      const newFile = await FiletuningFilesSchemaInWt.create({
        file: fileName, 
        type: fileType,
        bothRequired: bothRequired || false,
        saveToHf: saveToHf || false,
        hfUploadRepo: hfUploadRepo || null
      });

      return res.status(200).json({
        success: true,
        data: newFile
      });
    } catch (err) {
      console.log(err);
      res.status(500).json({ success: false, message: err.message });
    }
  },
  getFinetuningTasksConfig: async (req, res) => {
    try {
      const { searchTerm } = req.query;
      if (!searchTerm) {
        return res.status(400).send({ message: "Search term is required" });
      }

      const pipeline = [
        {
          $match: {
            config: {
              $regex: searchTerm,
              $options: "i", // Case-insensitive search
            },
            model: { $exists: true }, // Ensure model field exists
          },
        },
        {
          $group: {
            _id: "$config",
            taskId: { $first: "$_id" }, // Use $first to get a single ObjectId
            model: { $first: "$model" },
          },
        },
        {
          $lookup: {
            from: "finetuning_models", // Collection name for model details
            localField: "model",
            foreignField: "_id",
            as: "modelDetails",
          },
        },
        {
          $unwind: {
            path: "$modelDetails",
            preserveNullAndEmptyArrays: true, // Include tasks even if modelDetails is empty
          },
        },
        {
          $project: {
            _id: 0,
            taskId: 1, // Directly include the ObjectId
            config: "$_id",
            modelName: "$modelDetails.modelName",
          },
        },
      ];

      const uniqueConfigs = await FinetuningTaskSchemaInWt.aggregate(pipeline);
      console.log(uniqueConfigs);
      res.status(200).json(uniqueConfigs);
    } catch (error) {
      console.error("Error in getFineTuningTasks controller", error);
      return res.status(500).json({ success: false, message: "Server error" });
    }
  },
  getAllPromptTemplatesSortbyDatasetModel: async (req, res) => {
    try {
      const { datasetName, modelName, search } = req.query;

      // If search term is provided but empty, proceed normally
      // If search term has content, require it to match
      let matchStage = {};
      if (search?.trim()) {
        matchStage = {
          name: { $regex: search, $options: 'i' }
        };
      }

      const promptTemplates = await FineTuningPromptTemplateSchemaInWt.aggregate([
        // Always include match stage when search has content
        ...(search?.trim() ? [{ $match: matchStage }] : []),
        {
          $addFields: {
            datasetNameMatchInName: {
              $cond: [
                {
                  $regexMatch: {
                    input: "$name",
                    regex: `\\b${datasetName}\\b`,
                    options: "i",
                  },
                },
                1,
                0,
              ],
            },
            datasetNameMatchInPromptTemplate: {
              $cond: [
                {
                  $regexMatch: {
                    input: "$promptTemplate",
                    regex: `\\b${datasetName}\\b`,
                    options: "i",
                  },
                },
                1,
                0,
              ],
            },
            modelNameMatchInName: {
              $cond: [
                {
                  $regexMatch: {
                    input: "$name",
                    regex: `\\b${modelName}\\b`,
                    options: "i",
                  },
                },
                1,
                0,
              ],
            },
            modelNameMatchInPromptTemplate: {
              $cond: [
                {
                  $regexMatch: {
                    input: "$promptTemplate",
                    regex: `\\b${modelName}\\b`,
                    options: "i",
                  },
                },
                1,
                0,
              ],
            },
          },
        },
        {
          $addFields: {
            totalMatchScore: {
              $add: [
                "$datasetNameMatchInName",
                "$datasetNameMatchInPromptTemplate",
                "$modelNameMatchInName",
                "$modelNameMatchInPromptTemplate",
              ],
            },
          },
        },
        {
          $sort: { totalMatchScore: -1 },
        },
        {
          $project: {
            _id: 1,
            promptTemplate: 1,
            name: 1,
            promptVariables: 1,
          },
        },
      ]);

      res.status(200).json(promptTemplates);
    } catch (error) {
      console.error("Error in getPromptTemplates controller", error);
      return res.status(500).json({ success: false, message: "Server error" });
    }
  },
  getConfigs: async (req, res) => {
    try {
      const { modelFamilyName, modelSize } = req.query;
      console.log(req.query);
      // Fetch all configurations
      const configs = await FinetuningConfigSchemaInWt.find().lean(); // Use .lean() for better performance

      // Define regex patterns for matching
      const familyRegex = new RegExp(modelFamilyName, "i"); // Example: /FamilyX/i
      const sizeRegex = new RegExp(modelSize, "i"); // Example: /Large/i

      // Parse and sort configurations
      const sortedConfigs = configs
        .map((config) => {
          // Check if modelFamilyName and modelSize are present in the config string
          const hasFamilyMatch = familyRegex.test(config.config);
          const hasSizeMatch = sizeRegex.test(config.config);

          return {
            ...config,
            hasFamilyMatch,
            hasSizeMatch,
          };
        })
        .sort((a, b) => {
          // Sort by presence of modelFamilyName match first
          if (a.hasFamilyMatch === b.hasFamilyMatch) {
            // If both match status is the same, sort by presence of modelSize match
            if (a.hasSizeMatch === b.hasSizeMatch) {
              return 0;
            }
            return a.hasSizeMatch ? -1 : 1;
          }
          return a.hasFamilyMatch ? -1 : 1;
        })
        .map(({ hasFamilyMatch, hasSizeMatch, ...rest }) => rest);
      res.status(200).json(sortedConfigs);
    } catch (error) {
      console.error("Error in getConfigs controller", error);
      return res.status(500).json({ success: false, message: "Server error" });
    }
  },
  upsertConfig: async (req, res) => {
    try {
      const { _id, config } = req.body;
      console.log(req.body);
      const filter = {};
      if (_id) {
        filter._id = _id;
      } else {
        filter._id = new mongoose.Types.ObjectId();
      }
      const setter = {};
      if (config) {
        setter.config = config;
      }
      const result = await FinetuningConfigSchemaInWt.findByIdAndUpdate(
        filter,
        {
          $set: setter,
        },
        { new: true, upsert: true, runValidators: true }
      );

      res.status(200).json({ success: true, config: result });
    } catch (error) {
      console.error("Error in getConfigs controller", error);
      return res.status(500).json({ success: false, message: "Server error" });
    }
  },
  getPromptTemplateEditableStatus: async (req, res) => {
    try {
      const { promptTemplate } = req.query;
      const finetuningTask = await FinetuningTaskSchemaInWt.findOne({
        promptTemplate: ObjectId(promptTemplate),
      });
      const isEditable = !finetuningTask;
      res.status(200).json({ success: true, fEditable: isEditable });
    } catch (error) {
      console.error("Error in getConfigs controller", error);
      return res.status(500).json({ success: false, message: "Server error" });
    }
  },
  getOutputTemplates: async (req, res) => {
    try {
      const { taskType } = req.query;

      let outputTemplates = await FinetuningOutputTemplatesSchemaInWt.find({});

      if (taskType) {
        outputTemplates.sort((a, b) => {
          const aMatches = a.taskTypes.includes(taskType);
          const bMatches = b.taskTypes.includes(taskType);
          return bMatches - aMatches;
        });
      }
      console.log(outputTemplates);
      res.json(outputTemplates);
    } catch (error) {
      console.error("Error in getConfigs controller", error);
      return res.status(500).json({ success: false, message: "Server error" });
    }
  },
  getFinetuningFiles: async (req, res) => {
    try {
      const { dataset, model } = req.query;

      let finetuningFiles = await FiletuningFilesSchemaInWt.find();
      console.log(finetuningFiles);
      res.json(finetuningFiles);
    } catch (error) {
      console.error("Error in getConfigs controller", error);
      return res.status(500).json({ success: false, message: "Server error" });
    }
  },
  getNextFinetuningGpuTask: async (req, res) => {
    try {
      const { systemID, nextCoupledTask } = req.query;
      console.log("systemID", systemID);

      let nextTask;
      
      if (nextCoupledTask) {
        // If there's a next task in chain, get that specific task
        nextTask = await FinetuningTasksBoardSchemaInWt.findOneAndUpdate(
          { 
            _id: nextCoupledTask,
            status: 'queued'
          },
          { 
            $set: { 
              status: 'active',
              assignedTo: {
                systemID: systemID,
                timeAssigned: new Date()
              }
            }
          },
          { new: true }
        );
      } else {
        
        nextTask = await FinetuningTasksBoardSchemaInWt.findOneAndUpdate(
          { 
            status: 'queued',
            coupledTo: { $exists: false }
          },
          { 
            $set: { 
              status: 'active',
              assignedTo: {
                systemID: systemID,
                timeAssigned: new Date()
              }
            }
          },
          { 
            sort: { priority: 1, createdAt: 1 },
            new: true 
          }
        );
      }

      if (!nextTask) {
        return res.json({ success: false, message: 'No tasks found' });
      }

      res.json({ 
        success: true, 
        pythonScript: nextTask.pythonScript, 
        maxRuntime: nextTask.maxRuntime,
        taskId: nextTask.taskId,
        taskType: nextTask.taskType,
        nextCoupledTask: nextTask.nextCoupledTask || null
      });
    } catch (error) {
      console.error("Error in getNextFinetuningGpuTask controller", error);
      return res.status(500).json({ success: false, message: "Server error" });
    }
  },
  postFinetuningTaskResult: async (req, res) => {
    try {
      const { taskId, finetuningResult, inferenceResults, status } = req.body;
      console.log("post",req.body);

      // Find and remove task from board
      const boardTask = await FinetuningTasksBoardSchemaInWt.findOne({taskId: taskId});
      if (!boardTask) {
        console.log("not found a");
        return res.status(404).json({ success: false, message: "board task not found" });
      }

      // Get the original task to save its details
      const originalTask = await FinetuningTaskSchemaInWt.findOne({_id: taskId})

      if (!originalTask) {
        console.log("not found b");
        return res.status(404).json({ success: false, message: "original task not found" });
      }

      const dataset = await FinetuningDataSetsSchemaInWt.findOne({_id: originalTask.dataset._id});
      const model = await FinetuningModelSchemaInWt.findOne({_id: originalTask.model._id});
      const promptTemplate = await FineTuningPromptTemplateSchemaInWt.findOne({_id: originalTask.promptTemplate._id});

      const taskResult = await FinetuningResultsSchemaInWt.create({
        finetuningResult,
        inferenceResults,
        status,
        dataset: dataset,
        model: model,
        taskType: originalTask.taskType,
        promptTemplate: promptTemplate,
        config: originalTask.config,
        type: originalTask.type,
        maxRuntime: originalTask.maxRuntime,
        nextCoupledTask: originalTask.nextCoupledTask,
        coupledTo: originalTask.coupledTo
      });

      // Remove the task from board
      await FinetuningTasksBoardSchemaInWt.findOneAndDelete({taskId: taskId}, {status: 'completed'});
      await FinetuningTaskSchemaInWt.findByIdAndDelete(taskId);

      res.status(200).json({ success: true, taskResult });
    } catch (error) {
      console.error("Error in postFinetuningTaskResult controller", error);
      return res.status(500).json({ success: false, message: "Server error" });
    }
  },
  getFinetuningResults: async (req, res) => {
    try {
      const { page = 1, limit = 10, types = [] } = req.query;
      const skip = (page - 1) * limit;

      // Build filter based on types
      const filter = {};
      if (types && types.length > 0) {
        if (types.includes('both')) {
          // Show only coupled tasks (tasks that are either coupled to another task or have a next coupled task)
          filter.$or = [
            { coupledTo: { $exists: true, $ne: null } },
            { nextCoupledTask: { $exists: true, $ne: null } }
          ];
        } else {
          filter.type = { $in: types };
        }
      }

      // Get total count for pagination
      const total = await FinetuningResultsSchemaInWt.countDocuments(filter);

      // Fetch results with pagination
      const results = await FinetuningResultsSchemaInWt.find(filter)
        .skip(skip)
        .limit(parseInt(limit))
        .sort({ createdAt: -1 });

      // Transform results to match frontend requirements
      const transformedResults = results.map(result => {
        let transformedResult = {
          id: result._id,
          modelName: result.model?.modelName || 'N/A',
          datasetName: result.dataset?.datasetName || 'N/A',
          type: result.type,
          promptTemplate: result.promptTemplate?.name || 'N/A',
          runtime: result.maxRuntime,
          status: result.status,
          config: result.config,
          finetuningResult: result.finetuningResult,
          inferenceResults: result.inferenceResults,
          createdAt: result.createdAt,
          completedAt: result.completedAt
        };

        // Handle coupled tasks
        if (result.coupledTo) {
          transformedResult.coupledToId = result.coupledTo;
        }
        if (result.nextCoupledTask) {
          transformedResult.nextCoupledTaskId = result.nextCoupledTask;
        }

        return transformedResult;
      });

      res.status(200).json({
        results: transformedResults,
        total,
        page: parseInt(page),
        pages: Math.ceil(total / limit)
      });
    } catch (error) {
      console.error("Error in getFinetuningResults controller:", error);
      return res.status(500).json({ success: false, message: "Server error" });
    }
  },
};

module.exports = masterInterfaceController;
