import EnvLoader from "./DotEnv";
import type Task from "../structures/BruteforceWorkerTask";
import { getCharTable } from "./PlaintextGenerating";

const getBaseUrl = (): string|null =>  {
    const baseUrl: string|null = new EnvLoader().get<string>("BACKEND_URL");
    if(!baseUrl) {
        console.error('BACKEND_URL is missing from environment');
        return null;
    }
    return baseUrl;
}


const poll = async (freeWorkers: number, doneCallback: (tasks: Task[]|null) => void): Promise<void> => {
    
    const baseUrl = getBaseUrl();

    if(!baseUrl) return;

    const resp = await fetch(`${baseUrl}/poll?worker_count=${freeWorkers}&test=0`);
    const payload = await resp.json();
    if(!payload?.success) {
        console.error(`Backend call failed with message: "${payload?.message || 'unknown'}"`);
        return;
    }

    const data = payload.data || null;

    if(!data) {
        doneCallback(null);
        return;
    }
    doneCallback(
        data.map(
            (item: any) => {
                return {
                    id: item.id,
                    data: {
                        table: getCharTable({
                            letters: item.chars.letters || true,
                            numbers: item.chars.numbers || true,
                            caps: item.chars.caps || false,
                            specials: item.chars.specials || false
                        }),
                        minLength: item.minLength,
                        maxLength: item.maxLength,
                        correctHash: item.correctHash
                    }
                }
            }
        )
    );
}

const finish = (plaintext: string, taskId: string): void => {
    const baseUrl = getBaseUrl();

    if(!baseUrl) return;

    fetch(`${baseUrl}/finish?plain=${plaintext}&id=${taskId}`);
}

const fail = (taskId: string): void => {
    const baseUrl = getBaseUrl();

    if(!baseUrl) return;

    fetch(`${baseUrl}/fail?id=${taskId}`);
}

const pick = (taskId: string): void => {
    const baseUrl = getBaseUrl();

    if(!baseUrl) return;

    fetch(`${baseUrl}/pick?id=${taskId}`);
}

export {finish, fail, pick};
export default poll;