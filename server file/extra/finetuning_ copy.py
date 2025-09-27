import sys
import subprocess
import importlib
import sqlite3
from datetime import datetime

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
MASTER_SERVER_URL = "http://master-server.com"
DB_PATH = "tasks.db"

class TaskDatabase:
    def __init__(self, db_path):
        self.db_path = db_path
        self.setup_database()
    
    def setup_database(self):
        with sqlite3.connect(self.db_path) as conn:
            cursor = conn.cursor()
            cursor.execute('''
                CREATE TABLE IF NOT EXISTS tasks (
                    task_id TEXT PRIMARY KEY,
                    task_type TEXT,
                    worker_id TEXT,
                    gpu_id INTEGER,
                    status TEXT,
                    start_time TIMESTAMP,
                    end_time TIMESTAMP,
                    result TEXT
                )
            ''')
            conn.commit()
    
    def insert_task(self, task, worker_id, gpu_id):
        with sqlite3.connect(self.db_path) as conn:
            cursor = conn.cursor()
            cursor.execute('''
                INSERT INTO tasks (task_id, task_type, worker_id, gpu_id, status, start_time)
                VALUES (?, ?, ?, ?, ?, ?)
            ''', (task['task_id'], task['taskType'], worker_id, gpu_id, 'STARTED', datetime.now()))
            conn.commit()
    
    def update_task_status(self, task_id, status, result=None):
        with sqlite3.connect(self.db_path) as conn:
            cursor = conn.cursor()
            if status == 'COMPLETED':
                cursor.execute('''
                    UPDATE tasks 
                    SET status = ?, result = ?, end_time = ?
                    WHERE task_id = ?
                ''', (status, str(result), datetime.now(), task_id))
            else:
                cursor.execute('''
                    UPDATE tasks 
                    SET status = ?
                    WHERE task_id = ?
                ''', (status, task_id))
            conn.commit()

# Initialize the database
task_db = TaskDatabase(DB_PATH)

# Function to assign a GPU that is not currently assigned to a running process
def get_gpu(pId, gpu_assignments):
    # Get the list of available GPUs sorted by most free memory
    available_gpus = GPUtil.getAvailable(order="memory", limit=1)
    
    # Check which GPUs are currently in use by active processes
    used_gpus = {assignment['gpuId'] for assignment in gpu_assignments}
    
    for gpu in available_gpus:
        if gpu not in used_gpus:
            # Assign the GPU to the process if it's not already in use
            gpu_assignments.append({"gpuId": gpu, "pId": pId, "assignedAt": time.time()})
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
    return {"status": "dataset processed", "completionStatus": "SUCCESS"}

def finetune_model(task):
    print(f"Finetuning model for task {task['task_id']}")
    time.sleep(task.get('duration', 5))  # Simulate fine-tuning time
    return {"status": "model fine-tuned", "completionStatus": "SUCCESS"}

def finetuning_with_multiple_gpus(task, gpus):
    print(f"Finetuning model with multiple GPUs: {gpus} for task {task['task_id']}")
    time.sleep(task.get('duration', 5))  # Simulate multi-GPU fine-tuning time
    return {"status": "model fine-tuned on multiple GPUs", "completionStatus": "SUCCESS"}

def inference(task):
    print(f"Running inference for task {task['task_id']}")
    time.sleep(task.get('duration', 2))  # Simulate inference time
    return {"status": "inference complete", "completionStatus": "SUCCESS"}

# Worker function that runs tasks and monitors execution time
def worker_process(worker_id, gpu_id, gpu_assignments):
    pId = multiprocessing.current_process().pid
    task = get_task(pId, gpu_id, WORKER_ID)

    if task:
        task_db.insert_task(task, worker_id, gpu_id)
        task_start_time = time.time()
        max_runtime = task['max_runtime']

        try:
            # Process the task based on its type
            if task['taskType'] == 'processDataset':
                result = process_dataset(task)
            elif task['taskType'] == 'finetuning':
                result = finetune_model(task)
            elif task['taskType'] == 'inference':
                result = inference(task)
            else:
                result = {"status": "unknown task type", "completionStatus": "FAILED"}
            
            task_db.update_task_status(task['task_id'], 'COMPLETED', result)
            print(f"result: {result}")
        except Exception as e:
            task_db.update_task_status(task['task_id'], 'FAILED', str(e))
            print(f"Task failed: {e}")
        finally:
            # Free up the GPU after task completion
            if result['completionStatus'] == "SUCCESS":
                print(f"GPU_ASSIGNMENTS before: {list(gpu_assignments)}")
                temp_assignments = list(gpu_assignments)
                gpu_assignments[:] = [assignment for assignment in temp_assignments if assignment['pId'] != worker_id]
                print(f"GPU_ASSIGNMENTS after: {list(gpu_assignments)}")

# Function to start a worker process
def start_worker(worker_id, gpu_assignments):
    try:
        
        gpu_id = get_gpu(worker_id, gpu_assignments)
        
        worker = multiprocessing.Process(target=worker_process, args=(worker_id, gpu_id, gpu_assignments))
        
        worker.start()
        
        task = get_task(worker.pid, gpu_id, WORKER_ID)
        print(f"task: {task}")
        max_runtime = task.get('max_runtime', 600)  # Default max_runtime
        return {"process": worker, "start_time": time.time(), "max_runtime": max_runtime}
    except Exception as e:
        print(f"Failed to start worker {worker_id}: {e}")
        return None

# Cron job to monitor worker processes and restart if necessary
def cron(max_processes, gpu_assignments):
    workers = []

    # Monitor and ensure max number of workers
    while True:
        # Check the number of running processes
        running_processes = len([p for p in psutil.process_iter(attrs=['pid', 'name']) if 'python' in p.info['name']])

        if running_processes < max_processes:
            for i in range(max_processes - running_processes):
                worker_info = start_worker(i, gpu_assignments)
                if worker_info:
                    workers.append(worker_info)
                    print(f"Started worker process {worker_info['process'].pid}.")

        # Monitor for stuck or dead workers and restart them if needed
        for worker_info in workers:
            worker = worker_info["process"]
            start_time = worker_info["start_time"]
            max_runtime = worker_info["max_runtime"]
            if not worker.is_alive() or (time.time() - start_time > max_runtime):
                if worker.is_alive():
                    worker.terminate()
                    print(f"Worker {worker.pid} exceeded time limit, terminating...")
                else:
                    print(f"Worker {worker.pid} has stopped. Restarting...")

                workers.remove(worker_info)
                new_worker_info = start_worker(worker.pid, gpu_assignments)
                if new_worker_info:
                    workers.append(new_worker_info)

        time.sleep(10)  # Check worker status every 10 seconds

# Main entry point to start the cron process
if __name__ == "__main__":
    multiprocessing.freeze_support()
    print("Starting the system with cron monitoring...")
    manager = multiprocessing.Manager()
    gpu_assignments = manager.list()
    cron_process = multiprocessing.Process(target=cron, args=(MAX_PROCESSES, gpu_assignments))
    cron_process.start()
    cron_process.join()