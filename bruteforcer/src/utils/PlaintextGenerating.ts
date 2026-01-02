import cacheValue from "./Caching";
import hashPassword from "./Hashing";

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
export async function bruteforce(
    {table, minLength, maxLength, correctHash, doneCallback} : BruteForceOpts
){
    let hash, plaintext : string;
    let outOfBounds : boolean = false;
    const tableSize: number = table.length;
    const ptrs : Array<number> = Array(minLength).fill(0);
    let tries: number = 0;

    const getPlaintext = () =>
        ptrs.map(
            (ptr: number) => table[ptr]
        ).join('')
    ;

    const resetOutOfBounds = () => {
        outOfBounds = tries >= Math.pow(tableSize, maxLength);
    };

    const movePtrs = () => {
        let n = tries;
        let length =  Math.floor(tries / tableSize);
        for (let i = 0; i < length && n > 0; i++) {
            ptrs[i] = n % tableSize;
            n = Math.floor(n / tableSize);
        }
    }
    
    do {
        tries++;
        resetOutOfBounds();

        plaintext = getPlaintext();
        hash = await cacheValue("hashes", plaintext, async () => {
            return await hashPassword(plaintext);
        });
        if(tries % 10 == 0) console.log("ptext", plaintext, "hash", hash);
        movePtrs();
    } while (hash != correctHash && !outOfBounds);

    doneCallback(plaintext);

}