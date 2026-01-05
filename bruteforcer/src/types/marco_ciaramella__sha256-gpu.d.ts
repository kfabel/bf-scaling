declare module '@marco_ciaramella/sha256-gpu' {
  export function sha256_gpu(messages: Uint8Array[]): Promise<Uint8Array>;
}
