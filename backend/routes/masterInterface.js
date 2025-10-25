const express = require('express');
const masterInterfaceRouter = express.Router();
const masterInterfaceController = require('../controllers/masterInterfaceController');
// const finetuningAxolotlControler = require("./../controllers/finetuningAxolotlTask");
const Joi = require('joi');

masterInterfaceRouter.get(
  "/get-task-types",
  (req, res, next) => {
    const paramsSchema = Joi.object().keys({
      search: Joi.string().required().allow(""),
      fParent: Joi.boolean().optional(),
    });
    const { error } = paramsSchema.validate(req.query);
    if (error) {
      console.error(`Error in get-task-types: ${error.details[0].message}`);
      return res.status(422).json({
        message: error.details[0].message,
      });
    }

    next();
  },
  masterInterfaceController.getTaskTypes
);

masterInterfaceRouter.get(
  "/get-task-type-id",
  (req, res, next) => {
    const paramsSchema = Joi.object().keys({
      taskTypeName: Joi.string().optional().allow(""),
    });
    const { error } = paramsSchema.validate(req.query);
    if (error) {
      console.error(`Error in get-task-types: ${error.details[0].message}`);
      return res.status(422).json({
        message: error.details[0].message,
      });
    }

    next();
  },
  masterInterfaceController.getTaskTypeId
);

masterInterfaceRouter.post(
  "/upsert-task-type",
  (req, res, next) => {
    const bodySchema = Joi.object().keys({
      taskType: Joi.object(),
    });
    const { error } = bodySchema.validate(req.body);
    if (error) {
      console.error(`Error in get-task-types: ${error.details[0].message}`);
      return res.status(422).json({
        message: error.details[0].message,
      });
    }

    next();
  },
  masterInterfaceController.upsertTaskType
);
masterInterfaceRouter.get(
  "/get-datasets",
  (req, res, next) => {
    const paramsSchema = Joi.object().keys({
      search: Joi.string().required(),
    });
    const { error } = paramsSchema.validate(req.query);
    if (error) {
      console.error(`Error in get-task-types: ${error.details[0].message}`);
      return res.status(422).json({
        message: error.details[0].message,
      });
    }

    next();
  },
  masterInterfaceController.getDataSets
);

masterInterfaceRouter.get(
  "/get-model-family",
  (req, res, next) => {
    const querySchema = Joi.object().keys({
      search: Joi.string().required().allow(""),
      fTokenizer: Joi.boolean().optional(),
    });
    const { error } = querySchema.validate(req.query);
    if (error) {
      console.error(`Error in get-task-types: ${error.details[0].message}`);
      return res.status(422).json({
        message: error.details[0].message,
      });
    }
    next();
  },
  masterInterfaceController.getModelFamily
);

masterInterfaceRouter.post(
  "/upsert-data-processing",
  (req, res, next) => {
    const bodySchema = Joi.object().keys({
      dataset: Joi.object().required(),
    });
    const { error } = bodySchema.validate(req.body);
    if (error) {
      console.error(`Error in get-task-types: ${error.details[0].message}`);
      return res.status(422).json({
        message: error.details[0].message,
      });
    }

    next();
  },
  masterInterfaceController.upsertDataProcessing
);

masterInterfaceRouter.get(
  "/get-dataset-id",
  (req, res, next) => {
    const searchParamsSchema = Joi.object({
      datasetName: Joi.string().optional(),
      rawHfNameOrS3Url: Joi.string().optional(),
      tokenizerModelFamily: Joi.string().optional(),
      tokenCutOff: Joi.number().optional(),
      targetValPercent: Joi.number().optional(),
      targetTestPercent: Joi.number().optional(),
      dataProcessingFile: Joi.string().length(24).hex().optional(), // Assuming ObjectId format
      additionalInfo: Joi.object({
        labels: Joi.array().items(Joi.string()).optional(),
        input: Joi.string().optional(),
        output: Joi.string().optional(),
      }).optional(),
      taskTypes: Joi.array().optional(),
    });
    console.log(req.query);
    // const parsedParams = JSON.parse(req.query);
    const { error } = searchParamsSchema.validate(req.query);
    if (error) {
      console.error(`Error in get-task-types: ${error.details[0].message}`);
      return res.status(422).json({
        message: error.details[0].message,
      });
    }

    next();
  },
  masterInterfaceController.getDataSetId
);

