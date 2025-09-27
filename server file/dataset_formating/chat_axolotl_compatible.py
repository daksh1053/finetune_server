import os
from datasets import load_dataset, DatasetDict
from huggingface_hub import login

def create_axolotl_dataset(dataset_name, auth_token, format_type="standard"):
    """
    Create a chat dataset compatible with Axolotl from scratch
    format_type: "standard" or "prompt"
    """
    # Login to Hugging Face
    login(auth_token)
    
    # Load the dataset
    dataset = load_dataset(dataset_name)
    
    PROMPT_TEMPLATE = '''Summarize the TEXT 
### TEXT: {input}
### Summary: 
'''

    def process_split(split_dataset):
        # Function to create a conversation formatted for Axolotl
        def create_conversation(example):
            user_content = (PROMPT_TEMPLATE.format(input=example['input']) 
                         if format_type == "prompt" 
                         else example['input'])
            
            # Create messages with index fields to handle message_index parameter
            messages = [
                {
                    'role': 'user',
                    'content': user_content,
                    'index': 0  # Add index for message_index parameter
                },
                {
                    'role': 'assistant',
                    'content': example['output'],
                    'index': 1  # Add index for message_index parameter
                }
            ]
            
            # Use 'conversations' key as Axolotl expects
            return {'conversations': messages}
            
        # Apply the transformation and remove the original columns
        split_dataset = split_dataset.map(
            create_conversation, 
            remove_columns=['input', 'output', 'id']
        )
        return split_dataset
    
    # Process each split
    processed_dataset = {}
    for split in dataset.keys():
        processed_dataset[split] = process_split(dataset[split])
    
    # Create a new DatasetDict with the processed splits
    final_dataset = DatasetDict(processed_dataset)
    
    # Push to the Hub with a new name
    output_name = f"Daksh1/samsum_axolotl_compatible_{format_type}" 
    final_dataset.push_to_hub(output_name)
    print(f"Dataset pushed to {output_name}")
    return output_name

if __name__ == "__main__":
    # Example usage
    dataset_name = "Daksh1/samsum_max_500_cleaned"
    auth_token = os.getenv("HUGGING_FACE_TOKEN")
    if not auth_token:
        raise ValueError("HUGGING_FACE_TOKEN environment variable not set")
    
    # Create both dataset versions
    create_axolotl_dataset(dataset_name, auth_token, "standard")
    create_axolotl_dataset(dataset_name, auth_token, "prompt") 