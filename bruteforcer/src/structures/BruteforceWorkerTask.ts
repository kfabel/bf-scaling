export default interface BruteforceWorkerTask {
    id: string;
    data: {
        table: string;
        minLength: number;
        maxLength: number;
        correctHash: string;
    };
    onSuccess?: (plaintext: string, task: BruteforceWorkerTask) => void;
    onError?: (error: any, task: BruteforceWorkerTask) => void;
}