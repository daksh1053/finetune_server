import sys
import subprocess
import importlib
import multiprocessing
import time
import psutil
import GPUtil
import queue
import signal
import logging
import threading
import json
import sqlite3
from pathlib import Path
from typing import List, Dict, Optional, Union, Tuple, Set
from dataclasses import dataclass, asdict
from datetime import datetime
from contextlib import contextmanager
from enum import Enum
import atexit
from concurrent.futures import ThreadPoolExecutor

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    handlers=[
        logging.FileHandler('gpu_worker.log'),
        logging.StreamHandler()
    ]
)
logger = logging.getLogger(__name__)

class TaskStatus(Enum):
    PENDING = "pending"
    RUNNING = "running"
    COMPLETED = "completed"
    FAILED = "failed"
    RETRY = "retry"
    CANCELLED = "cancelled"

class TaskPriority(Enum):
    LOW = 0
    MEDIUM = 1
    HIGH = 2
    CRITICAL = 3

@dataclass
class TaskMetrics:
    start_time: float
    end_time: Optional[float] = None
    gpu_utilization: List[float] = None
    memory_usage: List[float] = None
    retry_count: int = 0

@dataclass
class Task:
    task_id: str
    task_type: str
    required_gpus: int
    kill_for_gpus: bool
    max_runtime: int
    priority: TaskPriority
    status: TaskStatus
    params: Dict
    retry_limit: int = 3
    dependencies: List[str] = None
    metrics: Optional[TaskMetrics] = None
    created_at: float = time.time()

class DatabaseManager:
    def __init__(self, db_path: str = "gpu_worker.db"):
        self.db_path = db_path
        self._init_db()
        atexit.register(self.cleanup)

    def _init_db(self):
        with self._get_connection() as conn:
            conn.execute("""
                CREATE TABLE IF NOT EXISTS tasks (
                    task_id TEXT PRIMARY KEY,
                    task_data TEXT,
                    status TEXT,
                    created_at FLOAT,
                    updated_at FLOAT
                )
            """)
            conn.execute("""
                CREATE TABLE IF NOT EXISTS metrics (
                    task_id TEXT,
                    metric_type TEXT,
                    value FLOAT,
                    timestamp FLOAT,
                    PRIMARY KEY (task_id, metric_type, timestamp)
                )
            """)

    @contextmanager
    def _get_connection(self):
        conn = sqlite3.connect(self.db_path)
        try:
            yield conn
        finally:
            conn.close()

    def save_task(self, task: Task):
        with self._get_connection() as conn:
            conn.execute(
                "INSERT OR REPLACE INTO tasks VALUES (?, ?, ?, ?, ?)",
                (task.task_id, json.dumps(asdict(task)), task.status.value, 
                 task.created_at, time.time())
            )

    def cleanup(self):
        logger.info("Cleaning up database connections...")

class MetricsCollector:
    def __init__(self, db_manager: DatabaseManager):
        self.db_manager = db_manager
        self.collection_interval = 5  # seconds
        self._stop_event = threading.Event()
        self._metrics_thread = None

    def start(self):
        self._metrics_thread = threading.Thread(target=self._collect_metrics, daemon=True)
        self._metrics_thread.start()

    def stop(self):
        self._stop_event.set()
        if self._metrics_thread:
            self._metrics_thread.join(timeout=5)

    def _collect_metrics(self):
        while not self._stop_event.is_set():
            try:
                gpu_utils = GPUtil.getGPUs()
                for gpu in gpu_utils:
                    self._save_metric("gpu_util", gpu.load, gpu.id)
                    self._save_metric("gpu_memory", gpu.memoryUtil, gpu.id)
            except Exception as e:
                logger.error(f"Error collecting metrics: {e}")
            time.sleep(self.collection_interval)

    def _save_metric(self, metric_type: str, value: float, gpu_id: int):
        with self.db_manager._get_connection() as conn:
            conn.execute(
                "INSERT INTO metrics VALUES (?, ?, ?, ?)",
                (f"gpu_{gpu_id}", metric_type, value, time.time())
            )