masterInterfaceRouter.get(
  "/get-file",
  (req, res, next) => {
    const searchParamsSchema = Joi.object({
      search: Joi.string().required().allow(""),
      type: Joi.string().optional(),
    });
    console.log(req.query);
    const { error } = searchParamsSchema.validate(req.query);
    if (error) {
      console.error(`Error in get-task-types: ${error.details[0].message}`);
      return res.status(422).json({
        message: error.details[0].message,
      });
    }

    next();
  },
  masterInterfaceController.getFile
);

masterInterfaceRouter.get(
  "/get-models",
  (req, res, next) => {
    const querySchema = Joi.object().keys({
      modelName: Joi.string().required(),
    });
    const { error } = querySchema.validate(req.query);
    if (error) {
      console.error(`Error in get-task-types: ${error.details[0].message}`);
      return res.status(422).json({
        message: error.details[0].message,
      });
    }
    next();
  },
  masterInterfaceController.getModels
);

masterInterfaceRouter.get(
  "/get-model-id",
  (req, res, next) => {
    const searchParamsSchema = Joi.object({
      modelName: Joi.string().optional(),
      modelHfUrl: Joi.string().optional(),
      modelSize: Joi.number().optional(),
      contextWindow: Joi.string().optional().allow(''),
      modelBy: Joi.string().optional(),
      fInstructionTuned: Joi.boolean().optional(),
      modelFamily: Joi.string().optional(),
    });
    console.log(req.query);
    // const parsedParams = JSON.parse(req.query);
    const { error } = searchParamsSchema.validate(req.query);
    if (error) {
      console.error(`Error in getmodelid: ${error.details[0].message}`);
      return res.status(422).json({
        message: error.details[0].message,
      });
    }
    next();
  },
  masterInterfaceController.getModelId
);

masterInterfaceRouter.post(
  "/upsert-model",
  (req, res, next) => {
    const searchParamsSchema = Joi.object({
      modelName: Joi.string().optional(),
      modelHfUrl: Joi.string().optional(),
      modelSize: Joi.number().optional(),
      contextWindow: Joi.string().optional().allow(''),
      modelBy: Joi.string().optional(),
      fInstructionTuned: Joi.boolean().optional(),
      modelFamily: Joi.string().optional(),
      _id: Joi.string().optional().allow(null),
    });
    // const parsedParams = JSON.parse(req.query);
    const { error } = searchParamsSchema.validate(req.body);
    if (error) {
      console.error(`Error in getmodelid: ${error.details[0].message}`);
      return res.status(422).json({
        message: error.details[0].message,
      });
    }
    next();
  },
  masterInterfaceController.upsertModel
);

masterInterfaceRouter.post(
  "/upsert-model-family",
  (req, res, next) => {
    const bodyParamsSchema = Joi.object({
      modelFamilyName: Joi.string().optional(),
      modelBy: Joi.string().optional(),
      // dictSize: Joi.number().optional(),
      modelArch: Joi.string().required(),
      _id: Joi.string().optional().allow(null),
    });
    const { error } = bodyParamsSchema.validate(req.body);
    if (error) {
      console.error(`Error in getmodelid: ${error.details[0].message}`);
      return res.status(422).json({
        message: error.details[0].message,
      });
    }
    next();
  },
  masterInterfaceController.upsertModelFamily
);


masterInterfaceRouter.get(
  "/get-unique-prompt-templates-from-finetuning-tasks",
  (req, res, next) => {
    const queryParamsSchema = Joi.object({
      taskType: Joi.string().required(),
      dataset: Joi.string().required()
    });
    console.log(req.query);
    const { error } = queryParamsSchema.validate(req.query);
    if (error) {
      console.error(`Error in get-task-types: ${error.details[0].message}`);
      return res.status(422).json({
        message: error.details[0].message,
      });
    }

    next();
  },
  masterInterfaceController.getUniquePromptTemplatesFromFinetuningTasks
);

masterInterfaceRouter.get(
  "/get-prompt-template-id",
  (req, res, next) => {
    const searchParamsSchema = Joi.object({
      promptTemplateName: Joi.string().optional().allow(""),
    });
    console.log(req.query);
    // const parsedParams = JSON.parse(req.query);
    const { error } = searchParamsSchema.validate(req.query);
    if (error) {
      console.error(`Error in get-task-types: ${error.details[0].message}`);
      return res.status(422).json({
        message: error.details[0].message,
      });
    }

    next();
  },
  masterInterfaceController.getPromptTemplateId
);

