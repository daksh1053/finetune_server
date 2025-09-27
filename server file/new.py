from datasets import load_dataset, DatasetDict
from huggingface_hub import login

def chat_format(dataset_name, auth_token):

    # Login to Hugging Face (required for saving datasets)
    login(auth_token)
    
    # Load the dataset
    dataset = load_dataset(dataset_name)
    
    prompt_template = '''Summarize the TEXT 
### TEXT: {input}
### Summary: 
'''

    def process_split(split_dataset):
 
        def create_conversation(example):
            user_content = prompt_template.format(input=example['input'])
            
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
            return {'messages': messages}
            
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
    final_dataset.push_to_hub("Daksh1/samsum_max_500_chat")

if __name__ == "__main__":
    dataset_name = "Daksh1/samsum_max_500_cleaned"
    auth_token = "" # Replace with your Hugging Face auth token
    
    chat_format(dataset_name, auth_token) 