const path = require('path');
const fs = require('fs').promises;

// Default configurations for finetuning
const DEFAULT_FINETUNING_CONFIG = {
  evalSize: '0.001',
  sequence_len: '1024',
  adapter: 'lora',
  lora_r: '8',
  lora_alpha: '16',
  gradient_accumulation_step: '4',
  micro_batch_size: '4',
  num_epochs: '3',
  lr_scheduler: 'cosine',
  learning_rate: '2e-4',
  train_on_input: 'true',
  warmup_step: '1',
  max_steps: '1',
  special_tokens: '',
  loadIn8bit: 'false',
  loadIn4bit: 'true',
  strict: 'false',
  samplePacking: 'false',
  evalSamplePacking: 'false',
  padToSequenceLen: 'true',
  loraDropout: '0.1',
  loraTargetLinear: 'true',
  optimizerName: 'paged_adamw_8bit',
  groupByLength: 'false',
  bf16: 'false',
  fp16: 'true',
  tf32: 'false',
  gradientCheckpointing: 'true',
  flashAttention: 'false',
  xformersAttention: 'false',
  sdpAttention: 'true',
  evalsPerEpoch: '1',
  savesPerEpoch: '1',
  weightDecay: '0.0'
};


// Helper function to format special tokens for YAML
const formatSpecialTokens = (tokens) => {
  if (!tokens) return '';
  
  const tokenLines = [];
  const tokenEntries = tokens.split('\n').map(line => line.trim()).filter(Boolean);
  
  for (const entry of tokenEntries) {
    if (entry.includes(':')) {
      const [key, value] = entry.split(':').map(part => part.trim());
      tokenLines.push(`${key}: ${value}`);  // Removed extra indentation and \n
    }
  }
  
  return tokenLines.join('\n');  // Join with newline instead of \n string
};

