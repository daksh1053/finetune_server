base_model = "{{base_model}}"
use_lora_adapter = {{use_lora_adapter}}
use_quantised = {{use_quantised}}
max_sequence_length = {{max_sequence_length}}
lora_rank = {{lora_rank}}
temperature = {{temperature}}
max_tokens = {{max_tokens}}
lora_repository_id = "{{lora_repository_id}}"

import os
hf_token = os.getenv("HUGGING_FACE_TOKEN")
if not hf_token:
    raise ValueError("HUGGING_FACE_TOKEN environment variable not set")
os.environ["HF_TOKEN"] = hf_token

from vllm import LLM, SamplingParams
from vllm.lora.request import LoRARequest
from huggingface_hub import snapshot_download
from datasets import load_dataset
import json
import os
import torch
import pandas as pd
import re
from sklearn.preprocessing import MultiLabelBinarizer
from sklearn.metrics import (
    accuracy_score, precision_score, recall_score, f1_score,
    hamming_loss, jaccard_score, fbeta_score,
    mean_squared_error, mean_absolute_error, median_absolute_error,
    r2_score, explained_variance_score, mean_absolute_percentage_error
)
import evaluate

torch.cuda.empty_cache()

# Debug: Print initial configuration
print(f"\n[DEBUG] Initial Config:")
print(f"Base Model: {base_model}")
print(f"LoRA Adapter: {use_lora_adapter}")
print(f"Max Length: {max_sequence_length}")

if use_lora_adapter:
    sql_lora_path = snapshot_download(repo_id=lora_repository_id)
    print(f"[DEBUG] Downloaded LoRA adapter from: {sql_lora_path}")

    with open(os.path.join(sql_lora_path, "adapter_config.json"), "r") as f:
        adapter_config = json.load(f)

    base_model_name = adapter_config["base_model_name_or_path"]
    if lora_rank == -1:
        lora_rank = adapter_config["r"]

if lora_rank == -1:
    lora_rank = 32

else:
    base_model_name = base_model

print(base_model_name)

if  use_lora_adapter:
    if use_quantised:
        llm = LLM(
            model=base_model_name,
            enable_lora=True,
            max_lora_rank=lora_rank,
            quantization="bitsandbytes",
            dtype=torch.bfloat16,
            trust_remote_code=True,
            load_format="bitsandbytes",
            max_model_len=max_sequence_length,
        )
    else:
        llm = LLM(
            model=base_model_name,
            enable_lora=True,
            max_lora_rank=lora_rank,
            max_model_len=max_sequence_length,
            trust_remote_code=True,
        )
else:
    if use_quantised:
        llm = LLM(
            model=base_model_name,
            quantization="bitsandbytes",
            dtype=torch.bfloat16,
            trust_remote_code=True,
            load_format="bitsandbytes",
            max_model_len=max_sequence_length
        )
    else:
        llm = LLM(
            model=base_model_name,
            trust_remote_code=True,
            max_model_len=max_sequence_length,
        )



sampling_params = SamplingParams(
    temperature=temperature,
    max_tokens=max_tokens,
)

dataset_hf_repo = "{{dataset_name}}"
prompt_template = """
{{prompt_template}}
"""
dataset_part = "{{dataset_part}}"
is_instruction_tuned = {{is_instruction_tuned}}
output_variables = {{output_variables}}

dataset = load_dataset(dataset_hf_repo)

if dataset_part == "test":
    df = pd.DataFrame(dataset['test'])
elif dataset_part == "train":
    df = pd.DataFrame(dataset['train'])

# After loading dataset
print(f"\n[DEBUG] Dataset Info:")
print(f"Dataset source: {dataset_hf_repo}")
print(f"Dataset part: {dataset_part}")
print(f"DataFrame shape: {df.shape}")
print(f"First row sample: {df.iloc[0]}")

def find_first_output_var_position(template_text, output_vars):
    positions = []
    for var in output_vars:
        var_pattern = "{" + var + "}"
        pos = template_text.find(var_pattern)
        if pos != -1:
            positions.append((var, pos))
            print(f"[DEBUG] Found variable {var} at position {pos}")
    return min(positions, key=lambda x: x[1])[1] if positions else -1

if not is_instruction_tuned:
    template = prompt_template
    template = re.sub(r"{{", r"{", template)
    template = re.sub(r"}}", r"}", template)
    output_variables = output_variables
    split_position = find_first_output_var_position(template, output_variables)

    if split_position != -1:
        instruction_part = template[:split_position].strip()
        output_part = template[split_position:].strip()
    else:
        instruction_part = template.strip()
        output_part = ""

    processed_data = []
    base_truth = []

    for idx, row in df.iterrows():
        if idx % 1000 == 0:  # Print progress every 1000 rows
            print(f"Processing row {idx} of {len(df)}")
        instruction = instruction_part.format(**row)
        output = output_part.format(**row)
        processed_data.append(instruction)
        base_truth.append(output)

    # Before processing data
    print(f"\n[DEBUG] Template Processing:")
    print(len(processed_data))
    print(processed_data[0:3])
    print(base_truth[0:3])
    processed_data = processed_data[0:50]
    base_truth = base_truth[0:50]
    print(f"Template: {template}")
    print(f"Instruction part: {instruction_part}")
    print(f"Output part: {output_part}")

