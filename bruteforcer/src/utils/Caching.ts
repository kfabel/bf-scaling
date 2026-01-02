const DB_NAME = 'CacheDB';
const DB_VERSION = 1;

// Initialize IndexedDB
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

export default async function cacheValue(bucket: string, key: string, valueCallback: () => string|Promise<string>): Promise<string> {
    const cacheKey: string = `${bucket}_${key}`;
    
    try {
        const db = await initDB();
        
        // Try to get from cache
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
        
        // If not in cache, compute and store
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