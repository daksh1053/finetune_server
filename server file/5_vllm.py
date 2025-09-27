from huggingface_hub import snapshot_download

sql_lora_path = snapshot_download(repo_id="Daksh1/sizeTest1")

import os

hf_token = os.getenv("HUGGING_FACE_TOKEN")
if not hf_token:
    raise ValueError("HUGGING_FACE_TOKEN environment variable not set")
os.environ["HF_TOKEN"] = hf_token

from vllm import LLM, SamplingParams
from vllm.lora.request import LoRARequest
import json
import os

with open(os.path.join(sql_lora_path, "adapter_config.json"), "r") as f:
    adapter_config = json.load(f)

base_model_name = adapter_config["base_model_name_or_path"]
print(f"Base model: {base_model_name}")

import torch
torch.cuda.empty_cache()

# Enable 4-bit quantization
from transformers import BitsAndBytesConfig


llm = LLM(
    model=base_model_name,
    enable_lora=True,
    max_lora_rank=32,
    quantization="bitsandbytes",  # Enable BitsAndBytes quantization
    dtype=torch.bfloat16,  # Use bfloat16 for better performance
    trust_remote_code=True,
    load_format="bitsandbytes",
    max_model_len=32,  # Reduce max sequence length
)

sampling_params = SamplingParams(
    temperature=0,
    max_tokens=32,
)

prompts = [
     "Classify the TEXT into exactly one of the following LABELS [\"Company\", \"EducationalInstitution\", \"Artist\", \"Athlete\", \"OfficeHolder\", \"MeanOfTransportation\", \"Building\"]. TEXT: Owe Nordqvist (born 23 September 1927) is a Swedish cyclist. He competed in the 4000 metres team pursuit at the 1952 Summer Olympics. ### LABEL:",
     "Classify the TEXT into exactly one of the following LABELS [\"Company\", \"EducationalInstitution\", \"Artist\", \"Athlete\", \"OfficeHolder\", \"MeanOfTransportation\", \"Building\"]. TEXT: Marc R. Pacheco (born October 29 1952 in Taunton Massachusetts) is an American state legislator serving in the Massachusetts Senate. He represents the 1st Plymouth and Bristol district which includes his hometown of Taunton and nearby towns. He is a Democrat who has served since 1993. From 1989 to 1992 he was a member of the Massachusetts House of Representatives. ### LABEL:"
]

outputs = llm.generate(
    prompts,
    sampling_params,
    lora_request=LoRARequest("sql_adapter", 1, sql_lora_path)
)

import json

outputs

from pprint import pprint

pprint(outputs)

for output in outputs:
    print(output.outputs[0].text)