class TaskQueue:
    def __init__(self, db_manager: DatabaseManager):
        self._queue = queue.PriorityQueue()
        self._tasks: Dict[str, Task] = {}
        self._lock = threading.Lock()
        self._db_manager = db_manager
        self._retry_delay = 30  # seconds
        self._load_persisted_tasks()

    def _load_persisted_tasks(self):
        with self._db_manager._get_connection() as conn:
            for row in conn.execute("SELECT task_data FROM tasks WHERE status != 'completed'"):
                task_data = json.loads(row[0])
                task = Task(**task_data)
                self.add_task(task)

    def add_task(self, task: Task):
        with self._lock:
            # Check dependencies
            if task.dependencies:
                for dep_id in task.dependencies:
                    if dep_id in self._tasks and \
                       self._tasks[dep_id].status != TaskStatus.COMPLETED:
                        logger.info(f"Task {task.task_id} waiting for dependency {dep_id}")
                        return False

            self._queue.put((-task.priority.value, task.created_at, task))
            self._tasks[task.task_id] = task
            self._db_manager.save_task(task)
            return True

    def get_next_task(self) -> Optional[Task]:
        with self._lock:
            try:
                if self._queue.empty():
                    return None
                _, _, task = self._queue.get_nowait()
                
                # Verify dependencies again before returning
                if task.dependencies:
                    unmet_deps = [dep_id for dep_id in task.dependencies
                                if dep_id in self._tasks and
                                self._tasks[dep_id].status != TaskStatus.COMPLETED]
                    if unmet_deps:
                        # Put task back in queue
                        self.add_task(task)
                        return None

                task.status = TaskStatus.RUNNING
                self._db_manager.save_task(task)
                return task
            except queue.Empty:
                return None

    def update_task_status(self, task_id: str, status: TaskStatus, 
                          result: Optional[Dict] = None):
        with self._lock:
            if task_id in self._tasks:
                task = self._tasks[task_id]
                task.status = status
                
                if status == TaskStatus.FAILED:
                    if not hasattr(task, 'retry_count'):
                        task.retry_count = 0
                    
                    if task.retry_count < task.retry_limit:
                        task.retry_count += 1
                        task.status = TaskStatus.RETRY
                        # Re-add task to queue after delay
                        threading.Timer(
                            self._retry_delay,
                            lambda: self.add_task(task)
                        ).start()
                    
                if result:
                    task.result = result
                self._db_manager.save_task(task)

class GPUManager:
    def __init__(self, total_gpus: int):
        self.total_gpus = total_gpus
        self.assignments: Dict[int, List[int]] = {}
        self._lock = threading.Lock()
        self.health_status: Dict[int, bool] = {i: True for i in range(total_gpus)}
        self._start_health_monitoring()
        logger.info(f"Initialized GPU Manager with {total_gpus} GPUs")

    def _start_health_monitoring(self):
        def monitor_gpus():
            while True:
                try:
                    gpus = GPUtil.getGPUs()
                    for gpu in gpus:
                        self.health_status[gpu.id] = gpu.memoryUtil < 0.95
                except Exception as e:
                    logger.error(f"GPU monitoring error: {e}")
                time.sleep(10)

        threading.Thread(target=monitor_gpus, daemon=True).start()

    @contextmanager
    def gpu_assignment(self, required_gpus: int, kill_for_gpus: bool) -> Optional[List[int]]:
        pid = None
        gpu_ids = None
        try:
            pid = multiprocessing.current_process().pid
            gpu_ids = self._assign_gpus(pid, required_gpus, kill_for_gpus)
            if gpu_ids:
                logger.info(f"Assigned GPUs {gpu_ids} to process {pid}")
                yield gpu_ids
            else:
                logger.warning(f"Failed to assign {required_gpus} GPUs to process {pid}")
                yield None
        finally:
            if pid and gpu_ids:
                self.release_gpus(pid)
                logger.info(f"Released GPUs {gpu_ids} from process {pid}")

    def _assign_gpus(self, pid: int, required_gpus: int, 
                    kill_for_gpus: bool) -> Optional[List[int]]:
        with self._lock:
            # Get healthy GPUs
            healthy_gpus = [gpu_id for gpu_id, is_healthy in self.health_status.items() 
                          if is_healthy]
            
            # Get available GPUs among healthy ones
            used_gpus = set().union(*self.assignments.values()) if self.assignments else set()
            available_gpus = sorted(list(set(healthy_gpus) - used_gpus))
            
            if len(available_gpus) >= required_gpus:
                assigned_gpus = available_gpus[:required_gpus]
                self.assignments[pid] = assigned_gpus
                return assigned_gpus
            
            if kill_for_gpus:
                freed_gpus = self._free_gpus_for_task(required_gpus, healthy_gpus)
                if freed_gpus:
                    self.assignments[pid] = freed_gpus
                    return freed_gpus
            
            return None

    def _free_gpus_for_task(self, required_gpus: int, 
                           healthy_gpus: List[int]) -> Optional[List[int]]:
        if not self.assignments:
            return None
        
        freed_gpus = []
        sorted_pids = sorted(
            self.assignments.keys(),
            key=lambda pid: psutil.Process(pid).create_time(),
            reverse=True
        )
        
        for pid in sorted_pids:
            try:
                process = psutil.Process(pid)
                gpu_ids = self.assignments[pid]
                
                # Only consider healthy GPUs
                healthy_assigned_gpus = [gpu_id for gpu_id in gpu_ids 
                                       if gpu_id in healthy_gpus]
                
                if healthy_assigned_gpus:
                    process.terminate()
                    try:
                        process.wait(timeout=3)
                    except psutil.TimeoutExpired:
                        process.kill()
                        process.wait()
                    
                    freed_gpus.extend(healthy_assigned_gpus)
                    del self.assignments[pid]
                    
                    if len(freed_gpus) >= required_gpus:
                        return freed_gpus[:required_gpus]
                    
            except psutil.NoSuchProcess:
                if pid in self.assignments:
                    del self.assignments[pid]
                
        return None if len(freed_gpus) < required_gpus else freed_gpus[:required_gpus]

    def release_gpus(self, pid: int):
        with self._lock:
            if pid in self.assignments:
                del self.assignments[pid]

