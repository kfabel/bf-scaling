import {type HashPair, getHashes, storeHashes} from "./Caching";
import type Task from "../structures/BruteforceWorkerTask";
import hashPassword from "./Hashing";
import { finish } from "./Polling";

const BATCH_SIZE = 1000;
const pepper = "cajovna-2025-";



export type CharOpts = {
    letters: boolean,
    numbers: boolean,
    caps: boolean,
    specials: boolean
};

export function getCharTable({letters, numbers, caps, specials} : CharOpts): string {
    let table: string = "";

    if(letters) table += "abcdefghijklmnopqrstuvwxyz";
    if(numbers) table += "1234567890";
    if(caps) table += "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    if(specials) table += "+-.:,?!@#$%^&*_=<>[]{}()|\\/'\"`;~";


    return table;
}

export type BruteForceOpts = {
    tasks: Array<Task>,
    startOffset: number,
    stepSize: number
}
function validateSha256(hash: string): boolean {
    return /^[a-f0-9]{64}$/i.test(hash);
}

function offsetToPtrs(offset: number, tableSize: number, minLength: number): Uint8Array {
    if (offset === 0) return new Uint8Array(minLength);
    
    let remaining = offset;
    let length = minLength;
    
    // Calculate which length we're at
    while (remaining >= Math.pow(tableSize, length)) {
        remaining -= Math.pow(tableSize, length);
        length++;
    }
    
    const ptrs = new Uint8Array(length);
    
    // Convert remaining offset to pointer positions
    for (let i = 0; i < length; i++) {
        ptrs[i] = remaining % tableSize;
        remaining = Math.floor(remaining / tableSize);
    }
    
    return ptrs;
}

export async function bruteforce({tasks: tasks, startOffset: startOffset, stepSize: stepSize} : BruteForceOpts ) : Promise<void> {

    const correctHashes: Map<string, Task> = new Map<string, Task>();

    tasks.forEach((task: Task) => {
        const correctHash = task.data.correctHash;
         if(!validateSha256(correctHash)) {
                task.plaintext = "!!INVALID_HASH!!";
            return;
        }
        correctHashes.set(correctHash, task);
    });

    const table = [...new Set(tasks.flatMap(task => task.data.table.split('')))].join('');

   

    const tableSize: number = Math.max(...tasks.map((task: Task): number => task.data.table.length));
    const minLength: number = Math.min(...tasks.map((task: Task) => task.data.minLength));
    const maxLength: number = Math.max(...tasks.map((tasks: Task) => tasks.data.maxLength))
    let ptrs : Uint8Array = offsetToPtrs(startOffset, tableSize, minLength);
    let tries: number = startOffset;

    let it = 0;

    const maxLen = maxLength ? maxLength : 12;

    const plaintextBuffer = new Array(maxLen);


    const maxTries = Math.pow(tableSize, maxLen);

    const getPlaintext = (len: number): string => {
        for(let i = 0; i < len; i++) {
            plaintextBuffer[i] = table[ptrs[i]];
        }
        return plaintextBuffer.slice(0, len).join('');
    }


    const movePtrs = (): boolean => {
        tries += stepSize;
        if (tries >= maxTries) return false;

        let carry = stepSize;
        for (let i = 0; i < ptrs.length && carry > 0; i++) {
            ptrs[i] += carry;
            carry = Math.floor(ptrs[i] / tableSize);
            ptrs[i] = ptrs[i] % tableSize;
        }

        if (carry > 0 && ptrs.length < maxLen) {
            const newPtrs = new Uint8Array(ptrs.length + 1);
            newPtrs.set(ptrs);
            newPtrs[ptrs.length] = carry % tableSize;
            ptrs = newPtrs;
        }

        return true;
    }
    
    do {
        it ++;
        const batch: HashPair[] = new Array(BATCH_SIZE);
        let batchCount = 0;


        while (batchCount < BATCH_SIZE && tries < maxTries) {
            batch[batchCount++] = {
                plaintext: getPlaintext(ptrs.length)
            };
            if (!movePtrs()) break;
        }

        batch.length = batchCount;

        await getHashes(batch);

        const uncached = batch.filter((p: HashPair) => !p.hash);

        if (uncached.length > 0) {
            uncached.forEach(p => {
                p.hash = hashPassword(pepper + p.plaintext);
            });
            
            await storeHashes(uncached);
        }
        
        for (let i = 0; i < batch.length; i++) {
            const doneTask = correctHashes.get(batch[i].hash||'');
            if(doneTask){
                doneTask.plaintext = batch[i].plaintext
                finish(doneTask.plaintext, doneTask.id);
            }

        }
        if(it % 10 == 0) console.log(batch[batch.length - 1]);
    } while (tries < maxTries && tasks.filter((task: Task) => !task.plaintext).length > 0);

}