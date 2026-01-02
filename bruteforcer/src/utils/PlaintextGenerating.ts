import {type HashPair, getHashes, storeHashes} from "./Caching";
import hashPassword from "./Hashing";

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
    table : string, 
    minLength: number, 
    maxLength: number,
    correctHash: string,
    doneCallback: (plaintext: string) => void;
}

function validateSha256(hash: string): boolean {
    return /^[a-f0-9]{64}$/i.test(hash);
}

export async function bruteforce({
    table,
    minLength, 
    maxLength, 
    correctHash,
    doneCallback
} : BruteForceOpts ) : Promise<void> {

    if(!validateSha256(correctHash)) {
        doneCallback("!!INVALID_HASH!!");
        return;
    }

    const tableSize: number = table.length;
    let ptrs : Uint8Array = new Uint8Array(minLength);
    let tries: number = 0;

    let it = 0;

    const maxLen = maxLength || 24;

    const plaintextBuffer = new Array(maxLen);


    const maxTries = Math.pow(tableSize, maxLen);

    const getPlaintext = (len: number): string => {
        for(let i = 0; i < len; i++) {
            plaintextBuffer[i] = table[ptrs[i]];
        }
        return plaintextBuffer.slice(0, len).join('');
    }


    const movePtrs = (): boolean => {
        tries++;
        if (tries >= maxTries) return false;

        let carry = true;
        for (let i = 0; i < ptrs.length; i++) {
            if(carry){
                ptrs[i]++;
                if (ptrs[i] < tableSize) {
                    carry = false;
                    break;
                }
                ptrs[i] = 0;
            }
        }

        if (carry && ptrs.length < maxLen) {
            ptrs = new Uint8Array(ptrs.length + 1);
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
            if(batch[i].hash === correctHash) {
                doneCallback(batch[i].plaintext);
                return;
            }
        }
        if(it % 100 == 0) console.log(batch[batch.length - 1]);
    } while (tries < maxTries);

}