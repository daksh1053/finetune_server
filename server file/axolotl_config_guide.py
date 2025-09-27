#!/usr/bin/env python3
"""
Guide to Axolotl configuration for the chat-formatted dataset.
This script examines the sample dataset and provides the correct Axolotl config settings.
"""

import json
import yaml
from pathlib import Path

def create_axolotl_config_sample():
    """Create a sample Axolotl config YAML for the chat-formatted dataset"""
    
    # Check if we have a sample JSONL file
    sample_path = Path("sample_axolotl_chat.jsonl")
    if not sample_path.exists():
        print("Sample JSONL file not found. Creating a simple example...")
        # Create a simple example
        example = {
            "conversations": [
                {"role": "user", "content": "Example prompt"},
                {"role": "assistant", "content": "Example response"}
            ]
        }
        with open(sample_path, 'w') as f:
            f.write(json.dumps(example) + '\n')
    
    # Read the first line of the sample file to examine its structure
    with open(sample_path, 'r') as f:
        first_line = f.readline().strip()
        example = json.loads(first_line)
    
    print(f"Dataset example format: {json.dumps(example, indent=2)}")
    
    # Create an Axolotl configuration that matches this format
    config = {
        "base_model": "meta-llama/Llama-2-7b-hf",  # Replace with your model
        "model_type": "LlamaForCausalLM",
        "tokenizer_type": "LlamaTokenizer",
        "is_llama_derived_model": True,
        
        # Dataset configuration
        "datasets": [
            {
                "path": "Daksh1/samsum_max_500_chat",  # Replace with your dataset path
                "type": "json",
                "field": "conversations"
            }
        ],
        
        # Very important: use chat_template prompt strategy
        "prompt_strategy": {
            "name": "chat_template",
            "template_name": "llama-2",  # Change to match your model's template
            "system_message": "You are a helpful assistant."
        },
        
        # Training parameters
        "sequence_len": 4096,
        "sample_packing": True,
        "pad_to_sequence_len": True,
        
        "lora_r": 8,
        "lora_alpha": 16,
        "lora_dropout": 0.05,
        "lora_target_modules": ["q_proj", "v_proj"],
        
        "output_dir": "./outputs/chat-template-finetuned",
        "num_train_epochs": 3,
        "per_device_train_batch_size": 1,
        "gradient_accumulation_steps": 4,
        "gradient_checkpointing": True,
        "learning_rate": 2e-4,
        "optimizer": "adamw_torch",
        "adam_beta2": 0.95,
        "max_grad_norm": 0.3,
        "warmup_ratio": 0.03,
        "lr_scheduler_type": "cosine"
    }
    
    # Save the config to a YAML file
    config_path = Path("axolotl_chat_config.yaml")
    with open(config_path, 'w') as f:
        yaml.dump(config, f, sort_keys=False)
    
    print(f"\nSample Axolotl configuration saved to {config_path}")
    print("\nKey configuration notes:")
    print("1. The prompt_strategy is set to 'chat_template'")
    print("2. The dataset 'field' parameter is set to 'conversations'")
    print("3. The format of each conversation item must have exactly 'role' and 'content' keys")
    print("\nTo use this configuration with Axolotl:")
    print("$ accelerate launch -m axolotl.cli.train axolotl_chat_config.yaml")
    
    print("\nIf you're still getting the 'message_index' error:")
    print("The error suggests Axolotl is trying to pass a 'message_index' parameter to a formatter")
    print("function that doesn't accept it. This could be due to incompatible message formatting.")
    print("\nPossible solutions:")
    print("1. Make sure your dataset format is exactly as shown above")
    print("2. Check that you're using a compatible Axolotl version")
    print("3. You may need to check custom_formatters.py in Axolotl to debug the issue")

if __name__ == "__main__":
    try:
        import yaml
    except ImportError:
        print("Please install pyyaml: pip install pyyaml")
        exit(1)
        
    create_axolotl_config_sample() 