import sys
import subprocess
import importlib
import sqlite3
from datetime import datetime
import os
import signal
from typing import Dict, Optional
import multiprocessing
import time
import requests
try:
    import GPUtil   
except ImportError:
    print("Warning: GPUtil could not be imported. GPU functionality may be limited.")
    GPUtil = None
import json

def install(package):
    subprocess.check_call([sys.executable, "-m", "pip", "install", package])

required_packages = ['requests', 'GPUtil', 'sqlite3', 'setuptools']  # Removed psutil as it's not needed

for package in required_packages:
    try:
        importlib.import_module(package)
    except ImportError:
        print(f"{package} not found. Installing...")
        install(package)
        print(f"{package} has been installed.")

session_hash = "903b060290f2f503b3e7a35b935783e3"
session_cookie = '''{"sessionId":"679610ff2aa454b72698818d","user":{"_id":"6773932f478f9009c9e437f3","firstName":"Mitanshi","lastName":"Saini","userName":"mitanshisaini","email":"dakshmaansj@gmail.com","gender":"Female","adminRole":"low-admin","fNaukriApplicant":true,"naukriApplicantLoginOTP":"493309","profileType":"designer"}}'''

cookies = {
    'sc': session_cookie,
    'sh': session_hash,
    'ssc': session_cookie,
    'ssh': session_hash
}

headers = {
    'Accept': 'application/json, text/plain, */*',
    'X-Requested-With': 'XMLHttpRequest'
}

SYSTEM_ID = 1 
MASTER_SERVER_URL = "http://localhost:8010/"
DB_PATH = "tasks.db"
MAX_PROCESSES = 1

# Add global process tracking
active_processes: Dict[str, subprocess.Popen] = {}

def adapt_datetime(dt):
    """Convert datetime to string for SQLite storage"""
    return dt.isoformat()

def convert_datetime(s):
    """Convert string from SQLite back to datetime"""
    return datetime.fromisoformat(s)

class TaskDatabase:
    def __init__(self, db_path):
        self.db_path = db_path
        # Register datetime adapter and converter
        sqlite3.register_adapter(datetime, adapt_datetime)
        sqlite3.register_converter("timestamp", convert_datetime)
        self.setup_database()
    
    def setup_database(self):
        with sqlite3.connect(self.db_path, detect_types=sqlite3.PARSE_DECLTYPES) as conn:
            cursor = conn.cursor()
            # Create tasks table with TIMESTAMP type explicitly defined
            cursor.execute('''
                CREATE TABLE IF NOT EXISTS tasks (
                    taskId TEXT PRIMARY KEY,
                    task_type TEXT,
                    worker_id TEXT,
                    gpu_id INTEGER,
                    status TEXT,
                    start_time timestamp,
                    end_time timestamp,
                    result TEXT,
                    maxRuntime INTEGER,
                    nextCoupledTask TEXT,
                    working_dir TEXT
                )
            ''')
            
            # Create process_info table with TIMESTAMP type explicitly defined
            cursor.execute('''
                CREATE TABLE IF NOT EXISTS process_info (
                    pid INTEGER PRIMARY KEY,
                    taskId TEXT,
                    gpu_id INTEGER,
                    start_time timestamp,
                    FOREIGN KEY (taskId) REFERENCES tasks (taskId)
                )
            ''')
            conn.commit()
    
    def insert_task(self, task, worker_id, gpu_id):
        with sqlite3.connect(self.db_path, detect_types=sqlite3.PARSE_DECLTYPES) as conn:
            cursor = conn.cursor()
            cursor.execute('''
                INSERT INTO tasks (taskId, task_type, worker_id, gpu_id, status, start_time, maxRuntime, nextCoupledTask, working_dir)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            ''', (task['taskId'], task['taskType'], worker_id, gpu_id, 'STARTED', datetime.now(), task['maxRuntime'], 
                  task.get('nextCoupledTask'), task.get('working_dir')))
            conn.commit()
    
    def update_task_status(self, taskId, status, result=None, post_result=True):
        with sqlite3.connect(self.db_path, detect_types=sqlite3.PARSE_DECLTYPES) as conn:
            cursor = conn.cursor()
            if status == 'COMPLETED':
                cursor.execute('''
                    UPDATE tasks 
                    SET status = ?, result = ?, end_time = ?
                    WHERE taskId = ?
                ''', (status, str(result), datetime.now(), taskId))
                # Post success result to server
                if post_result:
                    self.post_task_result(taskId, "completed")
            elif status == 'FAILED':
                cursor.execute('''
                    UPDATE tasks 
                    SET status = ?, result = ?, end_time = ?
                    WHERE taskId = ?
                ''', (status, str(result), datetime.now(), taskId))
                # Post failure to server
                if post_result:
                    self.post_task_result(taskId, "failed")
            else:
                cursor.execute('''
                    UPDATE tasks 
                    SET status = ?
                    WHERE taskId = ?
                ''', (status, taskId))
            conn.commit()

    def get_running_tasks(self):
        with sqlite3.connect(self.db_path) as conn:
            cursor = conn.cursor()
            cursor.execute('''
                SELECT tasks.taskId, tasks.start_time, tasks.maxRuntime, process_info.pid 
                FROM tasks 
                JOIN process_info ON tasks.taskId = process_info.taskId 
                WHERE tasks.status = 'STARTED'
            ''')
            return cursor.fetchall()

    def post_task_result(self, taskId, status, finetuningResult="None", inferenceResults="None"):
        """Post task result back to master server"""
        try:
            post_header = headers.copy()
            post_header['Content-Type'] = 'application/json'

            payload = {
                'taskId': taskId,
                'finetuningResult': finetuningResult, 
                'inferenceResults': inferenceResults,
                'status': status
            }

            url = f"{MASTER_SERVER_URL}api/master-interface/post-finetuning-task-result"
            
            response = requests.post(
                url,
                json=payload,
                cookies=cookies,
                headers=headers
            )

            if response.status_code == 200:
                print(f"Successfully posted result for task {taskId}")
                return True
            else:
                print(f"Failed to post result for task {taskId}. Status code: {response.status_code}")
                return False

        except Exception as e:
            print(f"Error posting task result: {e}")
            return False