elif is_instruction_tuned:
    chat_template = """
    {{inst}}
    {{in}}
    """
    processed_data = []
    base_truth = []

    for idx, row in df.iterrows():
        processed_data.append([row["messages"][0]])
        base_truth.append(row["messages"][1])

if not is_instruction_tuned and not use_quantised:
    outputs = llm.generate(
        processed_data,
        sampling_params
    )
elif is_instruction_tuned and not use_quantised:
    outputs = llm.chat(
        messages=processed_data,
        sampling_params=sampling_params,
        chat_template=chat_template
    )
elif not is_instruction_tuned and use_quantised:
    outputs = llm.generate(
        processed_data,
        sampling_params,
        lora_request=LoRARequest("multi_sql_adapter", 1, sql_lora_path)
    )
elif is_instruction_tuned and use_quantised:
    outputs = llm.chat(
        messages=processed_data,
        sampling_params=sampling_params,
        lora_request=LoRARequest("multi_sql_adapter", 2, sql_lora_path),
        chat_template=chat_template
    )

generated_texts = []
for output in outputs:
    generated_texts.append(output.outputs[0].text.strip())


# After generating outputs
print(f"\n[DEBUG] Generation Results:")
print(f"Number of generated texts: {len(generated_texts)}")
print(f"First generated text: {generated_texts[0]}")
promt_output = []
for i in range(len(processed_data)):
    promt_output.append(processed_data[i])
    promt_output.append(generated_texts[i])
    promt_output.append("    ")

with open("promt_output_lora.json", "w") as f:
    json.dump(promt_output, f, indent=4)

def preprocess_labels(labels):
    """Convert string labels to list format if needed"""
    processed_labels = []
    for label in labels:
        if isinstance(label, str):
            # Remove brackets and split by comma
            label = label.strip('[]').replace("'", "").replace('"', "")
            label_list = [l.strip() for l in label.split(',') if l.strip()]
            processed_labels.append(label_list)
        elif isinstance(label, list):
            processed_labels.append(label)
        else:
            processed_labels.append([str(label)])
    return processed_labels

def calculate_sklearn_metrics(true_labels_bin, pred_labels_bin):
    print(f"\n[DEBUG] Calculating sklearn metrics:")
    print(f"True labels shape: {true_labels_bin.shape}")
    print(f"Predicted labels shape: {pred_labels_bin.shape}")

    metrics = {}

    # Classification metrics
    try:
        metrics['accuracy'] = accuracy_score(true_labels_bin, pred_labels_bin)
        metrics['precision_macro'] = precision_score(true_labels_bin, pred_labels_bin, average='macro')
        metrics['precision_micro'] = precision_score(true_labels_bin, pred_labels_bin, average='micro')
        metrics['precision_weighted'] = precision_score(true_labels_bin, pred_labels_bin, average='weighted')

        metrics['recall_macro'] = recall_score(true_labels_bin, pred_labels_bin, average='macro')
        metrics['recall_micro'] = recall_score(true_labels_bin, pred_labels_bin, average='micro')
        metrics['recall_weighted'] = recall_score(true_labels_bin, pred_labels_bin, average='weighted')

        metrics['f1_macro'] = f1_score(true_labels_bin, pred_labels_bin, average='macro')
        metrics['f1_micro'] = f1_score(true_labels_bin, pred_labels_bin, average='micro')
        metrics['f1_weighted'] = f1_score(true_labels_bin, pred_labels_bin, average='weighted')

        metrics['fbeta_macro'] = fbeta_score(true_labels_bin, pred_labels_bin, beta=1.0, average='macro')
        metrics['fbeta_micro'] = fbeta_score(true_labels_bin, pred_labels_bin, beta=1.0, average='micro')
        metrics['fbeta_weighted'] = fbeta_score(true_labels_bin, pred_labels_bin, beta=1.0, average='weighted')

        metrics['hamming_loss'] = hamming_loss(true_labels_bin, pred_labels_bin)

        metrics['jaccard_macro'] = jaccard_score(true_labels_bin, pred_labels_bin, average='macro')
        metrics['jaccard_micro'] = jaccard_score(true_labels_bin, pred_labels_bin, average='micro')
        metrics['jaccard_weighted'] = jaccard_score(true_labels_bin, pred_labels_bin, average='weighted')
    except Exception as e:
        print(f"Warning: Some classification metrics failed: {str(e)}")

    # Regression metrics (treating each label as a separate regression problem)
    try:
        metrics['mse'] = mean_squared_error(true_labels_bin, pred_labels_bin, multioutput='uniform_average')
        metrics['mae'] = mean_absolute_error(true_labels_bin, pred_labels_bin, multioutput='uniform_average')
        metrics['median_ae'] = median_absolute_error(true_labels_bin, pred_labels_bin, multioutput='uniform_average')
        metrics['r2'] = r2_score(true_labels_bin, pred_labels_bin, multioutput='uniform_average')
        metrics['explained_variance'] = explained_variance_score(true_labels_bin, pred_labels_bin, multioutput='uniform_average')
        metrics['mape'] = mean_absolute_percentage_error(true_labels_bin, pred_labels_bin, multioutput='uniform_average')
    except Exception as e:
        print(f"Warning: Some regression metrics failed: {str(e)}")

    return metrics

