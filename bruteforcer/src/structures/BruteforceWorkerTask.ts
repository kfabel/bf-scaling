export default interface BruteforceWorkerTask {
    id: string;
    data: {
        table: string;
        minLength: number;
        maxLength: number;
        correctHash: string;
    };
    onSuccess?: (plaintext: string) => void;
    onError?: (error: any) => void;
}