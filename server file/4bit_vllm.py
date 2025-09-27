from huggingface_hub import snapshot_download

sql_lora_path = snapshot_download(repo_id="Daksh1/sizeTest1")

import os

os.environ["HF_TOKEN"] = "" 

from vllm import LLM, SamplingParams
from vllm.lora.request import LoRARequest
import json
import os

with open(os.path.join(sql_lora_path, "adapter_config.json"), "r") as f:
    adapter_config = json.load(f)

base_model_name = adapter_config["base_model_name_or_path"]
print(f"Base model: {base_model_name}")
from vllm import LLM, SamplingParams
import torch

# Clear CUDA cache
torch.cuda.empty_cache()

# Initialize the model with 4-bit quantization
llm = LLM(
    model=base_model_name,  # You can change this to your preferred base model
    quantization="bitsandbytes",  # Enable BitsAndBytes quantization
    dtype=torch.bfloat16,  # Use bfloat16 for better performance
    trust_remote_code=True,
    load_format="bitsandbytes",
    max_model_len=32,  # Reduce max sequence length
)

# Set up sampling parameters
sampling_params = SamplingParams(
    temperature=0,
    max_tokens=32,
)

# Example prompts
prompts = [
    "Classify the TEXT into exactly one of the following LABELS [\"Company\", \"EducationalInstitution\", \"Artist\", \"Athlete\", \"OfficeHolder\", \"MeanOfTransportation\", \"Building\"]. TEXT: Owe Nordqvist (born 23 September 1927) is a Swedish cyclist. He competed in the 4000 metres team pursuit at the 1952 Summer Olympics. ### LABEL:",
    "Classify the TEXT into exactly one of the following LABELS [\"Company\", \"EducationalInstitution\", \"Artist\", \"Athlete\", \"OfficeHolder\", \"MeanOfTransportation\", \"Building\"]. TEXT: Marc R. Pacheco (born October 29 1952 in Taunton Massachusetts) is an American state legislator serving in the Massachusetts Senate. He represents the 1st Plymouth and Bristol district which includes his hometown of Taunton and nearby towns. He is a Democrat who has served since 1993. From 1989 to 1992 he was a member of the Massachusetts House of Representatives. ### LABEL:"
]

# Generate outputs
outputs = llm.generate(prompts, sampling_params)

print("\n\n")
# Print results
from pprint import pprint
pprint(outputs)
print("\n\n")
for output in outputs:
    print("\n\n")
    print(outputs[0].outputs[0].text)