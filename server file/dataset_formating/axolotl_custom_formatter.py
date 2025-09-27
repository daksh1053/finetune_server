from datasets import load_dataset, DatasetDict
from huggingface_hub import login

def create_axolotl_compatible_dataset(dataset_name, auth_token):
    """
    Create a version of the dataset that is compatible with Axolotl's chat format requirements
    """
    # Login to Hugging Face
    login(auth_token)
    
    # Load the dataset
    dataset = load_dataset(dataset_name)
    
    def process_split(split_dataset):
        # Properly format each conversation for Axolotl
        def format_for_axolotl(example):
            # Each message needs an index field that can be used by the formatter
            # This is to fix the "message_index" parameter error
            messages = []
            for i, msg in enumerate(example['conversations']):
                # Add an index field to each message
                msg_with_index = dict(msg)
                msg_with_index['index'] = i
                messages.append(msg_with_index)
            
            # Return the updated conversations
            return {'conversations': messages}
        
        # Apply the transformation
        processed_dataset = split_dataset.map(format_for_axolotl)
        return processed_dataset
    
    # Process each split
    processed_splits = {}
    for split in dataset.keys():
        processed_splits[split] = process_split(dataset[split])
    
    # Create a new DatasetDict with the processed splits
    final_dataset = DatasetDict(processed_splits)
    
    # Push to the Hub with a new name
    output_name = f"{dataset_name}_axolotl_fixed"
    final_dataset.push_to_hub(output_name)
    print(f"Dataset pushed to {output_name}")
    return output_name

if __name__ == "__main__":
    # Example usage - run on the dataset you created previously
    dataset_name = "Daksh1/samsum_max_500_chat_axolotl_standard"
    auth_token = "YOUR_HUGGING_FACE_TOKEN"
    
    new_dataset = create_axolotl_compatible_dataset(dataset_name, auth_token)
    print(f"Created Axolotl-compatible dataset: {new_dataset}") 