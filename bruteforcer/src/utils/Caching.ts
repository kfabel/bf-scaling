const DB_NAME = 'CacheDB';
const DB_VERSION = 1;

const decoder = new TextDecoder();

function initDB(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, DB_VERSION);
        
        request.onerror = () => reject(request.error);
        request.onsuccess = () => resolve(request.result);
        
        request.onupgradeneeded = (event) => {
            const db = (event.target as IDBOpenDBRequest).result;
            if (!db.objectStoreNames.contains('cache')) {
                db.createObjectStore('cache', { keyPath: 'id' });
            }
        };
    });
}

export type HashPair = {
    plaintext: Uint8Array,
    hash?: string 
};

export default async function cacheValue(_: string, key: string, valueCallback: () => string|Promise<string>): Promise<string> {
    const cacheKey: string = key;
    
    try {
        const db = await initDB();
        
        const transaction = db.transaction(['cache'], 'readonly');
        const store = transaction.objectStore('cache');
        const getRequest = store.get(cacheKey);
        
        const cachedValue = await new Promise<string | null>((resolve, reject) => {
            getRequest.onsuccess = () => {
                const result = getRequest.result;
                resolve(result ? result.value : null);
            };
            getRequest.onerror = () => reject(getRequest.error);
        });
        
        if (cachedValue !== null) {
            db.close();
            return cachedValue;
        }
        
        const itemToStore = await valueCallback();
        const writeTransaction = db.transaction(['cache'], 'readwrite');
        const writeStore = writeTransaction.objectStore('cache');
        writeStore.put({ id: cacheKey, value: itemToStore });
        
        await new Promise<void>((resolve, reject) => {
            writeTransaction.oncomplete = () => resolve();
            writeTransaction.onerror = () => reject(writeTransaction.error);
        });
        
        db.close();
        return itemToStore;
    } catch (error) {
        console.error('IndexedDB error, falling back to valueCallback:', error);
        return await valueCallback();
    }
}


export async function getHashes(batch: HashPair[]): Promise<void> {
    try {
        const db = await initDB();
        const transaction = db.transaction(['cache'], 'readonly');
        const store = transaction.objectStore('cache');
        
        const lookupPromises = batch.map((pair) => {
            const cacheKey = pair.plaintext;
            return new Promise<string | null>((resolve, reject) => {
                const getRequest = store.get(decoder.decode(cacheKey));
                getRequest.onsuccess = () => {
                    const result = getRequest.result;
                    resolve(result ? result.value : null);
                };
                getRequest.onerror = () => reject(getRequest.error);
            });
        });
        
        const results = await Promise.all(lookupPromises);
        
        batch.forEach((pair, i) => {
            if (results[i] !== null) {
                pair.hash = results[i]!;
            }
        });
        
        db.close();
    } catch (error) {
        console.error('IndexedDB getHashes error:', error);
    }
}

export async function storeHashes(batch: HashPair[]): Promise<void> {
    try {
        const db = await initDB();
        const transaction = db.transaction(['cache'], 'readwrite');
        const store = transaction.objectStore('cache');
        
        batch.forEach((pair) => {
            if (pair.hash) {
                const cacheKey = decoder.decode(
                    pair.plaintext.buffer ? 
                        pair.plaintext : new Uint8Array(pair.plaintext)
                );
                store.put({ id: cacheKey, value: pair.hash });
            }
        });
        
        await new Promise<void>((resolve, reject) => {
            transaction.oncomplete = () => resolve();
            transaction.onerror = () => reject(transaction.error);
        });
        
        db.close();
    } catch (error) {
        console.error('IndexedDB storeHashes error:', error);
    }
}

export async function findPlain(hash: string): Promise<string | null> {
    try {
        const db = await initDB();
        const transaction = db.transaction(['cache'], 'readonly');
        const store = transaction.objectStore('cache');
        
        return new Promise<string | null>((resolve, reject) => {
            const cursorRequest = store.openCursor();
            
            cursorRequest.onsuccess = (event) => {
                const cursor = (event.target as IDBRequest<IDBCursorWithValue>).result;
                
                if (cursor) {
                    if (cursor.value.value === hash) {
                        db.close();
                        resolve(cursor.value.id); // Return the plaintext (id)
                        return;
                    }
                    cursor.continue();
                } else {
                    // No match found
                    db.close();
                    resolve(null);
                }
            };
            
            cursorRequest.onerror = () => {
                db.close();
                reject(cursorRequest.error);
            };
        });
    } catch (error) {
        console.error('IndexedDB findPlain error:', error);
        return null;
    }
}