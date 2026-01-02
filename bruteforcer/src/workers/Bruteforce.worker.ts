import { bruteforce } from '../utils/PlaintextGenerating';

self.onmessage = (e: MessageEvent) => {
  const { table, minLength, maxLength, correctHash } = e.data;
  
  bruteforce({
    table,
    minLength,
    maxLength,
    correctHash,
    doneCallback: (plaintext: string) => {
      self.postMessage({ type: 'success', plaintext });
    }
  });
};