import BruteforceWorker from "../workers/Bruteforce.worker?worker"
import type { BruteForceOpts } from "./PlaintextGenerating";
import type Task from "../structures/BruteforceWorkerTask";
import { fail } from "./Polling";

export default class PoolWorker {
    readonly id: number;
    readonly worker: Worker;
    currentTask: BruteForceOpts | null = null;

    constructor(id: number) {
        this.id = id;
        this.worker = new BruteforceWorker({ name: id.toString() });
    }

    assignTask(task: BruteForceOpts): void {
        this.currentTask = task;
        this.worker.postMessage(task);
    }

    clearTask(): void {
        this.currentTask = null;
    }

    terminate(): void {
        
        this.worker.terminate();
    }

    failUnfinishedTasks(): void {
        this.currentTask?.tasks.forEach((task: Task) => {
            if(!task.plaintext) {
                fail(task.id);
            }
        })
    }

    setMessageHandler(handler: (e: MessageEvent) => void): void {
        this.worker.onmessage = handler;
    }

    setErrorHandler(handler: (e: ErrorEvent) => void): void {
        this.worker.onerror = handler;
    }
}