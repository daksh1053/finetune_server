from datasets import load_dataset
import json

# Load a few examples from the dataset
ds = load_dataset('Daksh1/samsum_max_500_chat', split='train[:5]')

# Print each example in the dataset
for i, example in enumerate(ds):
    print(f"Example {i}:")
    print(json.dumps(example, indent=2))
    print()

# Check if the format matches the expected template
# Expected: {'conversations': [{'role': '...', 'content': '...'}]}
for i, example in enumerate(ds):
    messages = example.get('conversations', [])
    if not isinstance(messages, list):
        print(f"Error in example {i}: 'conversations' is not a list")
        continue
        
    for j, message in enumerate(messages):
        if not isinstance(message, dict):
            print(f"Error in example {i}, message {j}: message is not a dict")
            continue
            
        if 'role' not in message:
            print(f"Error in example {i}, message {j}: missing 'role' field")
            
        if 'content' not in message:
            print(f"Error in example {i}, message {j}: missing 'content' field")

print("\nExpected format for chat_template:")
print("{'conversations': [{'role': '...', 'content': '...'}]}") 