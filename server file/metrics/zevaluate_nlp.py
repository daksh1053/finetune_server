# evaluate_nlp.py

import json
import os
import sys
from typing import List, Dict, Any, Union, Optional
from dataclasses import dataclass, field
from transformers import HfArgumentParser
import numpy as np
from sklearn.preprocessing import MultiLabelBinarizer
from metric_config import get_metric, get_metric_params, SKLEARN_METRICS, HUGGINGFACE_METRICS

@dataclass
class EvaluationConfig:
    input_file: str = field(default="input.json", metadata={"help": "Path to input JSON file"})
    output_dir: str = field(default="./evaluations", metadata={"help": "Directory to save output files"})
    output_file: str = field(default="evaluation_results.json", metadata={"help": "Name of the output file"})
    task_type: str = field(default="binary", metadata={"help": "Task type: binary, multiclass, multilabel, regression, summarization, qa, or ner"})
    metrics: List[str] = field(default_factory=list, metadata={"help": "List of metrics to evaluate"})
    label_key: str = field(default="true_output", metadata={"help": "Key for true labels in input JSON"})
    prediction_key: str = field(default="extracted_output", metadata={"help": "Key for predictions in input JSON"})
    metric_params: Optional[str] = field(default=None, metadata={"help": "JSON string of metric parameters to override defaults"})
    unique_labels_file: Optional[str] = field(default=None, metadata={"help": "Path to file containing list of unique labels"})

def load_data(file_path: str, label_key: str, prediction_key: str) -> Dict[str, List[Any]]:
    with open(file_path, 'r') as f:
        data = json.load(f)
    
    if isinstance(data, list):
        return {
            'labels': [item[label_key] for item in data if label_key in item],
            'predictions': [item[prediction_key] for item in data if prediction_key in item]
        }
    elif isinstance(data, dict):
        return {
            'labels': data.get(label_key, []),
            'predictions': data.get(prediction_key, [])
        }
    else:
        raise ValueError(f"Unexpected data format in {file_path}. Expected a list of dictionaries or a single dictionary.")

def load_unique_labels(file_path: str) -> List[str]:
    with open(file_path, 'r') as f:
        return json.load(f)

def preprocess_data(data: Dict[str, List[Any]], task_type: str, unique_labels: Optional[List[str]] = None) -> Dict[str, Union[List[Any], np.ndarray]]:
    labels = data['labels']
    predictions = data['predictions']
    
    if task_type == 'multilabel':
        def clean_and_split_labels(label_set):
            if isinstance(label_set, list):
                return [label.strip().strip("'[]\"") for label in label_set]
            elif isinstance(label_set, str):
                if ',' in label_set:
                    # Handle comma-separated string
                    return [label.strip().strip("'[]\"") for label in label_set.split(',')]
                elif label_set.startswith('[') and label_set.endswith(']'):
                    # Handle string representation of list
                    return [label.strip().strip("'\"") for label in label_set[1:-1].split(',')]
                else:
                    # Handle space-separated string (new case)
                    return [label.strip().strip("'[]\"") for label in label_set.split()]
            else:
                return [str(label_set).strip().strip("'[]\"")]

        labels = [clean_and_split_labels(label_set) for label_set in labels]
        predictions = [clean_and_split_labels(pred_set) for pred_set in predictions]

        if unique_labels is None:
            unique_labels = sorted(set(label for label_set in labels + predictions for label in label_set))
        else:
            unique_labels = [label.strip().strip("'[]\"") for label in unique_labels]
        
        mlb = MultiLabelBinarizer(classes=unique_labels)
        labels = mlb.fit_transform(labels)
        predictions = mlb.transform(predictions)
        
        print("Unique labels:", mlb.classes_.tolist())
    elif task_type in ['binary', 'multiclass']:
        labels = np.array([str(label).strip().strip("'[]\"") for label in labels])
        predictions = np.array([str(pred).strip().strip("'[]\"") for pred in predictions])
        if unique_labels:
            unknown_labels = set(labels) - set(unique_labels)
            unknown_preds = set(predictions) - set(unique_labels)
            if unknown_labels or unknown_preds:
                print("Warning: Found labels/predictions not in the provided unique labels list:")
                print(f"Unknown labels: {unknown_labels}")
                print(f"Unknown predictions: {unknown_preds}")
    elif task_type == 'regression':
        labels = np.array(labels, dtype=float)
        predictions = np.array(predictions, dtype=float)
    else:
        labels = np.array(labels)
        predictions = np.array(predictions)
    
    return {'labels': labels, 'predictions': predictions}

def evaluate_predictions(data: Dict[str, Union[List[Any], np.ndarray]], metrics: List[str], task_type: str, metric_params: Optional[Dict[str, Dict[str, Any]]] = None) -> Dict[str, float]:
    results = {}
    for metric_name in metrics:
        try:
            metric = get_metric(metric_name)
            params = get_metric_params(metric_name, task_type)
            if metric_params and metric_name in metric_params:
                params.update(metric_params[metric_name])
            
            if metric_name in SKLEARN_METRICS:
                result = metric(data['labels'], data['predictions'], **params)
            else:  # Hugging Face metric
                result = metric.compute(predictions=data['predictions'], references=data['labels'], **params)
            
            if isinstance(result, dict):
                results.update(result)
            else:
                results[metric_name] = result
            
            print(f"Computed {metric_name}: {result}")
        except Exception as e:
            print(f"Error evaluating metric {metric_name}: {str(e)}")
    
    return results

def save_results(results: Dict[str, float], output_dir: str, output_file: str):
    # print(f"Debug: Attempting to save results to {output_dir}/{output_file}")
    # print(f"Debug: Results to save: {results}")
    os.makedirs(output_dir, exist_ok=True)
    full_path = os.path.join(output_dir, output_file)
    with open(full_path, 'w') as f:
        json.dump(results, f, indent=2)
    print(f"Results saved to: {full_path}")

def main(config: EvaluationConfig):
    print(f"Loading data from {config.input_file}")
    data = load_data(config.input_file, config.label_key, config.prediction_key)
    
    if not data['labels'] or not data['predictions']:
        raise ValueError(f"No labels or predictions found in {config.input_file} using keys {config.label_key} and {config.prediction_key}")
    
    print(f"Loaded {len(data['labels'])} examples")
    
    unique_labels = None
    if config.unique_labels_file:
        print(f"Loading unique labels from {config.unique_labels_file}")
        unique_labels = load_unique_labels(config.unique_labels_file)
    
    print("Preprocessing data")
    data = preprocess_data(data, config.task_type, unique_labels)
    
    metric_params = json.loads(config.metric_params) if config.metric_params else None
    
    print(f"Evaluating predictions using metrics: {', '.join(config.metrics)}")
    results = evaluate_predictions(data, config.metrics, config.task_type, metric_params)
    
    print(f"Saving results to {os.path.join(config.output_dir, config.output_file)}")
    save_results(results, config.output_dir, config.output_file)
    
    print("Evaluation complete")

if __name__ == "__main__":
    parser = HfArgumentParser(EvaluationConfig)
    
    if len(sys.argv) == 2 and sys.argv[1].endswith(".json"):
        config = parser.parse_json_file(json_file=os.path.abspath(sys.argv[1]))[0]
    else:
        config = parser.parse_args_into_dataclasses()[0]
    
    main(config)
