declare module '@marco_ciaramella/sha256-gpu' {
  export function sha256_gpu(messages: Uint8Array[]): Promise<Uint8Array>;
}

// WebGPU type definitions
interface GPU {
  requestAdapter(options?: GPURequestAdapterOptions): Promise<GPUAdapter | null>;
}

interface GPURequestAdapterOptions {
  powerPreference?: 'low-power' | 'high-performance';
}

interface GPUAdapter {
  requestDevice(): Promise<GPUDevice>;
}

interface GPUDevice {}

interface Navigator {
  readonly gpu?: GPU;
}