masterInterfaceRouter.get(
  "/get-tokenizer-default-template",
  (req, res, next) => {
    console.log("req.query",req.query);
    const queryParamsSchema = Joi.object({
      modelId: Joi.string().required(),
      modelRepo: Joi.string().required(),
      modelFamily: Joi.string().required(),
    });
    const { error } = queryParamsSchema.validate(req.query);
    if (error) {
      console.error(`Error in getmodelid: ${error.details[0].message}`);
      return res.status(422).json({
        message: error.details[0].message,
      });
    }
    next();
  },
  masterInterfaceController.getTokenizerDefaultTemplate
);

masterInterfaceRouter.post(
  "/upsert-prompt-template",
  (req, res, next) => {
    const bodyParamsSchema = Joi.object({
      _id: Joi.string().optional().allow(null),
      name: Joi.string().required(),
      // For instruction-tuned case
      useTokenizerDefault: Joi.boolean().optional(),
      // For both cases
      promptTemplate: Joi.string().when('useTokenizerDefault', {
        is: true,
        then: Joi.string().optional().allow(null),
        otherwise: Joi.string().required()
      }),
      // For non-instruction-tuned case
      inputVariables: Joi.array().items(Joi.string()).optional(),
      outputVariables: Joi.array().items(Joi.string()).optional(),
      createdBy: Joi.string().optional()
    });

    const { error } = bodyParamsSchema.validate(req.body);
    if (error) {
      console.error(`Error in upsertPromptTemplate: ${error.details[0].message}`);
      return res.status(422).json({
        message: error.details[0].message,
      });
    }
    next();
  },
  masterInterfaceController.upsertPromptTemplate
);

masterInterfaceRouter.get(
  "/get-finetuning-tasks",
  (req, res, next) => {
    const queryParamsSchema = Joi.object({
      searchTerm: Joi.string().optional(),
    });
    const { error } = queryParamsSchema.validate(req.query);
    if (error) {
      console.error(`Error in getmodelid: ${error.details[0].message}`);
      return res.status(422).json({
        message: error.details[0].message,
      });
    }
    next();
  },
  masterInterfaceController.getFinetuningTasks
);

masterInterfaceRouter.post(
  "/upsert-finetuning-task",
  (req, res, next) => {
    const queryParamsSchema = Joi.object({
      _id: Joi.string().optional(),
      priority: Joi.string().optional(),
      taskType: Joi.string().optional(),
      dataset: Joi.string().optional(),
      model: Joi.string().optional(),
      config: Joi.object().optional(),
      promptTemplate: Joi.string().optional(),
      finetuningFile: Joi.string().optional(),
      type:Joi.string().optional(),
      maxRunTime: Joi.number().optional()
    });
    console.log("recived");
    const { error } = queryParamsSchema.validate(req.query);
    if (error) {
      console.error(`Error in getmodelid: ${error.details[0].message}`);
      return res.status(422).json({
        message: error.details[0].message,
      });
    }
    next();
  },
  masterInterfaceController.upsertFinetuningTasks
);

masterInterfaceRouter.post(
  "/upsert-finetuning-file",
  (req, res, next) => {
    const bodySchema = Joi.object({
      fileName: Joi.string().required(),
      fileType: Joi.string().required(),
      bothRequired: Joi.boolean().optional(),
      saveToHf: Joi.boolean().optional(),
      hfUploadRepo: Joi.string().optional()
    });
    const { error } = bodySchema.validate(req.body);
    if (error) {
      console.error(`Error in getmodelid: ${error.details[0].message}`);
      return res.status(422).json({
        message: error.details[0].message,
      });
    }
    next();
  },
  masterInterfaceController.upsertFinetuningFile
);

masterInterfaceRouter.get(
  "/get-finetuning-tasks-config",
  (req, res, next) => {
    const queryParamsSchema = Joi.object({
      searchTerm: Joi.string().optional(),
    });
    const { error } = queryParamsSchema.validate(req.query);
    if (error) {
      console.error(`Error in getmodelid: ${error.details[0].message}`);
      return res.status(422).json({
        message: error.details[0].message,
      });
    }
    next();
  },
  masterInterfaceController.getFinetuningTasksConfig
);

masterInterfaceRouter.get(
  "/get-all-prompt-templates-sortby-dataset-model",
  (req, res, next) => {
    const queryParamsSchema = Joi.object({
      modelName: Joi.string().required(),
      datasetName: Joi.string().required(),
      search: Joi.string().optional().allow("")
    });
    console.log(req.query);
    const { error } = queryParamsSchema.validate(req.query);
    if (error) {
      console.error(`Error in get-task-types: ${error.details[0].message}`);
      return res.status(422).json({
        message: error.details[0].message,
      });
    }

    next();
  },
  masterInterfaceController.getAllPromptTemplatesSortbyDatasetModel
);

