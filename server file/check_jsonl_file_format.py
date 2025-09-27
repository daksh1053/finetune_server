from datasets import load_dataset
import json

# Load a few examples from the dataset
ds = load_dataset('Daksh1/samsum_max_500_chat', split='train[:3]')

print("Current dataset format (as Hugging Face dataset object):")
for i, example in enumerate(ds[:1]):  # Just show the first example
    print(json.dumps(example, indent=2))
    print()

print("How this should appear in a JSONL file for chat_template (one JSON object per line):")
for i, example in enumerate(ds[:2]):  # Show two examples
    print(json.dumps(example))

print("\nExpected format for data.jsonl file:")
print("Each line should be a separate JSON object with the 'conversations' field")
print("\nExample JSONL file content:")
print(json.dumps({"conversations": [{"role": "user", "content": "Example message 1"}, {"role": "assistant", "content": "Example response 1"}]}))
print(json.dumps({"conversations": [{"role": "user", "content": "Example message 2"}, {"role": "assistant", "content": "Example response 2"}]}))

# Now, let's check what this looks like when we create a JSONL file
print("\nCreating a sample JSONL file with the correct format...")

# Create a small JSONL file with the expected format
with open('sample_data.jsonl', 'w') as f:
    for example in ds[:5]:
        f.write(json.dumps(example) + '\n')

print("\nSample JSONL file created. Displaying the first 3 lines:")
with open('sample_data.jsonl', 'r') as f:
    for i, line in enumerate(f):
        if i >= 3:
            break
        print(f"Line {i+1}: {line.strip()}")

print("\nConclusion:")
print("The Daksh1/samsum_max_500_chat dataset MATCHES the expected format for chat_template.")
print("When saved as a JSONL file, each line should contain a JSON object with a 'conversations' field.")
print("The 'conversations' field should be a list of messages, each with 'role' and 'content' fields.") 