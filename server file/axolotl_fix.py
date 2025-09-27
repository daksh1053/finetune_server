from datasets import load_dataset, DatasetDict
from huggingface_hub import login
import json

def columnToChat(datasetName, promptPrefixString, newDatasetRepository, auth_token=None):
    """
    Converts a dataset with 'input'/'output' columns to a chat format suitable 
    for Axolotl's chat_template that avoids the message_index error.
    """
    # Login to Hugging Face if auth_token is provided
    if auth_token:
        login(auth_token)
    
    # Load the dataset
    if isinstance(datasetName, str):
        dataset = load_dataset(datasetName)
    else:
        dataset = datasetName
    
    def processSplit(datasetSplit):
        def createConversation(dataPoint):
            # Format user message
            userContent = promptPrefixString.format(input=dataPoint['input'])
            
            # IMPORTANT: Make sure each message has ONLY 'role' and 'content' keys
            # Any additional keys or nested structures can cause the message_index error
            conversation = [
                {
                    "role": "user",
                    "content": userContent
                },
                {
                    "role": "assistant", 
                    "content": dataPoint['output']
                }
            ]
            
            # Return with 'conversations' key for chat_template
            return {"conversations": conversation}
        
        # Get columns to remove
        columns_to_remove = [col for col in ['input', 'output', 'id'] 
                             if col in datasetSplit.column_names]
        
        # Process the dataset
        if columns_to_remove:
            return datasetSplit.map(createConversation, remove_columns=columns_to_remove)
        else:
            return datasetSplit.map(createConversation)
    
    # Process each split
    processedDataset = {}
    for split in dataset.keys():
        processedDataset[split] = processSplit(dataset[split])
    
    # Create final dataset
    finalDataset = DatasetDict(processedDataset)
    
    # Generate a jsonl file to see the exact format
    if 'train' in finalDataset and len(finalDataset['train']) > 0:
        sample_file = "axolotl_sample.jsonl"
        with open(sample_file, "w") as f:
            for i, example in enumerate(finalDataset['train']):
                if i >= 3:  # Just write 3 examples
                    break
                f.write(json.dumps(example) + "\n")
        print(f"Saved sample to {sample_file}")
        
        # Display the first example
        print("\nSample format:")
        print(json.dumps(finalDataset['train'][0], indent=2))
    
    # Push to Hub if requested
    if newDatasetRepository:
        finalDataset.push_to_hub(newDatasetRepository)
        print(f"Dataset pushed to {newDatasetRepository}")
        
    # Show Axolotl config tips
    print("\nTo use this dataset with Axolotl:")
    print("1. In your Axolotl config YAML, set:")
    print(f"""
datasets:
  - path: "{newDatasetRepository or 'your-dataset-path'}"
    type: "json" 
    field: "conversations"

prompt_strategy:
    name: "chat_template"
    template_name: "llama-2"  # or appropriate for your model
""")
    print("2. Make sure you're using compatible versions of Axolotl and transformers")
    
    return finalDataset

# Add an alternative function for direct conversion
def create_chat_dataset_jsonl(input_file, output_file, prompt_template):
    """
    Create a chat-formatted JSONL file directly (bypassing Axolotl's processing)
    
    Args:
        input_file: Path to input data with 'input' and 'output' fields
        output_file: Path to save the chat-formatted JSONL
        prompt_template: Template with {input} placeholder
    """
    # Load data from file
    with open(input_file, 'r') as f:
        data = json.load(f)
    
    # Convert to chat format
    with open(output_file, 'w') as f:
        for item in data:
            # Format the conversation
            chat_item = {
                "conversations": [
                    {
                        "role": "user",
                        "content": prompt_template.format(input=item['input'])
                    },
                    {
                        "role": "assistant",
                        "content": item['output']
                    }
                ]
            }
            f.write(json.dumps(chat_item) + "\n")
    
    print(f"Converted dataset saved to {output_file}")

if __name__ == "__main__":
    summarizationDatasetName = "rohit103/emotion_max_500"
    promptPrefixString = '''Classify the TEXT into exactly one of the following LABELS
["anger", "fear", "joy", "love", "sadness", "surprise"].
### TEXT: {input}
### LABEL:'''
    
    # Replace with your Hugging Face username
    hf_profile = "Daksh1"  
    new_repo_name = f"{hf_profile}/emotion_axolotl_compatible"
    
    # Process the dataset
    columnToChat(summarizationDatasetName, promptPrefixString, new_repo_name) 