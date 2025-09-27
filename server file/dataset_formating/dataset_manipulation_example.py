import os
from datasets import load_dataset
from huggingface_hub import login

def manipulate_dataset(dataset_name, auth_token):
    """
    Download, manipulate and save a Hugging Face dataset
    """
    # Login to Hugging Face (required for saving datasets)
    login(auth_token)
    
    # Load the dataset
    dataset = load_dataset(dataset_name)
    

    def process_split(split_dataset):

        instruction = "Classify the TEXT into exactly one of the following LABELS\n[\"anger\", \"fear\", \"joy\", \"love\", \"sadness\", \"surprise\"]."
        split_dataset = split_dataset.add_column("instruction", [instruction] * len(split_dataset))
            
        return split_dataset
    
    # Process each split
    processed_dataset = {}
    for split in dataset.keys():
        processed_dataset[split] = process_split(dataset[split])
    
    # Create a new DatasetDict with the processed splits
    from datasets import DatasetDict
    final_dataset = DatasetDict(processed_dataset)
    
    # Push to the Hub with a new name
    final_dataset.push_to_hub("Daksh1/emotion_max_500_with_instructions")

if __name__ == "__main__":
    # Example usage
    dataset_name = "rohit103/emotion_max_500"  # Replace with your dataset name
    auth_token = os.getenv("HUGGING_FACE_TOKEN")
    if not auth_token:
        raise ValueError("HUGGING_FACE_TOKEN environment variable not set")
    
    manipulate_dataset(dataset_name, auth_token) 