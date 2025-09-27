import os
from datasets import load_dataset, DatasetDict
from huggingface_hub import login
import json

def create_axolotl_chat_dataset(dataset_name, auth_token, format_type="standard"):
    """
    Create a dataset specifically formatted for Axolotl's chat_template strategy
    
    Format needs to be exactly:
    {"conversations": [{"role": "...", "content": "..."}]}
    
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
        # Function to create a conversation formatted for Axolotl chat_template
        def create_conversation(example):
            user_content = (PROMPT_TEMPLATE.format(input=example['input']) 
                         if format_type == "prompt" 
                         else example['input'])
            
            # Format according to Axolotl chat_template expectations
            # - Simple list of role/content dicts without extra fields
            messages = [
                {
                    "role": "user",
                    "content": user_content
                },
                {
                    "role": "assistant",
                    "content": example['output']
                }
            ]
            
            # Use 'conversations' key as Axolotl chat_template expects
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
    output_name = f"Daksh1/samsum_chattemplate_{format_type}" 
    final_dataset.push_to_hub(output_name)
    
    # Also print a sample in the expected format
    if 'train' in final_dataset:
        first_example = final_dataset['train'][0]
        print("\nSample formatted output:")
        print(json.dumps(first_example, indent=2))
    
    print(f"\nDataset pushed to {output_name}")
    return output_name

if __name__ == "__main__":
    # Example usage
    dataset_name = "Daksh1/samsum_max_500_cleaned"
    auth_token = os.getenv("HUGGING_FACE_TOKEN")
    if not auth_token:
        raise ValueError("HUGGING_FACE_TOKEN environment variable not set")
    
    # Create both dataset versions
    create_axolotl_chat_dataset(dataset_name, auth_token, "standard")
    create_axolotl_chat_dataset(dataset_name, auth_token, "prompt") 