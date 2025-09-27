import os
import torch
import yaml
from transformers import AutoModelForCausalLM, AutoTokenizer



# Set Hugging Face token
hf_token = os.getenv("HUGGING_FACE_TOKEN")
if not hf_token:
    raise ValueError("HUGGING_FACE_TOKEN environment variable not set")
os.environ["HF_TOKEN"] = hf_token

# Check GPU availability
if not torch.cuda.is_available():
    raise RuntimeError("No GPU available. This script requires a GPU to run.")


# Define the YAML configuration
yaml_string = """
base_model: {{base_model}}

load_in_8bit: false
load_in_4bit: true
strict: false

datasets:
  - path: {{dataset_path}}
    type: chat_template
    chat_template: {{chat_template}}
      
    field_messages: {{field_messages}}
    message_field_role: {{message_field_role}}
    message_field_content: {{message_field_content}}

    roles:
      user: {{roles_user}}
      assistant: {{roles_assistant}}
      system: {{roles_system}}
      tool: {{roles_tool}}

dataset_prepared_path: last_run_prepared
val_set_size: {{eval_size}}
output_dir: ./fine-tuned-model

sequence_len: {{sequence_len}}
sample_packing: false
eval_sample_packing: false
pad_to_sequence_len: true

adapter: {{adapter}}
lora_model_dir:
lora_r: {{lora_r}}
lora_alpha: {{lora_alpha}}
lora_dropout: 0.1
lora_target_linear: true
lora_fan_in_fan_out:

wandb_project:
wandb_entity:
wandb_watch:
wandb_name:
wandb_log_model:

gradient_accumulation_steps: {{gradient_accumulation_step}}
micro_batch_size: {{micro_batch_size}}
num_epochs: {{num_epochs}}
optimizer: paged_adamw_8bit
lr_scheduler: {{lr_scheduler}}
learning_rate: {{learning_rate}}

train_on_inputs: {{train_on_input}}
group_by_length: false
bf16: false 
fp16: true
tf32: false

gradient_checkpointing: true
early_stopping_patience:
resume_from_checkpoint:
logging_steps: 1
flash_attention: false
xformers_attention: false
sdp_attention: true

warmup_steps: {{warmup_step}}
max_steps: {{max_steps}}
evals_per_epoch: 1
eval_table_size:
saves_per_epoch: 1
debug:
deepspeed:
weight_decay: 0.0
fsdp:
fsdp_config:
special_tokens: 
    {{special_tokens}}
"""

yaml_dict = yaml.safe_load(yaml_string)

if yaml_dict["datasets"][0]["chat_template"] == 'jinja':
    yaml_dict["datasets"][0]['chat_template_jinja']  = """{{chat_template_jinja}}"""
# Specify your file path
file_path = '{{task_name}}_config.yaml'

# Write the YAML file
with open(file_path, 'w') as file:
    yaml.dump(yaml_dict, file)

# Train the model using axolotl
os.system('accelerate launch -m axolotl.cli.train {{task_name}}_config.yaml > {{task_name}}_output.txt 2>&1')

# Load and push the fine-tuned model to Hugging Face Hub
model = AutoModelForCausalLM.from_pretrained('./fine-tuned-model')
tokenizer = AutoTokenizer.from_pretrained('./fine-tuned-model')

# Push to Hugging Face Hub
model.push_to_hub("{{hub_repo_name}}")
tokenizer.push_to_hub("{{tokenizer_hub_repo_name}}") 