def initialize_clean_database():
    """Backup existing database with timestamp and initialize a new one"""
    try:
        backup_dir = "db_backups"
        os.makedirs(backup_dir, exist_ok=True)
        
        if os.path.exists(DB_PATH):
            # Get current timestamp for unique backup name
            timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
            backup_path = os.path.join(backup_dir, f"tasks_backup_{timestamp}.db")
            
            # Copy existing database to backup
            import shutil
            shutil.copy2(DB_PATH, backup_path)
            print(f"Database backed up to: {backup_path}")
            
            # Remove existing database
            os.remove(DB_PATH)
            
        return TaskDatabase(DB_PATH)
    except Exception as e:
        print(f"Error initializing database: {e}")
        sys.exit(1)

task_db = initialize_clean_database()

def get_task(system_id, coupled_task_id=None):
    """Fetch next task from master server"""
    try:
        url = f"{MASTER_SERVER_URL}api/master-interface/get-next-finetuning-gpu-task"

        params = {"systemID": system_id}
        if coupled_task_id:
            params["taskId"] = coupled_task_id

        response = requests.get(
            url,
            params=params,
            cookies=cookies,
            headers=headers,
            allow_redirects=True
        )
    
        if response.status_code == 200:
            data = response.json()
            print("Get task successful")
            print(json.dumps(data, indent=2))
            if data.get('success'):
                return {
                    'taskId': data.get('taskId'),
                    'taskType': data.get('taskType', 'finetuning'),
                    'maxRuntime': data.get('maxRuntime', 1) * 60,
                    'pythonScript': data['pythonScript'],
                    'nextCoupledTask': data.get('nextCoupledTask')
                }
            else:
                print(f"No tasks available: {data.get('message')}")
                return None
        elif response.status_code == 401:
            print("Authentication failed - please check your session hash or login again")
            return None
        else:
            print(f"Unexpected status code: {response.status_code}")
            return None
            
    except Exception as e:
        print(f"Error getting task: {e}")
        return None

