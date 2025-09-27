const path = require('path');
const fs = require('fs').promises;

// Default configurations for inference
const DEFAULT_INFERENCE_CONFIG = {
  base_model: '',
  inference_type: 'stock',
  lora_adapter: '',
  max_sequence_length: '2048',
  lora_rank: '-1',
  temperature: '0.7',
  max_tokens: '2048',
  lora_repository_id: '',
  dataset_name: '',
  prompt_template: '',
  dataset_part: 'test',
  data_type: 'string',
  output_variables: []
};

const constructInferencePythonFile = async ({
  modelObj,
  datasetPath,
  datasetObj,
  promptTemplateObj,
  taskName,
  hfUploadRepo,
  config
}) => {
  try {
    // Read the base template
    const baseTemplate = await fs.readFile(
      path.join(__dirname, '../finetuningAxolotlTemplate/vllmBaseTemplate.py'),
      'utf8'
    );

    // Merge provided config with defaults
    const finalConfig = {
      ...DEFAULT_INFERENCE_CONFIG,
      base_model: modelObj.modelHfUrl || '', 
      use_lora_adapter: config.use_lora_adapter || DEFAULT_INFERENCE_CONFIG.lora_adapter,                   
      use_quantised: config.use_quantised || DEFAULT_INFERENCE_CONFIG.use_quantised,
      max_sequence_length: config.max_sequence_length || DEFAULT_INFERENCE_CONFIG.max_sequence_length,
      lora_rank: config.lora_rank || DEFAULT_INFERENCE_CONFIG.lora_rank,
      temperature: config.temperature || DEFAULT_INFERENCE_CONFIG.temperature,
      max_tokens: config.max_tokens || DEFAULT_INFERENCE_CONFIG.max_tokens, 
      lora_repository_id: config.lora_repository_id || '',
      dataset_name: datasetPath || '',
      prompt_template: promptTemplateObj.promptTemplate || '',
      dataset_part: datasetObj.targetTestSelection || DEFAULT_INFERENCE_CONFIG.dataset_part,
      is_instruction_tuned: modelObj.fInstructionTuned,
      output_variables: promptTemplateObj.outputVariables || []
    };

    // Replace placeholders with actual values
    const pythonScript = baseTemplate
      .replace('{{base_model}}', finalConfig.base_model)
      .replace('{{use_lora_adapter}}', finalConfig.use_lora_adapter ? 'True' : 'False')
      .replace('{{use_quantised}}', finalConfig.use_quantised ? 'True' : 'False')
      .replace('{{max_sequence_length}}', finalConfig.max_sequence_length)
      .replace('{{lora_rank}}', finalConfig.lora_rank)
      .replace('{{temperature}}', finalConfig.temperature)
      .replace('{{max_tokens}}', finalConfig.max_tokens)
      .replace('{{lora_repository_id}}', finalConfig.lora_repository_id)
      .replace('{{dataset_name}}', finalConfig.dataset_name)
      .replace('{{prompt_template}}', finalConfig.prompt_template)
      .replace('{{dataset_part}}', finalConfig.dataset_part)
      .replace('{{data_type}}', finalConfig.data_type)
      .replace('{{is_instruction_tuned}}', finalConfig.is_instruction_tuned ? 'True' : 'False')
      .replace('{{output_variables}}', JSON.stringify(finalConfig.output_variables));

    return pythonScript;
  } catch (error) {
    console.error('Error constructing inference Python file:', error);
    throw error;
  }
};

module.exports = constructInferencePythonFile; 