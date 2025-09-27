from datasets import load_dataset, DatasetDict
from huggingface_hub import login

def manipulate_chat_dataset(dataset_name, auth_token, format_type="standard"):
    """
    Download, manipulate and save a Hugging Face dataset into a chat format
    format_type: "standard" or "prompt"
    """
    # Login to Hugging Face (required for saving datasets)
    login(auth_token)
    
    # Load the dataset
    dataset = load_dataset(dataset_name)
    
    EMOTION_PROMPT = '''Summarize the TEXT 
### TEXT: {input}
### Summary: 
'''

    def process_split(split_dataset):
        # Function to create a conversation from input and output
        def create_conversation(example):
            user_content = (EMOTION_PROMPT.format(input=example['input']) 
                          if format_type == "prompt" 
                          else example['input'])
            
            # Using the format Axolotl expects
            messages = [
                {
                    'role': 'user',
                    'content': user_content
                },
                {
                    'role': 'assistant',
                    'content': example['output']
                }
            ]
            # Keep as 'conversations' since that's what Axolotl is looking for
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
    output_name = f"Daksh1/samsum_max_500_chat_axolotl_{format_type}" 
    final_dataset.push_to_hub(output_name)

if __name__ == "__main__":
    # Example usage
    dataset_name = "Daksh1/samsum_max_500_cleaned"
    auth_token = "YOUR_HUGGING_FACE_TOKEN"
    
    # Create both dataset versions
    manipulate_chat_dataset(dataset_name, auth_token, "standard")  # Creates standard format
    manipulate_chat_dataset(dataset_name, auth_token, "prompt")    # Creates prompt format 