masterInterfaceRouter.get(
  "/get-configs",
  (req, res, next) => {
    const queryParamsSchema = Joi.object({
      modelFamilyName: Joi.string().optional(),
      modelSize: Joi.number().optional()
    });
    const { error } = queryParamsSchema.validate(req.query);
    if (error) {
      console.error(`Error in getConfigs: ${error.details[0].message}`);
      return res.status(422).json({
        message: error.details[0].message,
      });
    }
    next();
  },
  masterInterfaceController.getConfigs
);

masterInterfaceRouter.post(
  "/upsert-config",
  (req, res, next) => {
    const bodySchema = Joi.object({
      _id: Joi.string().optional().allow(null),
      config: Joi.string().optional()
    });
    const { error } = bodySchema.validate(req.body);
    if (error) {
      console.error(`Error in getConfigs: ${error.details[0].message}`);
      return res.status(422).json({
        message: error.details[0].message,
      });
    }
    next();
  },
  masterInterfaceController.upsertConfig
);

masterInterfaceRouter.get(
  "/get-prompt-template-editable-status",
  (req, res, next) => {
    const queryParamsSchema = Joi.object({
      promptTemplate: Joi.string().required(),
    });
    const { error } = queryParamsSchema.validate(req.query);
    if (error) {
      console.error(`Error in getConfigs: ${error.details[0].message}`);
      return res.status(422).json({
        message: error.details[0].message,
      });
    }
    next();
  },
  masterInterfaceController.getPromptTemplateEditableStatus
);

masterInterfaceRouter.get(
  "/get-output-templates",
  (req, res, next) => {
    const queryParamsSchema = Joi.object({
      taskType: Joi.string().optional(),
    });
    const { error } = queryParamsSchema.validate(req.query);
    if (error) {
      console.error(`Error in getConfigs: ${error.details[0].message}`);
      return res.status(422).json({
        message: error.details[0].message,
      });
    }
    next();
  },
  masterInterfaceController.getOutputTemplates
);

masterInterfaceRouter.get(
  "/get-finetuning-files",
  (req, res, next) => {
    const queryParamsSchema = Joi.object({
      dataset: Joi.string().optional(),
      model: Joi.string().optional(),
    });
    const { error } = queryParamsSchema.validate(req.query);
    if (error) {
      console.error(`Error in getConfigs: ${error.details[0].message}`);
      return res.status(422).json({
        message: error.details[0].message,
      });
    }
    next();
  },
  masterInterfaceController.getFinetuningFiles
);

masterInterfaceRouter.get(
  "/get-next-finetuning-gpu-task",
  (req, res, next) => {
    const queryParamsSchema = Joi.object({
      systemID: Joi.string().required(),
    });
    const { error } = queryParamsSchema.validate(req.query);
    if (error) {
      console.error(`Error in getConfigs: ${error.details[0].message}`);
      return res.status(422).json({
        message: error.details[0].message,
      });
    }
    next();
  },
  masterInterfaceController.getNextFinetuningGpuTask
);

masterInterfaceRouter.post(
  "/post-finetuning-task-result",
  (req, res, next) => {
    console.log("result");
    const bodySchema = Joi.object({
      taskId: Joi.string().required(),
      finetuningResult: Joi.string().optional(),
      inferenceResults: Joi.string().optional(),
      status: Joi.string().required()
    });
    const { error } = bodySchema.validate(req.body);
    if (error) {
      console.error(`Error in postFinetuningTaskResult: ${error.details[0].message}`);
      return res.status(422).json({
        message: error.details[0].message,
      });
    }
    next();
  },  
  masterInterfaceController.postFinetuningTaskResult
);

masterInterfaceRouter.get(
  "/get-finetuning-results",
  (req, res, next) => {
    const queryParamsSchema = Joi.object({
      page: Joi.number().optional(),
      limit: Joi.number().optional(),
      types: Joi.array().items(Joi.string()).optional(),
    });
    const { error } = queryParamsSchema.validate(req.query);
    if (error) {
      console.error(`Error in getFinetuningResults: ${error.details[0].message}`);
      return res.status(422).json({
        message: error.details[0].message,
      });
    }
    next();
  },
  masterInterfaceController.getFinetuningResults
);
  
  module.exports = masterInterfaceRouter;