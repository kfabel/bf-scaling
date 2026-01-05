import Queue from "../structures/Queue";
import { getCharTable, type BruteForceOpts, type CharOpts } from "./PlaintextGenerating";
import PoolWorker from "./PoolWorker";

export interface PoolOpts {
    chars: CharOpts;
    workerCount: number;
}

export interface PoolType {
    charTable: Uint8Array;
    workerCount: number;
    workers: Array<PoolWorker>;
    freeWorkers: Queue<PoolWorker>;
    taskQueue: Queue<BruteForceOpts>;
    configure: (config: PoolOpts) => void;
    addTask: (task: BruteForceOpts) => void;
    terminate: () => void;
    setSuccessHandler: (handler: (task: BruteForceOpts) => void) => void;
    setErrorHandler: (handler: (error: any, task: BruteForceOpts) => void) => void;
}

class WorkerPool implements PoolType {
    charTable: Uint8Array = new Uint8Array;
    workerCount: number = 0;
    workers: PoolWorker[] = [];
    freeWorkers: Queue<PoolWorker> = new Queue<PoolWorker>();
    taskQueue: Queue<BruteForceOpts> = new Queue<BruteForceOpts>();

    initialized: boolean = false;
    
    private onTaskSuccess?: (task: BruteForceOpts) => void;
    private onTaskError?: (error: any, task: BruteForceOpts) => void;


    addTask(task: BruteForceOpts): void {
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

    setSuccessHandler(handler: (task: BruteForceOpts) => void): void {
        this.onTaskSuccess = handler;
    }

    setErrorHandler(handler: (error: any, task: BruteForceOpts) => void): void {
        this.onTaskError = handler;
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
        if(e.data.type === 'success') {
            console.log(`Worker ${worker.id} completed a task`);
            
            // Call the success handler if set
            if(this.onTaskSuccess && e.data.plaintext && e.data.task) {
                this.onTaskSuccess(e.data.task);
            }
        }

        worker.clearTask();

        this.freeWorkers.enqueue(worker);


        this.assignNextTask();
    }

    private handleWorkerError(worker: PoolWorker, error: ErrorEvent): void {
        console.error(`Worker ${worker.id} encountered an error:`, error);
        
        // Call the error handler if set
        if(this.onTaskError && worker.currentTask) {
            // Extract task info from currentTask if needed
            this.onTaskError(error, worker.currentTask); // Adjust as needed
        }
        
        worker.clearTask();
        this.freeWorkers.enqueue(worker);

        this.assignNextTask();
    }




}

const Pool = new WorkerPool();

export default Pool;