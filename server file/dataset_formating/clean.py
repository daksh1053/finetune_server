from datasets import load_dataset, DatasetDict, Features, Value
from huggingface_hub import login
import pandas as pd

def clean_dataset(dataset_name, auth_token, max_examples=10000):
    """
    Clean a Hugging Face dataset by ensuring consistent data types and truncating to max_examples
    """
    # Login to Hugging Face
    login(auth_token)
    
    # Load the dataset
    print(f"Loading dataset: {dataset_name}")
    dataset = load_dataset(dataset_name)
    
    def clean_split(split_dataset):
        # Truncate the dataset if needed
        if len(split_dataset) > max_examples:
            print(f"Truncating split from {len(split_dataset)} to {max_examples} examples")
            split_dataset = split_dataset.select(range(max_examples))
        
        # Convert to pandas for easier manipulation
        df = pd.DataFrame(split_dataset)
        
        # Function to ensure consistent data types
        def ensure_consistent_types(row):
            # Ensure all fields are strings and clean any special characters
            input_text = str(row.get('input', '')).strip()
            output_text = str(row.get('output', '')).strip()
            id_value = str(row.get('id', '')).strip()
            
            return {
                'input': input_text,
                'output': output_text,
                'id': id_value
            }
        
        # Apply cleaning to each row
        cleaned_data = [ensure_consistent_types(row) for _, row in df.iterrows()]
        
        # Define features schema
        features = Features({
            'input': Value('string'),
            'output': Value('string'),
            'id': Value('string')
        })
        
        # Convert back to dataset with explicit schema
        from datasets import Dataset
        return Dataset.from_pandas(pd.DataFrame(cleaned_data), features=features)
    
    # Process each split
    cleaned_dataset = {}
    for split in dataset.keys():
        print(f"Cleaning {split} split...")
        cleaned_dataset[split] = clean_split(dataset[split])
    
    # Create a new DatasetDict with the cleaned splits
    final_dataset = DatasetDict(cleaned_dataset)
    
    # Push to the Hub with a new name in your namespace
    print("Uploading cleaned dataset...")
    cleaned_name = "Daksh1/samsum_max_500_cleaned"
    final_dataset.push_to_hub(cleaned_name)
    print(f"Dataset cleaning completed and uploaded successfully to {cleaned_name}!")

if __name__ == "__main__":
    # Example usage
    dataset_name = "rohit103/samsum_max_500"
    auth_token = ""
    
    clean_dataset(dataset_name, auth_token)
