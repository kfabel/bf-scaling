import cacheValue, {findPlain, type HashPair} from "./Caching";
import type Task from "../structures/BruteforceWorkerTask";
import hashPassword, { hashSameSize32 } from "./Hashing";
import { finish } from "./Polling";

const BATCH_SIZE = 50000;
const pepper = "cajovna-2025-";
const encoder = new TextEncoder();
const decoder = new TextDecoder();
const encPepper = encoder.encode(pepper);
const debug = false;



export type CharOpts = {
    letters: boolean,
    numbers: boolean,
    caps: boolean,
    specials: boolean
};

export function getCharTable({letters, numbers, caps, specials} : CharOpts): Uint8Array {
    const parts: Uint8Array[] = [];

    if(letters) parts.push(encoder.encode("abcdefghijklmnopqrstuvwxyz"));
    if(numbers) parts.push(encoder.encode("1234567890"));
    if(caps) parts.push(encoder.encode("ABCDEFGHIJKLMNOPQRSTUVWXYZ"));
    if(specials) parts.push(encoder.encode("+-.:,?!@#$%^&*_=<>[]{}()|\\/'\"`;~"));

    const totalLength = parts.reduce((sum, arr) => sum + arr.length, 0);
    const table = new Uint8Array(totalLength);
    
    let offset = 0;
    for (const part of parts) {
        table.set(part, offset);
        offset += part.length;
    }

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

    tasks.forEach(async (task: Task) => {
        const correctHash = task.data.correctHash;
        if(!validateSha256(correctHash)) {
            task.plaintext = "!!INVALID_HASH!!";
            return;
        }
        const plain = await findPlain(correctHash);
        if(plain) {
            task.plaintext = plain;
            finish(plain, task.id);
            return;
        }
        correctHashes.set(correctHash, task);
    });

    // Merge all unique bytes from all task tables
    const allBytes = new Set<number>();
    for (const task of tasks) {
        for (const byte of task.data.table) {
            allBytes.add(byte);
        }
    }
    const table = new Uint8Array([...allBytes].sort((a, b) => a - b));

    const tableSize: number = Math.max(...tasks.map((task: Task): number => task.data.table.length));
    const minLength: number = Math.min(...tasks.map((task: Task) => task.data.minLength));
    const maxLength: number = Math.max(...tasks.map((tasks: Task) => tasks.data.maxLength))
    let ptrs : Uint8Array = offsetToPtrs(startOffset, tableSize, minLength);
    let tries: number = startOffset;

    let it = 0;

    const maxLen = maxLength ? maxLength : 12;

    const maxTries = Math.pow(tableSize, maxLen);

    const getPlaintext = (len: number): Uint8Array => {
        const result = new Uint8Array(len);
        for(let i = 0; i < len; i++) {
            result[i] = table[ptrs[i]];
        }
        return result;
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
    let timestamp: number = Date.now();
    do {
        it ++;
        const batch: HashPair[] = new Array(BATCH_SIZE);
        let batchCount = 0;

        if (debug) performance.mark('plain-gen-start');
        while (batchCount < BATCH_SIZE && tries < maxTries) {
            batch[batchCount++] = {
                plaintext: (
                    () => {
                        const pt = getPlaintext(ptrs.length);
                        const combined = new Uint8Array(encPepper.length + pt.length);
                        combined.set(encPepper);
                        combined.set(pt, encPepper.length);
                        return combined;
                    }
                )()
            };
            if (!movePtrs()) break;
        }
        batch.length = batchCount;
        if(debug) {
            performance.mark('plain-gen-end');
            performance.measure('plain-gen-duration');
            performance.mark('batch-split-start');
        }

        const groupedBySize = new Map<number, HashPair[]>();
        const nonAligned = [];
        
        for (const p of batch) {
            const byteLength = p.plaintext.length;
            if (byteLength % 4 === 0) {
                if (!groupedBySize.has(byteLength)) {
                    groupedBySize.set(byteLength, []);
                }
                groupedBySize.get(byteLength)!.push(p);
            } else {
                nonAligned.push(p);
            }
        }
        if(debug) {
            performance.mark('batch-split-end');
            performance.measure('batch-split-duration');
            performance.mark('hashing-start');
        }
        await Promise.all([
            ...Array.from(groupedBySize.values()).map(async (group) => {
                const hashes = await hashSameSize32(
                    group.map((pair: HashPair) => pair.plaintext)
                );

                for(let i = 0; i < hashes.length; i++) {
                    group[i].hash = hashes[i];
                }
            }),
            ...nonAligned.map(async (p) => {
                p.hash = hashPassword(p.plaintext);
            })
        ]);

        if(debug) {
            performance.mark('hashing-end');
            performance.measure('hashing-duration');
            performance.mark('validation-start');
        }
        
        for (let i = 0; i < batch.length; i++) {
            const hash = batch[i].hash;
            if(!hash) continue;

            const doneTask = correctHashes.get(hash||'');
            if(doneTask){
                doneTask.plaintext = decoder.decode(batch[i].plaintext).replace(pepper, '');
                correctHashes.delete(hash);
                cacheValue("", doneTask.plaintext, () => hash||'')
                finish(doneTask.plaintext, doneTask.id);

                if (correctHashes.size === 0) break;
            }

        }
        if(debug) {
            performance.mark('validation-end')
            performance.measure('validation-duration');
            console.table(performance.getEntriesByType('measure'));
        }

        if(it % 100 == 0) {
            const ops = BATCH_SIZE * 100;
            const deltaTime = Date.now() - timestamp;
            console.log(
                `plain: ${decoder.decode(batch[batch.length - 1].plaintext)}`,
                `performed: ${ops} oprations in ${deltaTime} ms`,
                `at speed ${(ops / deltaTime).toPrecision(2)} kops`
            )
        };
    } while (tries < maxTries && tasks.filter((task: Task) => !task.plaintext).length > 0);

    console.log("worker completed all subtasks");
}