class Worker:
    def __init__(self, gpu_manager: GPUManager, task_queue: TaskQueue):
        self.gpu_manager = gpu_manager
        self.task_queue = task_queue
        self._stop_event = threading.Event()
        self._executor = ThreadPoolExecutor(max_workers=1)

    def execute_task(self, task: Task) -> Dict:
        task.metrics = TaskMetrics(start_time=time.time())
        
        with self.gpu_manager.gpu_assignment(task.required_gpus, 
                                           task.kill_for_gpus) as gpu_ids:
            if not gpu_ids:
                return {"status": "failed", "error": "GPU allocation failed"}
            
            try:
                # Start monitoring task in separate thread
                monitor_future = self._executor.submit(self._monitor_task, task, gpu_ids)
                
                result = self._execute_task_with_timeout(task, gpu_ids)
                
                # Stop monitoring
                self._stop_event.set()
                monitor_future.result(timeout=5)
                
                task.metrics.end_time = time.time()
                return result
                
            except Exception as e:
                logger.error(f"Task execution error: {str(e)}")
                return {"status": "failed", "error": str(e)}
            finally:
                self._stop_event.clear()

    def _execute_task_with_timeout(self, task: Task, gpu_ids: List[int]) -> Dict:
        with ThreadPoolExecutor(max_workers=1) as executor:
            future = executor.submit(self._run_task, task, gpu_ids)
            try:
                return future.result(timeout=task.max_runtime)
            except TimeoutError:
                return {"status": "failed", "error": "Task exceeded max runtime"}

    def _run_task(self, task: Task, gpu_ids: List[int]) -> Dict:
        if task.task_type == "processDataset":
            return self._process_dataset(task, gpu_ids)
        elif task.task_type == "finetuning":
            return self._finetune_model(task, gpu_ids)
        elif task.task_type == "inference":
            return self._run_inference(task, gpu_ids)
        else:
            return {"status": "failed", "error": "Unknown task type"}

    def _monitor_task(self, task: Task, gpu_ids: List[int]):
        gpu_utils = []
        mem_usage = []
        
        while not self._stop_event.is_set():
            try:
                gpus = GPUtil.getGPUs()
                for gpu_id in gpu_ids:
                    gpu = gpus[gpu_id]
                    gpu_utils.append(gpu.load)
                    mem_usage.append(gpu.memoryUtil)
                time.sleep(1)
            except Exception as e:
                logger.error(f"Error monitoring task: {e}")
        
        task.metrics.gpu_utilization = gpu_utils
        task.metrics.memory_usage = mem_usage

    # Implement actual task execution methods here
    def _process_dataset(self, task: Task, gpu_ids: List[int]) -> Dict:
        logger.info(f"Processing dataset for task {task.task_id} on GPUs {gpu_ids}")
        time.sleep(5)  # Simulate processing
        return {"status": "completed", "message": "Dataset processed"}

    def _finetune_model(self, task: Task, gpu_ids: List[int]) -> Dict:
        logger.info(f"Finetuning model for task {task.task_id} on GPUs {gpu_ids}")
        time.sleep(10)  # Simulate finetuning
        return {"status": "completed", "message": "Model finetuned"}

    def _run_inference(self, task: Task, gpu_ids: List[int]) -> Dict:
        logger.info(f"Running inference for task {task.task_id} on GPUs {gpu_ids}")
        time.sleep(5)  # Simulate inference
        return {"status": "completed", "message": "Inference completed"}

