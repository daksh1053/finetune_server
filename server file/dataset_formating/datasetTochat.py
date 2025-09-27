from datasets import load_dataset, Dataset
import json
from huggingface_hub import HfApi

def format_conversation(text, emotion):
    # Create a conversation with user asking about emotion and assistant responding
    conversation = {
        "messages": [
            {
                "role": "user",
                "content": f'Classify the TEXT into exactly one of the following LABELS\n["anger", "fear", "joy", "love", "sadness", "surprise"].\n### TEXT: {text}\n###LABEL:'
            },
            {
                "role": "assistant",
                "content": emotion
            }
        ]
    }
    return conversation

def main():
    auth_token = "YOUR_HUGGING_FACE_TOKEN"
    
    # Load the dataset
    dataset = load_dataset("rohit103/emotion_max_500")
    
    # Process and save training data
    train_data = dataset["train"]
    
    # Convert to list of dictionaries
    conversations = []
    for item in train_data:
        conversation = format_conversation(item["input"], item["output"])
        conversations.append(conversation)
    
    # Create a Dataset object
    hf_dataset = Dataset.from_list(conversations)
    
    # Push to hub as public dataset
    hf_dataset.push_to_hub(
        "Daksh1/emotion_conversations",
        token=auth_token
    )
    
    print("Dataset has been uploaded to Hugging Face Hub as public dataset")

if __name__ == "__main__":
    main()
