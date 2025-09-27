# Axolotl Chat Template Format Guide

## The Problem: `message_index` Error

The error you encountered:
```
TypeError: load.<locals>.<lambda>() got an unexpected keyword argument 'message_index'
```

This error occurs when Axolotl's chat_template formatter is trying to format your dataset but encounters an issue with the way the messages are structured. Specifically, it's trying to pass a `message_index` parameter to a function that doesn't accept it.

## The Solution: Correct Dataset Format

### 1. Required Dataset Format for `chat_template`

Each example in your dataset must follow this exact format:
```json
{
  "conversations": [
    {
      "role": "user",
      "content": "User message here"
    },
    {
      "role": "assistant",
      "content": "Assistant response here"
    }
  ]
}
```

Key requirements:
- The outer key must be `"conversations"`
- Each message must have exactly two keys: `"role"` and `"content"`
- No additional keys or nested structures in the messages

### 2. Correct Conversion Function

```python
def columnToChat(datasetName, promptPrefixString, newDatasetRepository, auth_token=None):
    # Load the dataset
    if isinstance(datasetName, str):
        dataset = load_dataset(datasetName)
    else:
        dataset = datasetName
    
    def processSplit(datasetSplit):
        def createConversation(dataPoint):
            # Format user message
            userContent = promptPrefixString.format(input=dataPoint['input'])
            
            # IMPORTANT: Make sure each message has ONLY 'role' and 'content' keys
            conversation = [
                {
                    "role": "user",
                    "content": userContent
                },
                {
                    "role": "assistant", 
                    "content": dataPoint['output']
                }
            ]
            
            # Return with 'conversations' key for chat_template
            return {"conversations": conversation}
        
        # Get columns to remove
        columns_to_remove = [col for col in ['input', 'output', 'id'] 
                             if col in datasetSplit.column_names]
        
        # Process the dataset
        return datasetSplit.map(createConversation, remove_columns=columns_to_remove)
    
    # Process each split
    processedDataset = {}
    for split in dataset.keys():
        processedDataset[split] = processSplit(dataset[split])
    
    # Create and return final dataset
    finalDataset = DatasetDict(processedDataset)
    
    # Push to Hub if requested
    if newDatasetRepository:
        finalDataset.push_to_hub(newDatasetRepository)
    
    return finalDataset
```

### 3. Correct Axolotl Configuration

In your Axolotl YAML configuration file:

```yaml
datasets:
  - path: "Daksh1/emotion_axolotl_compatible"
    type: "json" 
    field: "conversations"  # Important: this must match the key in your dataset

prompt_strategy:
    name: "chat_template"  # Important: use chat_template strategy
    template_name: "llama-2"  # Or appropriate for your model
    system_message: "You are a helpful assistant."  # Optional
```

## Verification

To verify your dataset format is correct:

1. Check a sample from your dataset:
```python
from datasets import load_dataset
ds = load_dataset("Daksh1/emotion_axolotl_compatible", split="train[:1]")
print(ds[0])
```

2. Check that each message has exactly `role` and `content` keys:
```python
example = ds[0]
for message in example["conversations"]:
    print(f"Keys: {list(message.keys())}")
    # Should only print ['role', 'content'] for each message
```

## Additional Troubleshooting

If you're still encountering the same error:

1. Check your Axolotl version and make sure it's compatible with your transformers version

2. If using a custom formatter, make sure it handles the message_index parameter correctly

3. Try converting your dataset to a direct JSONL file and loading it with:
```yaml
datasets:
  - path: "/path/to/your/dataset.jsonl"
    type: "json"  
    field: "conversations"
```

## JSONL Format Example

When saving as a JSONL file, each line should be a complete JSON object:

```
{"conversations": [{"role": "user", "content": "..."}, {"role": "assistant", "content": "..."}]}
{"conversations": [{"role": "user", "content": "..."}, {"role": "assistant", "content": "..."}]}
```

This format matches what Axolotl expects for the `chat_template` strategy and should resolve the message_index error. 