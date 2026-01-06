import { sha256 } from "@noble/hashes/sha2.js";
import { sha256_gpu } from "@marco_ciaramella/sha256-gpu";

const hexTable = '0123456789abcdef';

const toHex = (bytes: Uint8Array): string => {
    let hex = '';
    for (let i = 0; i < bytes.length; i++) {
        hex += hexTable[bytes[i] >>> 4] + hexTable[bytes[i] & 0xF];
    }
    return hex;
};

const hashPassword = (input: Uint8Array): string => {
  const hash = sha256(input);
  return toHex(hash);
}

const isWebGPUAvailable = async (): Promise<boolean> => {
  if (!navigator.gpu) return false;
  try {
    const adapter = await navigator.gpu.requestAdapter();
    return adapter !== null;
  } catch {
    return false;
  }
};

let webGPUSupported: boolean | null = null;

const hashSameSize32 = async (inputs: Uint8Array[]): Promise<string[]> => {
  if (webGPUSupported === null) {
    webGPUSupported = await isWebGPUAvailable();
    console.log(`WebGPU ${webGPUSupported ? 'available' : 'not available'}, using ${webGPUSupported ? 'GPU' : 'CPU'} hashing`);
  }

  if (!webGPUSupported) {
    return inputs.map(input => {
      const hash = sha256(input);
      return toHex(hash);
    });
  }

  // GPU path
  let l = inputs[0].length;
  inputs.forEach((input: Uint8Array) => {
    if(input.length !== l) throw new Error("All inputs must be of the same length");
    l = input.length;
    if(l % 4 !== 0) {
      console.log(inputs);
      throw new Error("All inputs must be divisible by 4B");
    }
  })

  try {
    const res = await sha256_gpu(inputs);

    const unpacked: string[] = [];

    for(let i = 0; i < res.length; i += 32) {
      let hex: string = '';
      for (let j = 0; j < 32; j++) {
        hex += (res[i+j] >>> 4).toString(16);
        hex += (res[i+j] & 0xF).toString(16);
      }
      unpacked.push(hex);
    }

    return unpacked;
  } catch (error) {
    console.warn('GPU hashing failed, falling back to CPU:', error);
    // Fallback to CPU on error
    return inputs.map(input => {
      const hash = sha256(input);
      return toHex(hash);
    });
  }
}

export default hashPassword;
export {hashSameSize32};