class WorkerPool:
    def __init__(self, max_workers: int, gpu_manager: GPUManager, task_queue: TaskQueue):
        self.max_workers = max_workers
        self.gpu_manager = gpu_manager
        self.task_queue = task_queue
        self.workers: Dict[int, Dict] = {}
        self._lock = threading.Lock()
        self._stop_event = threading.Event()
        self._monitor_thread = None
        self.health_check_interval = 5

    def start(self):
        self._monitor_thread = threading.Thread(target=self._monitor_workers, daemon=True)
        self._monitor_thread.start()
        logger.info("Worker pool started")

    def stop(self):
        logger.info("Stopping worker pool...")
        self._stop_event.set()
        self._terminate_all_workers()
        if self._monitor_thread:
            self._monitor_thread.join(timeout=10)
        logger.info("Worker pool stopped")

    def _monitor_workers(self):
        consecutive_failures = 0
        max_consecutive_failures = 3

        while not self._stop_event.is_set():
            try:
                with self._lock:
                    self._cleanup_dead_workers()
                    self._start_new_workers()
                    self._check_worker_health()
                consecutive_failures = 0
                time.sleep(self.health_check_interval)
            except Exception as e:
                logger.error(f"Error in worker monitoring: {e}")
                consecutive_failures += 1
                if consecutive_failures >= max_consecutive_failures:
                    logger.critical("Too many consecutive monitoring failures. Restarting worker pool.")
                    self._restart_worker_pool()
                    consecutive_failures = 0

    def _cleanup_dead_workers(self):
        dead_workers = []
        for pid, worker_info in self.workers.items():
            process = worker_info["process"]
            if not process.is_alive():
                logger.warning(f"Worker {pid} died unexpectedly")
                self.gpu_manager.release_gpus(pid)
                dead_workers.append(pid)
                
                # Handle task failure
                task = worker_info["task"]
                self.task_queue.update_task_status(
                    task.task_id,
                    TaskStatus.FAILED,
                    {"error": "Worker died unexpectedly"}
                )

        for pid in dead_workers:
            del self.workers[pid]

    def _check_worker_health(self):
        """Check health of running workers"""
        for pid, worker_info in self.workers.items():
            try:
                process = psutil.Process(pid)
                if process.memory_percent() > 90:  # Memory threshold
                    logger.warning(f"Worker {pid} using too much memory. Restarting...")
                    self._restart_worker(pid)
                
                # Check if process is stuck (no CPU usage for long time)
                if process.cpu_percent(interval=1) < 0.1:  # CPU threshold
                    worker_info["idle_count"] = worker_info.get("idle_count", 0) + 1
                    if worker_info["idle_count"] > 10:  # Max idle intervals
                        logger.warning(f"Worker {pid} appears stuck. Restarting...")
                        self._restart_worker(pid)
                else:
                    worker_info["idle_count"] = 0

            except psutil.NoSuchProcess:
                continue

    def _restart_worker(self, pid: int):
        """Restart a specific worker"""
        with self._lock:
            if pid in self.workers:
                worker_info = self.workers[pid]
                try:
                    worker_info["process"].terminate()
                    self.gpu_manager.release_gpus(pid)
                    del self.workers[pid]
                except Exception as e:
                    logger.error(f"Error restarting worker {pid}: {e}")

    def _start_new_workers(self):
        while len(self.workers) < self.max_workers:
            task = self.task_queue.get_next_task()
            if not task:
                break

            try:
                worker = Worker(self.gpu_manager, self.task_queue)
                process = multiprocessing.Process(
                    target=self._worker_process,
                    args=(worker, task)
                )
                process.start()

                self.workers[process.pid] = {
                    "process": process,
                    "start_time": time.time(),
                    "task": task,
                    "idle_count": 0
                }
                logger.info(f"Started new worker process {process.pid} for task {task.task_id}")
            except Exception as e:
                logger.error(f"Failed to start worker for task {task.task_id}: {e}")
                self.task_queue.update_task_status(
                    task.task_id,
                    TaskStatus.FAILED,
                    {"error": f"Failed to start worker: {str(e)}"}
                )

    def _worker_process(self, worker: Worker, task: Task):
        try:
            result = worker.execute_task(task)
            self.task_queue.update_task_status(
                task.task_id,
                TaskStatus.COMPLETED if result["status"] == "completed" else TaskStatus.FAILED,
                result
            )
        except Exception as e:
            logger.error(f"Worker process error: {str(e)}")
            self.task_queue.update_task_status(
                task.task_id,
                TaskStatus.FAILED,
                {"error": str(e)}
            )

    def _terminate_all_workers(self):
        """Gracefully terminate all workers"""
        with self._lock:
            for pid, worker_info in list(self.workers.items()):
                try:
                    logger.info(f"Terminating worker {pid}")
                    worker_info["process"].terminate()
                    worker_info["process"].join(timeout=3)
                    self.gpu_manager.release_gpus(pid)
                except Exception as e:
                    logger.error(f"Error terminating worker {pid}: {e}")

    def _restart_worker_pool(self):
        """Completely restart the worker pool"""
        logger.info("Restarting worker pool...")
        self._terminate_all_workers()
        self.workers.clear()
        # Monitor thread will automatically start new workers

