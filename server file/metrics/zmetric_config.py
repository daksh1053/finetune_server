# metric_config.py

from typing import Dict, Any, Optional
import importlib
import evaluate

SKLEARN_METRICS = {
    # Classification metrics
    "accuracy": {
        "function": "accuracy_score",
        "params": {}
    },
    "precision": {
        "function": "precision_score",
        "params": {"average": "macro"}
    },
    "recall": {
        "function": "recall_score",
        "params": {"average": "macro"}
    },
    "f1": {
        "function": "f1_score",
        "params": {"average": "macro"}
    },
    "fbeta_score": {
        "function": "fbeta_score",
        "params": {"beta": 1, "average": "macro"}
    },   

    "hamming_loss": {
        "function": "hamming_loss",
        "params": {}
    },
    "jaccard": {
        "function": "jaccard_score",
        "params": {"average": "macro"}
    },   
   
    
    # Regression metrics
    
    "mean_squared_error": {
        "function": "mean_squared_error",
        "params": {}
    },
    "mean_absolute_error": {
        "function": "mean_absolute_error",
        "params": {}
    },
    "median_absolute_error": {
        "function": "median_absolute_error",
        "params": {}
    },
    "r2_score": {
        "function": "r2_score",
        "params": {}
    },
    "explained_variance_score": {
        "function": "explained_variance_score",
        "params": {}
    },
    "mean_absolute_percentage_error": {
        "function": "mean_absolute_percentage_error",
        "params": {}
    },
}

HUGGINGFACE_METRICS = {

    "bleu": {
        "params": {"max_order": 4}
    },
    "rouge": {
        "params": {"use_stemmer": False}
    },
    "meteor": {
        "params": {"alpha": 0.9, "beta": 3, "gamma": 0.5}
    },
    "sacrebleu": {
        "params": {"tokenize": "13a"}
    },
    "cer": {
        "params": {}
    },
    "character": {
        "params": {}
    },
    "charcut_mt": {
        "params": {}
    },
    "chrf": {
        "params": {}
    },
    "exact_match": {
        "params": {}
    },
    "google_bleu": {
        "params": {}
    },
    
    "mauve": {"params": {}}, # specifically to compare Ai generations with machine generations
    "nist_mt": {"params": {}}, # variation of bleu score
    
    "ter": {"params": {}}, # compare generated and ref texts but analyzing edits needed
    "wer": {"params": {}}, # measure the performance of automatic speech recognition 
                           # (ASR) systems
    
    
    

   
 

   
    
    
    

   
    


 
   
    
    
    
    
}

def load_sklearn_metric(metric_name: str) -> callable:
    if metric_name not in SKLEARN_METRICS:
        raise ValueError(f"Unknown sklearn metric: {metric_name}")
    
    metric_info = SKLEARN_METRICS[metric_name]
    if metric_name == "spearmanr_sklearn":
        from scipy import stats
        return stats.spearmanr
    else:
        module = importlib.import_module("sklearn.metrics")
        return getattr(module, metric_info["function"])

def load_huggingface_metric(metric_name: str) -> evaluate.EvaluationModule:
    if metric_name not in HUGGINGFACE_METRICS:
        raise ValueError(f"Unknown Hugging Face metric: {metric_name}")
    
    return evaluate.load(metric_name.replace("_hf", ""))

def get_metric(metric_name: str) -> Any:
    if metric_name in SKLEARN_METRICS:
        return load_sklearn_metric(metric_name)
    elif metric_name in HUGGINGFACE_METRICS:
        return load_huggingface_metric(metric_name)
    else:
        raise ValueError(f"Unknown metric: {metric_name}")

def get_metric_params(metric_name: str, task_type: str) -> Dict[str, Any]:
    if metric_name in SKLEARN_METRICS:
        params = SKLEARN_METRICS[metric_name]["params"].copy()
        if task_type == "binary" and "average" in params:
            del params["average"]
        return params
    elif metric_name in HUGGINGFACE_METRICS:
        return HUGGINGFACE_METRICS[metric_name]["params"].copy()
    return {}