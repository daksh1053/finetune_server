from datasets import load_dataset, DatasetDict
from huggingface_hub import login
import json

def columnToChat(datasetName, promptPrefixString, newDatasetRepository, auth_token=None):
    """
    Converts a dataset with 'input'/'output' columns to a chat format suitable for Axolotl's chat_template.
    
    Parameters:
    - datasetName (str or DatasetDict): Either a name of dataset on HF Hub or a DatasetDict object
    - promptPrefixString (str): Template string with {input} placeholder
    - newDatasetRepository (str): Target repository name (or None to not push)
    - auth_token (str, optional): Hugging Face authentication token
    
    Returns:
    - DatasetDict: The processed dataset in chat format compatible with Axolotl
    """
    # Login to Hugging Face if auth_token is provided
    if auth_token:
        login(auth_token)
    
    # Load the dataset if a string is provided, otherwise use the provided dataset
    if isinstance(datasetName, str):
        dataset = load_dataset(datasetName)
    else:
        dataset = datasetName
    
    def processSplit(datasetSplit):
        """Process a single split of the dataset"""
        
        def createConversation(dataPoint):
            """
            Create a conversation entry in the format expected by Axolotl chat_template:
            {"conversations": [{"role": "user", "content": "..."}, {"role": "assistant", "content": "..."}]}
            
            Note: Each message is a simple dict with just role/content - no additional fields
            """
            # Format the user content using the provided template
            userContent = promptPrefixString.format(input=dataPoint['input'])
            
            # Create the conversation list - IMPORTANT: use exactly the keys "role" and "content"
            # and ensure there are no additional fields that might confuse Axolotl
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
            
            # Return with 'conversations' key as expected by Axolotl
            return {"conversations": conversation}
        
        # Determine columns to remove
        remove_cols = []
        for col in ['input', 'output', 'id']:
            if col in datasetSplit.column_names:
                remove_cols.append(col)
        
        # Apply the transformation
        if remove_cols:
            processedSplit = datasetSplit.map(createConversation, remove_columns=remove_cols)
        else:
            processedSplit = datasetSplit.map(createConversation)
        
        return processedSplit
    
    # Process each split in the dataset
    processedDataset = {}
    for split in dataset.keys():
        processedDataset[split] = processSplit(dataset[split])
    
    # Create a new DatasetDict with the processed splits
    finalDataset = DatasetDict(processedDataset)
    
    # Push to Hugging Face Hub if repository name is provided
    if newDatasetRepository:
        finalDataset.push_to_hub(newDatasetRepository)
        print(f"Dataset successfully pushed to {newDatasetRepository}")
    
    # Print a sample to verify the format
    if 'train' in finalDataset and len(finalDataset['train']) > 0:
        print("\nSample of processed dataset (first example):")
        print(json.dumps(finalDataset['train'][0], indent=2))
    
    # Create a JSONL sample file to show how it would look
    if 'train' in finalDataset and len(finalDataset['train']) > 0:
        sample_path = "sample_axolotl_chat.jsonl"
        with open(sample_path, 'w') as f:
            for i, example in enumerate(finalDataset['train']):
                if i >= 5:  # Only write 5 examples
                    break
                f.write(json.dumps(example) + '\n')
        print(f"\nCreated sample JSONL file at {sample_path}")
    
    return finalDataset

# Example usage
if __name__ == "__main__":
    # Example parameters
    summarizationDatasetName = "rohit103/emotion_max_500"
    promptPrefixString = '''Classify the TEXT into exactly one of the following LABELS
["anger", "fear", "joy", "love", "sadness", "surprise"].
### TEXT: {input}
### LABEL:'''
    
    # Replace with your Hugging Face username
    hf_profile = "Daksh1"  
    summarizationNewRepoName = f"{hf_profile}/emotion_chat_format"
    
    # Your Hugging Face auth token (optional)
    auth_token = None  # Replace with your token if needed
    
    # Process and upload the dataset
    summarizationNewDataset = columnToChat(
        summarizationDatasetName, 
        promptPrefixString, 
        summarizationNewRepoName,
        auth_token
    ) 