def calculate_huggingface_metrics(true_labels, pred_labels):
    print(f"\n[DEBUG] Calculating Hugging Face metrics:")
    print(f"Sample true label: {true_labels[0]}")
    print(f"Sample predicted label: {pred_labels[0]}")

    metrics = {}

    # Text-based metrics
    metric_names = [
        'bleu', 'rouge', 'meteor', 'sacrebleu', 'cer',
        'chrf', 'google_bleu', 'ter', 'wer'
    ]

    for metric_name in metric_names:
        try:
            metric = evaluate.load(metric_name)
            if metric_name == 'rouge':
                result = metric.compute(predictions=pred_labels, references=true_labels, use_stemmer=False)
                # Rouge returns a dict with multiple scores
                for key, value in result.items():
                    metrics[f'rouge_{key}'] = value
            else:
                result = metric.compute(predictions=pred_labels, references=true_labels)
                if isinstance(result, dict):
                    for key, value in result.items():
                        metrics[f'{metric_name}_{key}'] = value
                else:
                    metrics[metric_name] = result
        except Exception as e:
            print(f"Warning: Metric {metric_name} failed: {str(e)}")

    return metrics

def calculate_all_metrics(true_labels, predicted_labels):
    """Calculate all available metrics for evaluation"""
    # Convert labels to binary format for sklearn metrics
    mlb = MultiLabelBinarizer()
    true_labels_bin = mlb.fit_transform(true_labels)
    pred_labels_bin = mlb.transform(predicted_labels)

    # Get all metrics
    metrics = {}

    # Calculate sklearn metrics with zero_division parameter
    sklearn_metrics = calculate_sklearn_metrics(true_labels_bin, pred_labels_bin)
    metrics.update(sklearn_metrics)

    # Calculate Hugging Face metrics
    true_labels_str = [' '.join(map(str, label)) for label in true_labels]
    pred_labels_str = [' '.join(map(str, label)) for label in predicted_labels]
    hf_metrics = calculate_huggingface_metrics(true_labels_str, pred_labels_str)
    metrics.update(hf_metrics)

    return metrics

# Preprocess true and predicted labels
true_labels = preprocess_labels(base_truth)
pred_labels = preprocess_labels(generated_texts)

# Before metric calculation
print(f"\n[DEBUG] Preprocessing Labels:")
print(f"Number of true labels: {len(true_labels)}")
print(f"Number of predicted labels: {len(pred_labels)}")
print(f"First true label: {true_labels[0]}")
print(f"First predicted label: {pred_labels[0]}")

# Calculate and print all metrics
metrics = calculate_all_metrics(true_labels, pred_labels)

# Print metrics in a organized way
print("\nEvaluation Metrics:")
print("\nClassification Metrics:")
for metric_name in sorted([m for m in metrics.keys() if any(x in m for x in ['accuracy', 'precision', 'recall', 'f1', 'fbeta', 'hamming', 'jaccard'])]):
    if isinstance(metrics[metric_name], (int, float)):
        print(f"{metric_name}: {metrics[metric_name]:.4f}")
    else:
        print(f"{metric_name}: {metrics[metric_name]}")

print("\nRegression Metrics:")
for metric_name in sorted([m for m in metrics.keys() if any(x in m for x in ['mse', 'mae', 'median', 'r2', 'variance', 'mape'])]):
    if isinstance(metrics[metric_name], (int, float)):
        print(f"{metric_name}: {metrics[metric_name]:.4f}")
    else:
        print(f"{metric_name}: {metrics[metric_name]}")

print("\nText-based Metrics:")
for metric_name in sorted([m for m in metrics.keys() if any(x in m for x in ['bleu', 'rouge', 'meteor', 'sacrebleu', 'cer', 'chrf', 'ter', 'wer'])]):
    print(f"{metric_name}: {metrics[metric_name]}")

# Save detailed results to file
output_file = "evaluation_results.json"
with open(output_file, 'w') as f:
    json.dump(metrics, f, indent=4)
print(f"\nDetailed results saved to {output_file}")

# Save summary results with key metrics
key_metrics = {
    'accuracy': metrics.get('accuracy', None),
    'f1_macro': metrics.get('f1_macro', None),
    'hamming_loss': metrics.get('hamming_loss', None),
    'bleu': metrics.get('bleu', None),
    'rouge_1': metrics.get('rouge_1', None),
}

summary_file = "evaluation_summary.json"
with open(summary_file, 'w') as f:
    json.dump(key_metrics, f, indent=4)
print(f"Summary results saved to {summary_file}")