const constructFinetuningPythonFile = async ({
  modelHfUrl,
  datasetPath,
  datasetObj,
  promptTemplateObj,
  taskName,
  hfUploadRepo,
  config = {}
}) => {
  try {
    console.log("\n\n\n\n");
    console.log("modelHfUrl", modelHfUrl);
    console.log("datasetPath", datasetPath);
    console.log("datasetObj", datasetObj);
    console.log("promptTemplateObj", promptTemplateObj);
    console.log("config", config);
    
    if (!datasetObj.isInstructionTuned) {
      // Extract all variables from the prompt template using regex
      const variableRegex = /{([^{}]+)}/g;
      const matches = promptTemplateObj.promptTemplate.match(variableRegex) || [];
      const templateVariables = matches.map(match => match.slice(1, -1));

      console.log("templateVariables", templateVariables);
      
      
      // Standard dataset columns
      const standardColumns = [
        datasetObj.inputColumn || 'input',
        datasetObj.instructionColumn || 'instruction'
      ];
      console.log("standardColumns", standardColumns);
      // Check if there are any variables that aren't standard columns
      const hasCustomVariables = templateVariables.some(variable => !standardColumns.includes(variable));

      console.log("hasCustomVariables", hasCustomVariables);

      if (hasCustomVariables) {
        // Read the multi-variable template
        console.log("\n\nMulti Var\n");
        const multiVarTemplate = await fs.readFile(
          path.join(__dirname, '../finetuningAxolotlTemplate/finetuneAxolotlMultiVariable.py'),
          'utf8'
          );

        // Create preprocessing code for multi-variable case
        const preprocessingCode = `
import re
dataset = load_dataset("${datasetPath}")
df = pd.DataFrame(dataset['train'])

template = """${promptTemplateObj.promptTemplate}"""

template = re.sub(r"{{", r"{", template)
template = re.sub(r"}}", r"}", template)


output_variables = ${JSON.stringify(promptTemplateObj.outputVariables || [])}

def find_first_output_var_position(template_text, output_vars):
    positions = []
    for var in output_vars:
        var_pattern = "{" + var + "}"
        pos = template_text.find(var_pattern)
        if pos != -1:
            positions.append(pos)
    return min(positions) if positions else -1

split_position = find_first_output_var_position(template, output_variables)
if split_position != -1:
    instruction_part = template[:split_position].strip()
    output_part = template[split_position:].strip()
else:
    instruction_part = template.strip()
    output_part = ""

processed_data = []
for _, row in df.iterrows():
    instruction = instruction_part.format(**row)
    output = output_part.format(**row)
    processed_data.append({
        "instruction": instruction,
        "input": "",
        "output": output
    })

save_path = "preprocessed.jsonl"
with open(save_path, "w") as f:
    for item in processed_data:
        f.write(json.dumps(item) + "\\n")
`;
        


        // Merge provided config with defaults
        const finalConfig = {
          ...DEFAULT_FINETUNING_CONFIG,
          ...config
        };

        // Replace placeholders in multi-variable template
        const pythonScript = multiVarTemplate
          .replace('{{preprocessing}}', preprocessingCode)
          .replace('{{base_model}}', modelHfUrl || '')
          .replace('{{eval_size}}', finalConfig.evalSize || DEFAULT_FINETUNING_CONFIG.evalSize)
          .replace('{{sequence_len}}', finalConfig.sequence_len || DEFAULT_FINETUNING_CONFIG.sequence_len)
          .replace('{{adapter}}', finalConfig.adapter || DEFAULT_FINETUNING_CONFIG.adapter)
          .replace('{{lora_r}}', finalConfig.lora_r || DEFAULT_FINETUNING_CONFIG.lora_r)
          .replace('{{lora_alpha}}', finalConfig.lora_alpha || DEFAULT_FINETUNING_CONFIG.lora_alpha)
          .replace('{{gradient_accumulation_step}}', finalConfig.gradient_accumulation_step || DEFAULT_FINETUNING_CONFIG.gradient_accumulation_step)
          .replace('{{micro_batch_size}}', finalConfig.micro_batch_size || DEFAULT_FINETUNING_CONFIG.micro_batch_size)
          .replace('{{num_epochs}}', finalConfig.num_epochs || DEFAULT_FINETUNING_CONFIG.num_epochs)
          .replace('{{lr_scheduler}}', finalConfig.lr_scheduler || DEFAULT_FINETUNING_CONFIG.lr_scheduler)
          .replace('{{learning_rate}}', finalConfig.learning_rate || DEFAULT_FINETUNING_CONFIG.learning_rate)
          .replace('{{train_on_input}}', finalConfig.train_on_input || DEFAULT_FINETUNING_CONFIG.train_on_input)
          .replace('{{warmup_step}}', finalConfig.warmup_step || DEFAULT_FINETUNING_CONFIG.warmup_step)
          .replace('{{max_steps}}', finalConfig.max_steps || DEFAULT_FINETUNING_CONFIG.max_steps)
          .replace('{{special_tokens}}', finalConfig.special_tokens || DEFAULT_FINETUNING_CONFIG.special_tokens)
          .replace(/{{task_name}}/g, taskName || 'default_task')
          .replace('{{hub_repo_name}}', hfUploadRepo || '')
          .replace('{{tokenizer_hub_repo_name}}', hfUploadRepo || '');

        return pythonScript;

      } else {
        // Read the base template for simple cases
        console.log("\n\nBase Template\n");
        const baseTemplate = await fs.readFile(
          path.join(__dirname, '../finetuningAxolotlTemplate/finetuneAxolotlBaseScript.py'),
          'utf8'
        );

        // Merge provided config with defaults
        const finalConfig = {
          ...DEFAULT_FINETUNING_CONFIG,
          ...config
        };

        // Clean and escape the prompt template for YAML
        const cleanTemplate = promptTemplateObj.promptTemplate
          .replace(/"/g, '\\"')  // Escape double quotes
          .trim();

        // Replace placeholders in base template
        const pythonScript = baseTemplate
          .replace('{{base_model}}', modelHfUrl || '')
          .replace('{{dataset_path}}', datasetPath || '')
          .replace('{{field_instruction}}', datasetObj.instructionColumn || 'instruction')
          .replace('{{field_input}}', datasetObj.inputColumn || 'input')
          .replace('{{field_output}}', datasetObj.outputColumn || 'output')
          .replace('{{format}}', cleanTemplate)
          .replace('{{eval_size}}', finalConfig.evalSize || DEFAULT_FINETUNING_CONFIG.evalSize)
          .replace('{{sequence_len}}', finalConfig.sequence_len || DEFAULT_FINETUNING_CONFIG.sequence_len)
          .replace('{{adapter}}', finalConfig.adapter || DEFAULT_FINETUNING_CONFIG.adapter)
          .replace('{{lora_r}}', finalConfig.lora_r || DEFAULT_FINETUNING_CONFIG.lora_r)
          .replace('{{lora_alpha}}', finalConfig.lora_alpha || DEFAULT_FINETUNING_CONFIG.lora_alpha)
          .replace('{{gradient_accumulation_step}}', finalConfig.gradient_accumulation_step || DEFAULT_FINETUNING_CONFIG.gradient_accumulation_step)
          .replace('{{micro_batch_size}}', finalConfig.micro_batch_size || DEFAULT_FINETUNING_CONFIG.micro_batch_size)
          .replace('{{num_epochs}}', finalConfig.num_epochs || DEFAULT_FINETUNING_CONFIG.num_epochs)
          .replace('{{lr_scheduler}}', finalConfig.lr_scheduler || DEFAULT_FINETUNING_CONFIG.lr_scheduler)
          .replace('{{learning_rate}}', finalConfig.learning_rate || DEFAULT_FINETUNING_CONFIG.learning_rate)
          .replace('{{train_on_input}}', finalConfig.train_on_input || DEFAULT_FINETUNING_CONFIG.train_on_input)
          .replace('{{warmup_step}}', finalConfig.warmup_step || DEFAULT_FINETUNING_CONFIG.warmup_step)
          .replace('{{max_steps}}', finalConfig.max_steps || DEFAULT_FINETUNING_CONFIG.max_steps)
          .replace('{{special_tokens}}', finalConfig.special_tokens || DEFAULT_FINETUNING_CONFIG.special_tokens)
          .replace(/{{task_name}}/g, taskName || 'default_task')
          .replace('{{hub_repo_name}}', hfUploadRepo || '')
          .replace('{{tokenizer_hub_repo_name}}', hfUploadRepo || '');

        return pythonScript;
      };
    } else{
      const instructTunedTemplate = await fs.readFile(
        path.join(__dirname, '../finetuningAxolotlTemplate/finetuneInstructTuned.py'),
        'utf8'
      );

      // Merge provided config with defaults
      const finalConfig = {
        ...DEFAULT_FINETUNING_CONFIG,
        ...config
      };

      // Set chat template configuration based on promptTemplateObj
      const chatTemplateConfig = promptTemplateObj.useDefaultTemplate 
        ? {
            chat_template: 'tokenizer_default',
            chat_template_jinja: ''
          }
        : {
            chat_template: 'jinja',
            chat_template_jinja: ` ${promptTemplateObj.promptTemplate
              .split('\n')
              .map(line => line.trim())
              .map(line => `${line}`)  // Extra indentation for YAML block
              .join('\n')}`
          };

      // Set default message fields and roles if not provided in config
      const messageConfig = {
        field_messages: config.field_messages || 'messages',
        message_field_role: config.message_field_role || 'role',
        message_field_content: config.message_field_content || 'content',
        roles_user: config.roles_user || '["human", "user"]',
        roles_assistant: config.roles_assistant || '["gpt", "assistant"]',
        roles_system: config.roles_system || '["system"]',
        roles_tool: config.roles_tool || '["tool"]'
      };

      // Format special tokens
      const formattedSpecialTokens = formatSpecialTokens(finalConfig.special_tokens);
      


      // Replace placeholders in template
      const pythonScript = instructTunedTemplate
        .replace('{{base_model}}', modelHfUrl || '')
        .replace('{{dataset_path}}', datasetPath || '')
        .replace('{{chat_template}}', chatTemplateConfig.chat_template)
        .replace('{{chat_template_jinja}}', chatTemplateConfig.chat_template_jinja)
        .replace('{{field_messages}}', datasetObj.fieldMessages)
        .replace('{{message_field_role}}', datasetObj.messageFieldRole)
        .replace('{{message_field_content}}', datasetObj.messageFieldContent)
        .replace('{{roles_user}}', datasetObj.userRoleName)
        .replace('{{roles_assistant}}', datasetObj.assistantRoleName)
        .replace('{{roles_system}}', datasetObj.system )
        .replace('{{roles_tool}}', datasetObj.tool )
        .replace('{{eval_size}}', finalConfig.evalSize || DEFAULT_FINETUNING_CONFIG.evalSize)
        .replace('{{sequence_len}}', finalConfig.sequence_len || DEFAULT_FINETUNING_CONFIG.sequence_len)
        .replace('{{adapter}}', finalConfig.adapter || DEFAULT_FINETUNING_CONFIG.adapter)
        .replace('{{lora_r}}', finalConfig.lora_r || DEFAULT_FINETUNING_CONFIG.lora_r)
        .replace('{{lora_alpha}}', finalConfig.lora_alpha || DEFAULT_FINETUNING_CONFIG.lora_alpha)
        .replace('{{gradient_accumulation_step}}', finalConfig.gradient_accumulation_step || DEFAULT_FINETUNING_CONFIG.gradient_accumulation_step)
        .replace('{{micro_batch_size}}', finalConfig.micro_batch_size || DEFAULT_FINETUNING_CONFIG.micro_batch_size)
        .replace('{{num_epochs}}', finalConfig.num_epochs || DEFAULT_FINETUNING_CONFIG.num_epochs)
        .replace('{{lr_scheduler}}', finalConfig.lr_scheduler || DEFAULT_FINETUNING_CONFIG.lr_scheduler)
        .replace('{{learning_rate}}', finalConfig.learning_rate || DEFAULT_FINETUNING_CONFIG.learning_rate)
        .replace('{{train_on_input}}', finalConfig.train_on_input || DEFAULT_FINETUNING_CONFIG.train_on_input)
        .replace('{{warmup_step}}', finalConfig.warmup_step || DEFAULT_FINETUNING_CONFIG.warmup_step)
        .replace('{{max_steps}}', finalConfig.max_steps || DEFAULT_FINETUNING_CONFIG.max_steps)
        .replace('{{special_tokens}}', formattedSpecialTokens)
        .replace(/{{task_name}}/g, taskName || 'default_task')
        .replace('{{hub_repo_name}}', hfUploadRepo || '')
        .replace('{{tokenizer_hub_repo_name}}', hfUploadRepo || '');

      return pythonScript;
    }
  } catch (error) {
    console.error('Error constructing finetuning Python file:', error);
    throw error;
  }
};

module.exports = constructFinetuningPythonFile; 