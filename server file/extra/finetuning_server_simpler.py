import sys
import subprocess
import importlib

def install(package):
    subprocess.check_call([sys.executable, "-m", "pip", "install", package])

required_packages = ['requests', 'psutil', 'GPUtil']

for package in required_packages:
    try:
        importlib.import_module(package)
    except ImportError:
        print(f"{package} not found. Installing...")
        install(package)
        print(f"{package} has been installed.")

# Now import the required packages
import multiprocessing
import time
import requests  # For making API calls to the master server
import psutil    # To manage system resources (check running processes, etc.)
import GPUtil    # For GPU load balancing

MAX_PROCESSES = 5
WORKER_ID = "worker_01"
GPU_ASSIGNMENTS = []  # Will track GPU assignments for processes
MASTER_SERVER_URL = "http://master-server.com"

# Function to assign a GPU that is not currently assigned to a running process

def get_gpu(pId):
    # Get the list of available GPUs sorted by most free memory
    available_gpus = GPUtil.getAvailable(order="memory", limit=1)
    print(f"Available GPUs: {available_gpus}")
    
    # Check which GPUs are currently in use by active processes
    used_gpus = {assignment['gpuId'] for assignment in GPU_ASSIGNMENTS}
    print(f"Used GPUs: {used_gpus}")
    
    for gpu in available_gpus:
        if gpu not in used_gpus:
            # Check if the GPU is being used by any active processes
            if not any(pId == assignment['pId'] for assignment in GPU_ASSIGNMENTS if assignment['gpuId'] == gpu):
                # Assign the GPU to the process if it's not already in use
                GPU_ASSIGNMENTS.append({"gpuId": gpu, "pId": pId, "assignedAt": time.time()})
                return gpu

    raise RuntimeError("No available GPUs! All GPUs are currently in use.")

# Function to simulate fetching tasks from master server and handling results
def get_task(pId, gpuId, workerId, prev_task=None, result=None):
    # try:
        # Simulating an API call to the master server to fetch a task
        # response = requests.get(f"{MASTER_SERVER_URL}/get-task/{gpuId}/{workerId}")
        # task = response.json()

        # if prev_task:
        #     # Simulating an API call to submit the result of the previous task
        #     requests.post(f"{MASTER_SERVER_URL}/send-result", json={"pId": pId, "gpuId": gpuId, "workerId": workerId, "result": result})
        task = {
            "task_id": "finetune_llama_01",
            "taskType": "finetuning",
            "model": "Llama",
            "dataset": "path/to/dataset",
            "epochs": 3,
            "learning_rate": 2e-5,
            "batch_size": 2,
            "max_runtime": 10*3600,  # Maximum runtime in seconds
            "gpuId": gpuId,
            "workerId": workerId
        }
        return task
    # except requests.exceptions.RequestException as e:
    #     print(f"Failed to fetch task: {e}")
    #     return None

# Task processing functions
def process_dataset(task):
    print(f"Processing dataset for task {task['task_id']}")
    time.sleep(task.get('duration', 5))  # Simulate processing time
    return {"status": "dataset processed"}

def finetune_model(task):
    print(f"Finetuning model for task {task['task_id']}")
    time.sleep(task.get('duration', 5))  # Simulate fine-tuning time
    return {"status": "model fine-tuned"}

def finetuning_with_multiple_gpus(task, gpus):
    print(f"Finetuning model with multiple GPUs: {gpus} for task {task['task_id']}")
    time.sleep(task.get('duration', 5))  # Simulate multi-GPU fine-tuning time
    return {"status": "model fine-tuned on multiple GPUs"}

def inference(task):
    print(f"Running inference for task {task['task_id']}")
    time.sleep(task.get('duration', 2))  # Simulate inference time
    return {"status": "inference complete"}

# Worker function that runs tasks and monitors execution time
def worker_process(worker_id, gpu_id):
    pId = multiprocessing.current_process().pid
    task = get_task(pId, gpu_id, WORKER_ID)

    if task:
        task_start_time = time.time()
        max_runtime = task['max_runtime']

        # Process the task based on its type
        if task['taskType'] == 'processDataset':
            result = process_dataset(task)
        elif task['taskType'] == 'finetuning':
            result = finetune_model(task)
        # elif task['taskType'] == 'finetuningWithMultipleGpus':
        #     gpus_with_pids = task['gpusWithPids']
        #     gpus = [gp['gpu'] for gp in gpus_with_pids]
        #     result = finetuning_with_multiple_gpus(task, gpus)
        elif task['taskType'] == 'inference':
            result = inference(task)
        else:
            result = {"status": "unknown task type"}

        # Removed the time check from here

# Function to start a worker process
def start_worker(worker_id):
    try:
        gpu_id = get_gpu(worker_id)
        worker = multiprocessing.Process(target=worker_process, args=(worker_id, gpu_id))
        worker.start()
        task = get_task(worker.pid, gpu_id, WORKER_ID)
        max_runtime = task.get('max_runtime', 600)  # Default max_runtime
        return {"process": worker, "start_time": time.time(), "max_runtime": max_runtime}
    except Exception as e:
        print(f"Failed to start worker {worker_id}: {e}")
        return None

def cleanup_gpu_assignment(pid):
    global GPU_ASSIGNMENTS
    GPU_ASSIGNMENTS = [assignment for assignment in GPU_ASSIGNMENTS if assignment['pId'] != pid]
    print(f"Cleaned up GPU assignment for process {pid}")

# Cron job to monitor worker processes and restart if necessary
def cron(max_processes):
    workers = []

    # Monitor and ensure max number of workers
    while True:
        # Check the number of running processes
        running_processes = len([p for p in psutil.process_iter(attrs=['pid', 'name']) if 'python' in p.info['name']])
        print(f"Running processes: {running_processes}")

        if running_processes < max_processes:
            for i in range(max_processes - running_processes):
                worker_info = start_worker(i)
                if worker_info:
                    workers.append(worker_info)
                    print(f"Started worker process {worker_info['process'].pid}.")

        # Monitor for stuck or dead workers and restart them if needed
        for worker_info in workers[:]:  # Create a copy of the list to iterate over
            worker = worker_info["process"]
            start_time = worker_info["start_time"]
            max_runtime = worker_info["max_runtime"]
            if not worker.is_alive() or (time.time() - start_time > max_runtime):
                if worker.is_alive():
                    worker.terminate()
                    print(f"Worker {worker.pid} exceeded time limit, terminating...")
                else:
                    print(f"Worker {worker.pid} has stopped. Restarting...")

                cleanup_gpu_assignment(worker.pid)
                workers.remove(worker_info)
                new_worker_info = start_worker(worker.pid)
                if new_worker_info:
                    workers.append(new_worker_info)

        time.sleep(10)  # Check worker status every 10 seconds

# Main entry point to start the cron process
if __name__ == "__main__":
    print("Starting the system with cron monitoring...")
    cron_process = multiprocessing.Process(target=cron, args=(MAX_PROCESSES,))
    cron_process.start()
    cron_process.join()