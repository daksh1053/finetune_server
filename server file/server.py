import sys
import subprocess
import importlib
import sqlite3
from datetime import datetime
import os
import signal
from typing import Dict, Optional
import threading


def install(package):
    subprocess.check_call([sys.executable, "-m", "pip", "install", package])

required_packages = ['requests', 'psutil', 'GPUtil', 'sqlite3', 'setuptools']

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
try:
    import GPUtil    # For GPU load balancing
except ImportError:
    print("Warning: GPUtil could not be imported. GPU functionality may be limited.")
    GPUtil = None
import json


WORKER_ID = 1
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
                    maxRuntime INTEGER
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
                INSERT INTO tasks (taskId, task_type, worker_id, gpu_id, status, start_time, maxRuntime)
                VALUES (?, ?, ?, ?, ?, ?, ?)
            ''', (task['taskId'], task['taskType'], worker_id, gpu_id, 'STARTED', datetime.now(), task['maxRuntime']))
            conn.commit()
    
    def update_task_status(self, taskId, status, result=None):
        with sqlite3.connect(self.db_path, detect_types=sqlite3.PARSE_DECLTYPES) as conn:
            cursor = conn.cursor()
            if status == 'COMPLETED':
                cursor.execute('''
                    UPDATE tasks 
                    SET status = ?, result = ?, end_time = ?
                    WHERE taskId = ?
                ''', (status, str(result), datetime.now(), taskId))
                # Post success result to server
                self.post_task_result(taskId, "success", 'success')
            elif status == 'FAILED':
                cursor.execute('''
                    UPDATE tasks 
                    SET status = ?, result = ?, end_time = ?
                    WHERE taskId = ?
                ''', (status, str(result), datetime.now(), taskId))
                # Post failure to server
                self.post_task_result(taskId, "failed", 'failed')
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

    def post_task_result(self, taskId, result, status):
        """Post task result back to master server"""
        try:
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
                'Content-Type': 'application/json',
                'X-Requested-With': 'XMLHttpRequest'
            }

            payload = {
                'taskId': taskId,
                'result': result,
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
        # Create backups directory if it doesn't exist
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

# Replace the global task_db initialization with:
task_db = initialize_clean_database()

# Function to assign a GPU that is not currently assigned to a running process
def get_gpu(gpu_assignments):
    # Get the list of available GPUs sorted by most free memory
    available_gpus = GPUtil.getAvailable(order="memory", limit=1)
    
    # Check which GPUs are currently in use by active processes
    used_gpus = {assignment['gpuId'] for assignment in gpu_assignments}
    
    for gpu in available_gpus:
        if gpu not in used_gpus:
            # Assign the GPU to the process if it's not already in use
            return gpu

    raise RuntimeError("No available GPUs! All GPUs are currently in use.")

# Function to simulate fetching tasks from master server and handling results
def get_task(worker_id):
    """Fetch next task from master server"""
    try:
        session_hash = "903b060290f2f503b3e7a35b935783e3"
        session_cookie = '''{"sessionId":"679610ff2aa454b72698818d","user":{"_id":"6773932f478f9009c9e437f3","firstName":"Mitanshi","lastName":"Saini","userName":"mitanshisaini","email":"dakshmaansj@gmail.com","gender":"Female","adminRole":"low-admin","fNaukriApplicant":true,"naukriApplicantLoginOTP":"493309","profileType":"designer"}}'''

        # Set up the cookies exactly as browser sends them
        cookies = {
            'sc': session_cookie,
            'sh': session_hash,
            'ssc': session_cookie,
            'ssh': session_hash
        }
        
        headers = {
            'Accept': 'application/json, text/plain, */*',
            'X-Requested-With': 'XMLHttpRequest'
            # Note: Content-Type is intentionally not set to match browser headers
        }

        url = f"{MASTER_SERVER_URL}api/master-interface/get-next-finetuning-gpu-task"
        
        # Make the request matching browser behavior
        response = requests.get(
            url,
            params={"workerID": worker_id},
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
                    'taskType': 'finetuning',
                    'maxRuntime': data.get('maxRuntime', 1) * 60,
                    'pythonScript': data['pythonScript']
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

def store_process_info(pid, taskId, gpu_id):
    """Store process information in the database"""
    with sqlite3.connect(DB_PATH) as conn:
        cursor = conn.cursor()
        cursor.execute('''
            INSERT INTO process_info (pid, taskId, gpu_id, start_time)
            VALUES (?, ?, ?, ?)
        ''', (pid, taskId, gpu_id, datetime.now()))
        conn.commit()

def spawn_task_process(task):
    """Spawn a subprocess for the given task and return the process object"""
    try:
        # Set base paths based on task type
        if task['taskType'] == 'finetuning':
            base_dir = "/home/daksh/Desktop/tmp_finetuning"
            venv_path = "/home/daksh/Desktop/ax2t/myenv"
            script_path = "finetuning.py"
        elif task['taskType'] == 'inference':
            base_dir = "/home/daksh/Desktop/tmp_inference"
            venv_path = "/home/daksh/Desktop/inference_env"
            script_path = "inference.py"
        else:
            raise ValueError(f"Unknown task type: {task['taskType']}")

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

        venv_bin_path = os.path.join(venv_path, "bin")
        
        # Write the python script to a temporary file
        with open(os.path.join(working_dir, script_path), 'w') as f:
            f.write(task['pythonScript'])

        # Create a shell script to activate venv and run python
        shell_script = f"""#!/bin/bash
source "{venv_bin_path}/activate"
python {script_path} --task_id {task['taskId']}
"""
        shell_script_path = os.path.join(working_dir, "run_task.sh")
        with open(shell_script_path, "w") as f:
            f.write(shell_script)
        os.chmod(shell_script_path, 0o755)  # Make executable
        
        # Set up environment variables
        env = os.environ.copy()
        env.update({
            "PATH": f"{venv_bin_path}:/usr/local/bin:/usr/bin:/bin",
            "VIRTUAL_ENV": venv_path,
            "PYTHONPATH": venv_path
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
        
        # Modify the monitor_process function to check if task was killed
        def monitor_process():
            stdout, stderr = process.communicate()
            return_code = process.wait()
            
            # Only update status if task wasn't already marked as failed
            with sqlite3.connect(DB_PATH) as conn:
                cursor = conn.cursor()
                cursor.execute('SELECT status FROM tasks WHERE taskId = ?', (task['taskId'],))
                current_status = cursor.fetchone()
                
                if current_status and current_status[0] != 'FAILED':
                    # Check if process completed successfully
                    if return_code == 0:
                        task_db.update_task_status(task['taskId'], 'COMPLETED', 'Task completed successfully')
                        print(f"Task {task['taskId']} completed successfully")
                    else:
                        error_msg = f"Process failed with return code {return_code}\nStderr: {stderr}"
                        task_db.update_task_status(task['taskId'], 'FAILED', error_msg)
                        print(f"Task {task['taskId']} failed: {error_msg}")
            
            # Remove from active processes
            if task['taskId'] in active_processes:
                del active_processes[task['taskId']]

        # Start monitoring thread
        monitor_thread = threading.Thread(target=monitor_process)
        monitor_thread.daemon = True
        monitor_thread.start()
        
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

def get_running_processes():
    """Get actual count of running task processes"""
    running = []
    with sqlite3.connect(DB_PATH) as conn:
        cursor = conn.cursor()
        cursor.execute('''
            SELECT tasks.taskId, tasks.start_time, tasks.maxRuntime, process_info.pid 
            FROM tasks 
            JOIN process_info ON tasks.taskId = process_info.taskId 
            WHERE tasks.status = 'STARTED'
        ''')
        for taskId, start_time, maxRuntime, pid in cursor.fetchall():
            # Check if process is actually running
            try:
                process = psutil.Process(pid)
                if process.is_running():
                    running.append((taskId, start_time, maxRuntime, pid))
                else:
                    # Process died - update status
                    cursor.execute('''
                        UPDATE tasks 
                        SET status = 'FAILED', result = ?, end_time = ?
                        WHERE taskId = ?
                    ''', ('Process died unexpectedly', datetime.now(), taskId))
                    conn.commit()
            except psutil.NoSuchProcess:
                # Process doesn't exist - update status
                cursor.execute('''
                    UPDATE tasks 
                    SET status = 'FAILED', result = ?, end_time = ?
                    WHERE taskId = ?
                ''', ('Process died unexpectedly', datetime.now(), taskId))
                conn.commit()
    return running

def main_loop():
    while True:
        # Check running tasks using new function
        running_tasks = get_running_processes()
        print("Running tasks: ", running_tasks)
        
        for taskId, start_time, maxRuntime, pid in running_tasks:
            task_runtime = (datetime.now() - datetime.fromisoformat(start_time)).total_seconds()
            print("Task runtime: ", task_runtime)
            print("Max runtime: ", maxRuntime)
            
            if task_runtime > maxRuntime:
                # Task exceeded max runtime - update status first, then kill process
                task_db.update_task_status(taskId, 'FAILED', 'Exceeded maximum runtime')
                check_and_kill_process(pid)

        # Only start new tasks if we have capacity
        num_running = len(running_tasks)
        if num_running < MAX_PROCESSES:
            print(f"\n\nRunning {num_running} of {MAX_PROCESSES} tasks, starting new task")
            new_task = get_task(WORKER_ID)
            if new_task:
                print("\n\nSpawning process")
                process = spawn_task_process(new_task)
                if process:
                    print("\n\nProcess spawned")
                    task_db.insert_task(new_task, WORKER_ID, None)
                    store_process_info(process.pid, new_task['taskId'], None)
        
        # Sleep for 10 minutes
        print("\n\nSleeping for 10 minutes")
        time.sleep(15)
        print("\n\nWaking up")

if __name__ == "__main__":
    try:
        main_loop()
    except KeyboardInterrupt:
        print("Shutting down gracefully...")
        cleanup_processes()
        sys.exit(0)
    finally:
        cleanup_processes()