export default interface BruteforceWorkerTask {
    id: string;
    plaintext?: string
    data: {
        table: string;
        minLength: number;
        maxLength: number;
        correctHash: string;
    };
}