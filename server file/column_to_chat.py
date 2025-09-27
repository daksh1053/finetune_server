from datasets import load_dataset, DatasetDict
from huggingface_hub import login

def columnToChat(datasetName, promptPrefixString, newDatasetRepository, auth_token=None):
    """
    Converts a dataset with 'input'/'output' columns to a chat format suitable for chat_template.
    
    Parameters:
    - datasetName (str): The name of the source dataset on Hugging Face Hub
    - promptPrefixString (str): Template string with {input} placeholder for formatting the user message
    - newDatasetRepository (str): Target repository name for the processed dataset
    - auth_token (str, optional): Hugging Face authentication token
    
    Returns:
    - DatasetDict: The processed dataset in chat format
    """
    # Login to Hugging Face if auth_token is provided
    if auth_token:
        login(auth_token)
    
    # Load the dataset
    dataset = load_dataset(datasetName)
    
    def processSplit(datasetSplit):
        """Process a single split of the dataset"""
        
        def createConversation(dataPoint):
            """
            Create a conversation entry in the correct format for chat_template:
            {"conversations": [{"role": "user", "content": "..."}, {"role": "assistant", "content": "..."}]}
            """
            # Format the user content using the provided template
            userContent = promptPrefixString.format(input=dataPoint['input'])
            
            # Create the messages list with correct role/content format
            messages = [
                {
                    "role": "user",
                    "content": userContent
                },
                {
                    "role": "assistant",
                    "content": dataPoint['output']
                }
            ]
            
            # Return with 'conversations' key as expected by chat_template
            return {"conversations": messages}
        
        # Apply the transformation to each example and remove the original columns
        processedSplit = datasetSplit.map(
            createConversation,
            remove_columns=['input', 'output'] if 'input' in datasetSplit.column_names else None
        )
        
        return processedSplit
    
    # Process each split in the dataset
    processedDataset = {}
    for split in dataset.keys():
        processedDataset[split] = processSplit(dataset[split])
    
    # Create a new DatasetDict with the processed splits
    finalDataset = DatasetDict(processedDataset)
    
    # Push to Hugging Face Hub
    if newDatasetRepository:
        finalDataset.push_to_hub(newDatasetRepository)
        print(f"Dataset successfully pushed to {newDatasetRepository}")
    
    # Print a sample to verify the format
    if 'train' in finalDataset and len(finalDataset['train']) > 0:
        print("\nSample of processed dataset (first example):")
        import json
        print(json.dumps(finalDataset['train'][0], indent=2))
    
    return finalDataset

# Example usage:
if __name__ == "__main__":
    # Example parameters
    summarizationDatasetName = "rohit103/emotion_max_500"
    promptPrefixString = '''Summarize the TEXT
### TEXT: {input}
### Summary:
'''
    # Replace with your Hugging Face username
    hf_profile = "Daksh1"  
    summarizationNewRepoName = f"{hf_profile}/samsum_max_500_chat"
    
    # Your Hugging Face auth token (optional)
    auth_token = None  # Replace with your token if needed
    
    # Process and upload the dataset
    summarizationNewDataset = columnToChat(
        summarizationDatasetName, 
        promptPrefixString, 
        summarizationNewRepoName,
        auth_token
    ) 