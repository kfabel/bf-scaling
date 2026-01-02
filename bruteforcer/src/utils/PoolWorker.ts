import type Task from "../structures/BruteforceWorkerTask";
import BruteforceWorker from "../workers/Bruteforce.worker?worker"

export default class PoolWorker {
    readonly id: number;
    readonly worker: Worker;
    currentTask: Task | null = null;

    constructor(id: number) {
        this.id = id;
        this.worker = new BruteforceWorker({ name: id.toString() });
    }

    assignTask(task: Task): void {
        this.currentTask = task;
        this.worker.postMessage(task.data);
    }

    clearTask(): void {
        this.currentTask = null;
    }

    terminate(): void {
        this.worker.terminate();
    }

    setMessageHandler(handler: (e: MessageEvent) => void): void {
        this.worker.onmessage = handler;
    }

    setErrorHandler(handler: (e: ErrorEvent) => void): void {
        this.worker.onerror = handler;
    }
}