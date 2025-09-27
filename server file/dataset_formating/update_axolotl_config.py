import yaml
import sys
import os

def update_axolotl_config(config_path, dataset_name):
    """
    Updates an Axolotl configuration YAML file to use the chat_template strategy
    with our formatted dataset.
    
    Args:
        config_path: Path to the Axolotl YAML config file
        dataset_name: Name of our chat-formatted dataset on HuggingFace
    """
    # Check if the config file exists
    if not os.path.exists(config_path):
        print(f"Error: Configuration file {config_path} not found.")
        return False
    
    # Load the configuration
    with open(config_path, 'r') as f:
        config = yaml.safe_load(f)
    
    # Update dataset settings
    config['datasets'] = [
        {
            'path': dataset_name,
            'type': 'chat',  # Set type to chat for chat_template
            'conversation_template': 'chatml',  # Or use 'zephyr'
            'use_chat_template': True  # Enable chat template formatting
        }
    ]
    
    # Ensure prompt_template strategy is set correctly
    if 'prompt_strategy' in config:
        del config['prompt_strategy']  # Remove any existing prompt strategy
    
    # Save the updated configuration
    updated_path = f"{os.path.splitext(config_path)[0]}_updated.yaml"
    with open(updated_path, 'w') as f:
        yaml.dump(config, f, default_flow_style=False, sort_keys=False)
    
    print(f"Updated configuration saved to {updated_path}")
    print("\nKey changes:")
    print("- Set dataset type to 'chat'")
    print("- Enabled chat_template formatting")
    print("- Set conversation_template to 'chatml' (you may need to adjust this)")
    
    return True

if __name__ == "__main__":
    if len(sys.argv) < 3:
        print("Usage: python update_axolotl_config.py <config_path> <dataset_name>")
        print("Example: python update_axolotl_config.py /content/summarization.yaml Daksh1/samsum_chattemplate_standard")
        sys.exit(1)
    
    config_path = sys.argv[1]
    dataset_name = sys.argv[2]
    
    update_axolotl_config(config_path, dataset_name) 