class System:
    def __init__(self, max_workers: int):
        self.db_manager = DatabaseManager()
        self.gpu_manager = GPUManager(len(GPUtil.getGPUs()))
        self.task_queue = TaskQueue(self.db_manager)
        self.worker_pool = WorkerPool(max_workers, self.gpu_manager, self.task_queue)
        self.metrics_collector = MetricsCollector(self.db_manager)
        self._setup_signal_handlers()

    def _setup_signal_handlers(self):
        signal.signal(signal.SIGINT, self._handle_shutdown)
        signal.signal(signal.SIGTERM, self._handle_shutdown)

    def _handle_shutdown(self, signum, frame):
        logger.info("Shutdown signal received, cleaning up...")
        self.stop()
        sys.exit(0)

    def start(self):
        logger.info("Starting GPU worker system...")
        self.metrics_collector.start()
        self.worker_pool.start()

    def stop(self):
        logger.info("Stopping system...")
        self.metrics_collector.stop()
        self.worker_pool.stop()
        self.db_manager.cleanup()

    def add_task(self, task: Task):
        return self.task_queue.add_task(task)

def main():
    system = System(max_workers=5)
    
    # Add example tasks
    example_tasks = [
        Task(
            task_id="task1",
            task_type="finetuning",
            required_gpus=2,
            kill_for_gpus=True,
            max_runtime=3600,
            priority=TaskPriority.HIGH,
            status=TaskStatus.PENDING,
            params={"model": "llama", "epochs": 3},
            retry_limit=3
        ),
        Task(
            task_id="task2",
            task_type="inference",
            required_gpus=1,
            kill_for_gpus=False,
            max_runtime=1800,
            priority=TaskPriority.MEDIUM,
            status=TaskStatus.PENDING,
            params={"model": "llama", "batch_size": 32},
            retry_limit=2
        )
    ]
    
    for task in example_tasks:
        system.add_task(task)
    
    try:
        system.start()
        # Keep main thread alive
        while True:
            time.sleep(1)
    except KeyboardInterrupt:
        system.stop()

if __name__ == "__main__":
    main()