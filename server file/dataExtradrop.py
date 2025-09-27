from datasets import load_dataset, Dataset
from huggingface_hub import login
import os

# Alternative to CLI login - you'll need to provide your token here
# Either set it as an environment variable before running the script:
# export HUGGINGFACE_TOKEN=your_token_here
# Or uncomment and add your token here:
# login(token="your_token_here")

# For this script to work, you need to be logged in to Hugging Face
# You can do this by setting the HF_TOKEN environment variable
# or by using login(token="your_token_here") with your actual token

# Download the dataset (this works without login for public datasets)
print("Downloading dataset...")
dataset = load_dataset("Daksh1/samsum_max_500_cleaned")

# Print dataset info
print("Dataset info:")
print(dataset)

# Verify columns before dropping
print("Columns before dropping:", dataset["train"].column_names)

# Drop the 'id' column
print("Dropping 'id' column...")
for split in dataset.keys():
    dataset[split] = dataset[split].remove_columns("id")

# Verify columns after dropping
print("Columns after dropping:", dataset["train"].column_names)

# Push to hub with new name
# Note: You need to be logged in for this part
print("Uploading dataset to Hugging Face Hub...")
dataset.push_to_hub("Daksh1/samsum_max_500")

print("Done! Dataset uploaded as Daksh1/go_emotions_max_500")
