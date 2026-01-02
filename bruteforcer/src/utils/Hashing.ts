import { sha256 } from "@noble/hashes/sha2.js";
const encoder = new TextEncoder();

const toHex = (bytes: Uint8Array): string => {
  let hex = '';
  for (let i = 0; i < bytes.length; i++) {
    hex += (bytes[i] >>> 4).toString(16);
    hex += (bytes[i] & 0xF).toString(16);
  }
  return hex;
};

const hashPassword = (input: string): string => {
  const data = encoder.encode(input);
  const hash = sha256(data);
  return toHex(hash);
}

export default hashPassword;