def get_available_gpus():
    """Get list of all available GPUs"""
    if not GPUtil:
        return []
    try:
        return GPUtil.getGPUs()
    except Exception as e:
        print(f"Error getting GPU list: {e}")
        return []

def get_gpu(gpu_assignments):
    """Find an available GPU that's not currently assigned to any task"""
    if not GPUtil:
        return None
        
    try:
        # Get all GPUs
        all_gpus = get_available_gpus()
        if not all_gpus:
            return None
            
        # Get currently used GPU IDs from assignments
        used_gpu_ids = {assignment['gpuId'] for assignment in gpu_assignments}
        
        # Find first available GPU not in use
        for gpu in all_gpus:
            if gpu.id not in used_gpu_ids:
                return gpu.id
                
        return None  # No available GPUs
        
    except Exception as e:
        print(f"Error assigning GPU: {e}")
        return None

def update_max_processes():
    """Update MAX_PROCESSES based on available GPUs"""
    if not GPUtil:
        return 1
    try:
        available_gpus = get_available_gpus()
        return len(available_gpus) if available_gpus else 1
    except Exception as e:
        print(f"Error updating max processes: {e}")
        return 1

def spawn_task_process(task, gpu_id):
    """Spawn a subprocess for the given task and return the process object"""
    try:
        # Set base paths based on task type
        if task['taskType'] == 'finetuning':
            base_dir = "/home/daksh/Desktop/tmp_finetuning"
            venv_path = "/home/daksh/Desktop/ax2t/myenv"
            script_path = "finetuning.py"
        elif task['taskType'] == 'inference':
            base_dir = "/home/daksh/Desktop/tmp_inference"
            venv_path = "/home/daksh/Desktop/vllm/myenv"
            script_path = "inference.py"
        else:
            raise ValueError(f"Unknown task type: {task['taskType']}")

        # If this is a coupled task, use the provided working directory
        if task.get('working_dir'):
            working_dir = task['working_dir']
        else:
            # Create a unique numbered directory
            os.makedirs(base_dir, exist_ok=True)
            existing_dirs = [d for d in os.listdir(base_dir) if os.path.isdir(os.path.join(base_dir, d))]
            next_num = 1
            if existing_dirs:
                nums = [int(d) for d in existing_dirs if d.isdigit()]
                if nums:
                    next_num = max(nums) + 1
            
            working_dir = os.path.join(base_dir, str(next_num))
            os.makedirs(working_dir, exist_ok=True)
            # Store the working directory in the task for potential coupled tasks
            task['working_dir'] = working_dir

        venv_bin_path = os.path.join(venv_path, "bin")
        
        # Write the python script to a temporary file
        with open(os.path.join(working_dir, script_path), 'w') as f:
            f.write(task['pythonScript'])

        # Create a shell script to activate venv and run python with GPU selection
        # For inference tasks, redirect output to a file
        if task['taskType'] == 'inference':
            output_file = os.path.join(working_dir, f"inference_output_{task['taskId']}.txt")
            shell_script = f"""#!/bin/bash
source "{venv_bin_path}/activate"
export CUDA_VISIBLE_DEVICES={gpu_id}
python {script_path} --task_id {task['taskId']} --gpu {gpu_id} > "{output_file}" 2>&1
"""
        else:
            shell_script = f"""#!/bin/bash
source "{venv_bin_path}/activate"
export CUDA_VISIBLE_DEVICES={gpu_id}
python {script_path} --task_id {task['taskId']} --gpu {gpu_id}
"""
        
        shell_script_path = os.path.join(working_dir, "run_task.sh")
        with open(shell_script_path, "w") as f:
            f.write(shell_script)
        os.chmod(shell_script_path, 0o755)  # Make executable
        
        # Set up environment variables including GPU selection
        env = os.environ.copy()
        env.update({
            "PATH": f"{venv_bin_path}:/usr/local/bin:/usr/bin:/bin",
            "VIRTUAL_ENV": venv_path,
            "PYTHONPATH": venv_path,
            "CUDA_VISIBLE_DEVICES": str(gpu_id)  # Set GPU for the process
        })
        
        # Create a new process group
        process = subprocess.Popen(
            ["/bin/bash", shell_script_path],
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True,
            cwd=working_dir,
            env=env,
            preexec_fn=os.setsid  # Create new process group
        )
        
        # Track the process
        active_processes[task['taskId']] = process
        return process
        
    except Exception as e:
        print(f"Error spawning process: {e}")
        return None

