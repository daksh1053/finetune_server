from column_to_chat import columnToChat
import json

# Test with a small local example
def test_format():
    # Create a minimal test dataset
    from datasets import Dataset, DatasetDict
    
    # Sample data with input/output format
    test_data = {
        'input': ['This is a test input', 'Another test input'],
        'output': ['Test output', 'Another output']
    }
    
    # Create a test dataset
    test_dataset = Dataset.from_dict(test_data)
    test_dataset_dict = DatasetDict({'train': test_dataset})
    
    # Define a sample prompt template
    prompt_template = "Process this: {input}"
    
    # Process with our function but don't push to Hub
    processed_dataset = columnToChat(
        test_dataset_dict,  # Pass the dataset directly instead of a name
        prompt_template, 
        None  # Don't push to Hub
    )
    
    # Verify the format
    example = processed_dataset['train'][0]
    print("Processed example:")
    print(json.dumps(example, indent=2))
    
    # Check if it follows the right format
    is_valid = (
        'conversations' in example and
        isinstance(example['conversations'], list) and
        len(example['conversations']) == 2 and
        all('role' in msg and 'content' in msg for msg in example['conversations']) and
        example['conversations'][0]['role'] == 'user' and
        example['conversations'][1]['role'] == 'assistant'
    )
    
    print(f"\nFormat validation: {'✓ VALID' if is_valid else '✗ INVALID'}")
    
    # Show what a JSONL file would look like
    print("\nIn JSONL format (each line is a JSON object):")
    for i in range(min(2, len(processed_dataset['train']))):
        print(json.dumps(processed_dataset['train'][i]))
    
    # Compare with expected format for chat_template
    print("\nExpected format for chat_template:")
    expected = {
        "conversations": [
            {"role": "user", "content": "Example message"},
            {"role": "assistant", "content": "Example response"}
        ]
    }
    print(json.dumps(expected, indent=2))
    
    return is_valid

if __name__ == "__main__":
    # Test the function
    print("Testing columnToChat function output format...")
    is_valid = test_format()
    
    if is_valid:
        print("\nSuccess! The columnToChat function produces the correct format for chat_template.")
    else:
        print("\nWarning: The format does not match the expected chat_template format.")
    
    print("\nNote on JSONL files:")
    print("For a data.jsonl file, each line should be a complete JSON object in the format shown above.")
    print("When using the chat_template strategy, each JSON object must have a 'conversations' field")
    print("containing an array of messages with 'role' and 'content' fields.") 