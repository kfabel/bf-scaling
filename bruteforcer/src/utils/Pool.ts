import Queue from "../structures/Queue";
import { getCharTable, type CharOpts } from "./PlaintextGenerating";
import PoolWorker from "./PoolWorker";
import type Task from "../structures/BruteforceWorkerTask";

export interface PoolOpts {
    chars: CharOpts;
    workerCount: number;
}

export interface PoolType {
    charTable: string;
    workerCount: number;
    workers: Array<PoolWorker>;
    freeWorkers: Queue<PoolWorker>;
    taskQueue: Queue<Task>;
    configure: (config: PoolOpts) => void;
    addTask: (task: Task) => void;
    terminate: () => void;
}

class WorkerPool implements PoolType {
    charTable: string = "";
    workerCount: number = 0;
    workers: PoolWorker[] = [];
    freeWorkers: Queue<PoolWorker> = new Queue<PoolWorker>();
    taskQueue: Queue<Task> = new Queue<Task>();

    initialized: boolean = false;

    addTask(task: Task): void {
        if(!this.initialized) return this._throwUninitialized();

        this.taskQueue.enqueue(task);
        this.assignNextTask();
    }

    configure(config: PoolOpts): void {
        this.terminate();

        this.charTable = getCharTable(config.chars);
        this.workerCount = config.workerCount;
        this.buildPool();
        this.initialized = true;

        console.log(`Worker pool initialized with ${this.workerCount} workers`);
    }

    terminate(): void {
        this.workers.forEach((worker: PoolWorker) => {
            console.log(`Terminating worker: ${worker.id}`);
            worker.terminate();
        })

        this.workers = [];
        this.freeWorkers.clear();
        this.taskQueue.clear();
        this.initialized = false;
    }

    private _throwUninitialized(): void {
        console.error(
            `The pool has not been initialized, call "WorkerPool.configure()" first`
        );
    }

    private buildPool(): void {
        for(let i = 0; i < this.workerCount; i++) {
            const worker = new PoolWorker(i);

            worker.setMessageHandler((e: MessageEvent) => {
                this.handleWorkerMessage(worker, e);
            })

             worker.setErrorHandler((e: ErrorEvent) => {
                this.handleWorkerError(worker, e);
            })

            this.workers.push(worker);
            this.freeWorkers.enqueue(worker);
        }
    }

    private assignNextTask(): void {
        if(this.taskQueue.isEmpty() || this.freeWorkers.isEmpty()) return;

        const worker = this.freeWorkers.dequeue();
        const task = this.taskQueue.dequeue();

        if(!worker || !task) return;

        worker.assignTask(task);

        this.assignNextTask();
    }

    private handleWorkerMessage(worker: PoolWorker, e: MessageEvent): void {
        const task = worker.currentTask;

        if(e.data.type = 'success') {
            console.log(`Worker ${worker.id} completed task ${task?.id || 'unknown'}`);

            if(task?.onSuccess) {
                task.onSuccess(e.data.plaintext, task);
            }
        }

        worker.clearTask();

        this.freeWorkers.enqueue(worker);


        this.assignNextTask();
    }

    private handleWorkerError(worker: PoolWorker, error: ErrorEvent): void {
         const task = worker.currentTask;

        console.error(`Worker ${worker.id} encountered an error:`, error);
        
        if (task?.onError) {
            task.onError(error, task);
        }

        // Clear task and re-enqueue worker
        worker.clearTask();
        this.freeWorkers.enqueue(worker);

        this.assignNextTask();
    }




}

const Pool = new WorkerPool();

export default Pool;