def check_and_kill_process(pid):
    try:
        # Kill the entire process group
        os.killpg(pid, signal.SIGTERM)
        
        # Wait for process group to terminate
        try:
            os.waitpid(pid, 0)
        except ChildProcessError:
            pass
        
        print("Process group killed")
        
    except ProcessLookupError:
        pass  # Process already terminated

def cleanup_processes():
    """Clean up all running processes"""
    for taskId, process in active_processes.items():
        try:
            if process.poll() is None:  # Process is still running
                print(f"Killing process for task {taskId}")
                os.killpg(process.pid, signal.SIGTERM)
                try:
                    process.wait(timeout=5)
                except subprocess.TimeoutExpired:
                    os.killpg(process.pid, signal.SIGKILL)
        except Exception as e:
            print(f"Error killing process for task {taskId}: {e}")

def store_process_info(pid, taskId, gpu_id):
    """Store process information in the database"""
    with sqlite3.connect(DB_PATH) as conn:
        cursor = conn.cursor()
        cursor.execute('''
            INSERT INTO process_info (pid, taskId, gpu_id, start_time)
            VALUES (?, ?, ?, ?)
        ''', (pid, taskId, gpu_id, datetime.now()))
        conn.commit()

def worker_process(worker_id, gpu_assignments):
    """Worker function that runs tasks and monitors execution time"""
    try:
        # Get GPU assignment if needed
        gpu_id = get_gpu(gpu_assignments)
        if gpu_id is None:
            print(f"Worker {worker_id}: No GPU available, waiting...")
            return
            
        # Add GPU assignment
        gpu_assignments.append({'workerId': worker_id, 'gpuId': gpu_id})
        
        # Get a task
        task = get_task(SYSTEM_ID)
        if task:
            print(f"System {SYSTEM_ID} Worker {worker_id} got task {task['taskId']} running on GPU {gpu_id}")
            
            try:
                # Spawn the process with specific GPU
                process = spawn_task_process(task, gpu_id)
                if process:
                    # Store task and process info
                    task_db.insert_task(task, SYSTEM_ID, gpu_id)
                    store_process_info(process.pid, task['taskId'], gpu_id)
                    
                    print(f"[{datetime.now()}] Process started with PID: {process.pid}")
                    
                    # Monitor the process
                    stdout, stderr = process.communicate()
                    return_code = process.wait()
                    
                    # Update task status based on return code
                    if return_code == 0:
                        print(f"[{datetime.now()}] Task completed successfully")
                        task_db.update_task_status(task['taskId'], 'COMPLETED', 'Task completed successfully')
                        
                        # Handle coupled task if present
                        if task.get('nextCoupledTask'):
                            print(f"\n[{datetime.now()}] Starting coupled task: {task['nextCoupledTask']}")
                            coupled_task = get_task(SYSTEM_ID, task['nextCoupledTask'])
                            if coupled_task:
                                coupled_start_time = datetime.now()
                                print(f"[{coupled_start_time}] Running coupled task on same GPU {gpu_id}")
                                
                                # Use same GPU for coupled task
                                coupled_task['working_dir'] = task.get('working_dir')
                                coupled_process = spawn_task_process(coupled_task, gpu_id)
                                if coupled_process:
                                    task_db.insert_task(coupled_task, SYSTEM_ID, gpu_id)
                                    store_process_info(coupled_process.pid, coupled_task['taskId'], gpu_id)
                                    
                                    coupled_stdout, coupled_stderr = coupled_process.communicate()
                                    coupled_return_code = coupled_process.wait()
                                    
                                    if coupled_return_code == 0:
                                        print(f"[{datetime.now()}] Coupled task completed successfully")
                                        task_db.update_task_status(coupled_task['taskId'], 'COMPLETED', 'Coupled task completed successfully')
                                    else:
                                        error_msg = f"Coupled process failed with return code {coupled_return_code}\nStderr: {coupled_stderr}"
                                        print(f"[{datetime.now()}] Coupled task failed: {error_msg}")
                                        task_db.update_task_status(coupled_task['taskId'], 'FAILED', error_msg)
                    else:
                        error_msg = f"Process failed with return code {return_code}\nStderr: {stderr}"
                        print(f"[{datetime.now()}] Task failed: {error_msg}")
                        task_db.update_task_status(task['taskId'], 'FAILED', error_msg)
            finally:
                # Clean up process tracking
                if task['taskId'] in active_processes:
                    del active_processes[task['taskId']]
                
                # Release GPU assignment
                gpu_assignments[:] = [a for a in gpu_assignments if a['gpuId'] != gpu_id]
                print(f"[{datetime.now()}] Released GPU {gpu_id}")
                
    except Exception as e:
        print(f"[{datetime.now()}] System {SYSTEM_ID} Worker {worker_id} error: {e}")
        # Ensure GPU is released even on error
        if 'gpu_id' in locals():
            gpu_assignments[:] = [a for a in gpu_assignments if a['gpuId'] != gpu_id]
            print(f"[{datetime.now()}] Released GPU {gpu_id} after error")

