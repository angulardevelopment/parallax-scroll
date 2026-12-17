import { Injectable, signal } from '@angular/core';
import { DeviceCapabilities } from '../models/ai-types';

@Injectable({
  providedIn: 'root',
})
export class DeviceCapabilitiesService {
  readonly capabilities = signal<DeviceCapabilities | null>(null);
  readonly detecting = signal(false);

  async detect(): Promise<DeviceCapabilities> {
    if (this.capabilities()) {
      return this.capabilities()!;
    }

    this.detecting.set(true);
    try {
      const [webGpu, webNn, chromeBuiltInAi, wasmSimd] = await Promise.all([
        this.detectWebGpu(),
        this.detectWebNn(),
        this.detectBuiltInAi(),
        this.detectWasmSimd(),
      ]);

      const nav = navigator as Navigator & { deviceMemory?: number };
      const result: DeviceCapabilities = {
        webGpu,
        webNn,
        chromeBuiltInAi,
        wasmSimd,
        hardwareConcurrency: navigator.hardwareConcurrency || 4,
        deviceMemoryGb: typeof nav.deviceMemory === 'number' ? nav.deviceMemory : null,
        userAgent: navigator.userAgent,
      };

      this.capabilities.set(result);
      return result;
    } finally {
      this.detecting.set(false);
    }
  }

  private async detectWebGpu(): Promise<DeviceCapabilities['webGpu']> {
    const nav = navigator as Navigator & {
      gpu?: {
        requestAdapter: () => Promise<{
          info?: { vendor?: string; architecture?: string; description?: string };
        } | null>;
      };
    };

    if (!nav.gpu) {
      return {
        supported: false,
        adapterName: 'Unavailable',
        details: 'navigator.gpu is not exposed in this browser/context.',
      };
    }

    try {
      const adapter = await nav.gpu.requestAdapter();
      if (!adapter) {
        return {
          supported: false,
          adapterName: 'No Adapter',
          details: 'WebGPU API present, but no hardware adapter was returned.',
        };
      }
      const info = adapter.info;
      const adapterName =
        info?.description ||
        [info?.vendor, info?.architecture].filter(Boolean).join(' ') ||
        'WebGPU Adapter Ready';
      return {
        supported: true,
        adapterName,
        details: 'Ready for WebLLM (Gemma 2/3) & GPU-accelerated shaders.',
      };
    } catch {
      return {
        supported: false,
        adapterName: 'Restricted',
        details: 'WebGPU adapter request failed or is blocked by permissions.',
      };
    }
  }

  private async detectWebNn(): Promise<DeviceCapabilities['webNn']> {
    const nav = navigator as Navigator & {
      ml?: {
        createContext: (opts?: { deviceType?: 'npu' | 'gpu' | 'cpu' }) => Promise<unknown>;
      };
    };

    if (!nav.ml || typeof nav.ml.createContext !== 'function') {
      return {
        supported: false,
        backends: [],
        details: 'Enable chrome://flags/#web-machine-learning-neural-network to unlock native WebNN.',
      };
    }

    const available: ('npu' | 'gpu' | 'cpu')[] = [];
    for (const deviceType of ['npu', 'gpu', 'cpu'] as const) {
      try {
        await nav.ml.createContext({ deviceType });
        available.push(deviceType);
      } catch {
        // Backend not available on this device
      }
    }

    return {
      supported: available.length > 0,
      backends: available,
      details:
        available.length > 0
          ? `Active WebNN backends: ${available.map((b) => b.toUpperCase()).join(', ')}`
          : 'navigator.ml present, but no MLContext backend initialized.',
    };
  }

  private async detectBuiltInAi(): Promise<DeviceCapabilities['chromeBuiltInAi']> {
    const win = window as Window & {
      LanguageModel?: { availability?: () => Promise<string> };
      ai?: { languageModel?: { capabilities?: () => Promise<unknown> } };
    };

    if (typeof win.LanguageModel !== 'undefined') {
      try {
        const status = win.LanguageModel.availability
          ? await win.LanguageModel.availability()
          : 'detected';
        return {
          supported: status !== 'unavailable',
          apiName: 'LanguageModel (Prompt API)',
          details: `Gemini Nano availability: ${status}`,
        };
      } catch {
        return {
          supported: true,
          apiName: 'LanguageModel',
          details: 'Prompt API detected in browser.',
        };
      }
    }

    if (win.ai?.languageModel) {
      return {
        supported: true,
        apiName: 'window.ai.languageModel',
        details: 'Legacy Chrome Built-in AI Prompt API detected.',
      };
    }

    return {
      supported: false,
      apiName: 'Not detected',
      details: 'Requires Chrome with Prompt API / Gemini Nano enabled.',
    };
  }

  private async detectWasmSimd(): Promise<boolean> {
    try {
      // Minimal valid WASM module with v128.const SIMD instruction
      const simdBytes = new Uint8Array([
        0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0,
        253, 15, 253, 98, 11,
      ]);
      return WebAssembly.validate(simdBytes);
    } catch {
      return false;
    }
  }
}
