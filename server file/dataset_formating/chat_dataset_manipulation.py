from datasets import load_dataset, DatasetDict
from huggingface_hub import login

def manipulate_chat_dataset(dataset_name, auth_token):
    """
    Download, manipulate and save a Hugging Face chat dataset
    """
    # Login to Hugging Face (required for saving datasets)
    login(auth_token)
    
    # Load the dataset
    dataset = load_dataset(dataset_name)
    
    def process_split(split_dataset):
        # Function to process each message in the conversation
        def process_message(message):
            return {
                'position': message.get('role', '').replace('user', 'seeker').replace('assistant', 'saint'),
                'dialog': message.get('content', '')
            }
        
        # Function to process each conversation
        def process_conversation(example):
            # Process each message in the conversations list
            processed_messages = [process_message(msg) for msg in example['conversations']]
            # Only return the processed messages
            return {'messages': processed_messages}
            
        # Apply the transformation to each conversation and remove the original conversations field
        split_dataset = split_dataset.map(process_conversation, remove_columns=['conversations'])
        return split_dataset
    
    # Process each split
    processed_dataset = {}
    for split in dataset.keys():
        processed_dataset[split] = process_split(dataset[split])
    
    # Create a new DatasetDict with the processed splits
    final_dataset = DatasetDict(processed_dataset)
    
    # Push to the Hub with a new name
    final_dataset.push_to_hub("Daksh1/chatDiffName")

if __name__ == "__main__":
    # Example usage
    dataset_name = "Daksh1/chatFineDataSplit"
    auth_token = "YOUR_HUGGING_FACE_TOKEN"
    
    manipulate_chat_dataset(dataset_name, auth_token) 