def cron_monitor(gpu_assignments):
    """Cron job to monitor and manage worker processes"""
    workers = []
    last_status_time = datetime.now()
    
    while True:
        try:
            current_time = datetime.now()
            
            # Print status every minute
            if (current_time - last_status_time).total_seconds() >= 60:
                print(f"\n[{current_time}] Status Update:")
                print(f"Active workers: {len(workers)}")
                print(f"GPU assignments: {list(gpu_assignments)}")
                last_status_time = current_time
            
            # Update max processes based on available GPUs
            max_processes = update_max_processes()
            
            # Monitor running tasks for timeouts
            with sqlite3.connect(DB_PATH) as conn:
                cursor = conn.cursor()
                cursor.execute('''
                    SELECT tasks.taskId, tasks.start_time, tasks.maxRuntime, process_info.pid 
                    FROM tasks 
                    JOIN process_info ON tasks.taskId = process_info.taskId 
                    WHERE tasks.status = 'STARTED'
                ''')
                
                for taskId, start_time, maxRuntime, pid in cursor.fetchall():
                    start_dt = datetime.fromisoformat(start_time)
                    runtime = (datetime.now() - start_dt).total_seconds()
                    
                    if runtime > maxRuntime:
                        print(f"\n[{datetime.now()}] Task {taskId} exceeded max runtime of {maxRuntime} seconds")
                        print(f"Current runtime: {runtime:.2f} seconds")
                        print("Killing process...")
                        task_db.update_task_status(taskId, 'FAILED', 'Exceeded maximum runtime', post_result=True)
                        check_and_kill_process(pid)

            # Clean up dead workers
            workers = [w for w in workers if w.is_alive()]
            
            # Start new workers if needed and if GPUs are available
            while len(workers) < max_processes:
                worker_id = len(workers)
                # Only start new worker if there's an available GPU
                if get_gpu(gpu_assignments) is not None:
                    print(f"Starting worker {worker_id}")
                    worker = multiprocessing.Process(
                        target=worker_process,
                        args=(worker_id, gpu_assignments)
                    )
                    worker.daemon = True
                    worker.start()
                    workers.append(worker)
                else:
                    break  # No available GPUs, don't start more workers

            print("sleeping for 10 seconds")
            
            time.sleep(30)
            
        except Exception as e:
            print(f"Cron monitor error: {e}")
            time.sleep(10)

if __name__ == "__main__":
    try:
        # Initialize process management
        manager = multiprocessing.Manager()
        gpu_assignments = manager.list()
        
        # Start the cron monitor
        cron_process = multiprocessing.Process(
            target=cron_monitor,
            args=(gpu_assignments,)
        )
        cron_process.start()
        cron_process.join()
        
    except KeyboardInterrupt:
        print("\nShutting down gracefully...")
        cleanup_processes()
        sys.exit(0)
    finally:
        cleanup_processes()