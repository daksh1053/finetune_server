from datasets import load_dataset
import json
import sys

def debug_dataset_format():
    """
    Loads the dataset and prints out sample records to verify the format
    Axolotl is expecting vs what we're providing
    """
    # Check if dataset name is provided
    if len(sys.argv) > 1:
        dataset_name = sys.argv[1]
    else:
        # Default to your dataset
        dataset_name = "Daksh1/samsum_max_500_chat_axolotl_standard"
    
    print(f"Loading dataset: {dataset_name}")
    
    try:
        # Try to load the dataset
        dataset = load_dataset(dataset_name)
        
        # Get the keys in each split
        print("\nDataset structure:")
        for split_name, split_data in dataset.items():
            print(f"Split: {split_name}")
            print(f"Number of examples: {len(split_data)}")
            if len(split_data) > 0:
                example = split_data[0]
                print(f"Keys in first example: {example.keys()}")
                
                # Check for "conversations" field and print its structure
                if "conversations" in example:
                    print("\nExample 'conversations' field structure:")
                    conversations = example["conversations"]
                    print(f"Type: {type(conversations)}")
                    print(f"Length: {len(conversations)}")
                    if len(conversations) > 0:
                        print(f"First message structure: {conversations[0].keys()}")
                        print(f"First message: {json.dumps(conversations[0], indent=2)}")
                elif "messages" in example:
                    print("\nExample 'messages' field structure:")
                    messages = example["messages"]
                    print(f"Type: {type(messages)}")
                    print(f"Length: {len(messages)}")
                    if len(messages) > 0:
                        print(f"First message structure: {messages[0].keys()}")
                        print(f"First message: {json.dumps(messages[0], indent=2)}")
                else:
                    print("Neither 'conversations' nor 'messages' field found in example.")
                    print(f"Example content: {json.dumps(example, indent=2)}")
                
                print("\n---\n")
        
    except Exception as e:
        print(f"Error loading dataset: {e}")

if __name__ == "__main__":
    debug_dataset_format() 