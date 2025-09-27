import torch
from transformers import AutoModelForCausalLM, AutoTokenizer, pipeline
from peft import PeftModel, PeftConfig

# Load the base model and tokenizer
base_model = AutoModelForCausalLM.from_pretrained(
    "google/gemma-2-2b",
    torch_dtype=torch.float16,
    device_map="auto"
)
tokenizer = AutoTokenizer.from_pretrained("google/gemma-2-2b")

# Load and apply the LoRA adapter
model = PeftModel.from_pretrained(
    base_model,
    "Daksh1/finetunedLabels",
    torch_dtype=torch.float16,
    device_map="auto"
)

# Create the pipeline with the adapted model
pipe = pipeline(
    "text-generation",
    model=model,
    tokenizer=tokenizer,
)

text = "Once upon a time,"
outputs = pipe(text, max_new_tokens=256)
response = outputs[0]["generated_text"]
print(response)