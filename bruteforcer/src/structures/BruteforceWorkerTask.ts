export default interface BruteforceWorkerTask {
    id: string;
    plaintext?: string
    data: {
        table: Uint8Array;
        minLength: number;
        maxLength: number;
        correctHash: string;
    };
}