import { Injectable, signal } from '@angular/core';
import { ChatMessage, WebLlmModelOption } from '../models/ai-types';

type MLCEngineLike = {
  chat: {
    completions: {
      create: (req: {
        messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>;
        stream?: boolean;
        temperature?: number;
        max_tokens?: number;
      }) => Promise<AsyncIterable<{ choices: Array<{ delta?: { content?: string } }> }>>;
    };
  };
  unload?: () => Promise<void>;
};

@Injectable({
  providedIn: 'root',
})
export class WebLlmService {
  readonly models: WebLlmModelOption[] = [
    {
      id: 'gemma-2-2b-it-q4f16_1-MLC',
      name: 'Gemma 2 2B Instruct',
      family: 'Google Gemma',
      sizeLabel: '~1.5 GB',
      vramGb: '2.5 GB VRAM',
      quantization: 'q4f16_1',
      description: 'Google’s open-weights Gemma 2 model compiled to WebGPU shaders via MLC.',
      recommended: true,
    },
    {
      id: 'gemma-2-2b-it-q4f32_1-MLC',
      name: 'Gemma 2 2B (FP32 Safe)',
      family: 'Google Gemma',
      sizeLabel: '~1.8 GB',
      vramGb: '3.0 GB VRAM',
      quantization: 'q4f32_1',
      description: 'Compatible with WebGPU adapters that do not expose shader-f16.',
    },
    {
      id: 'SmolLM2-360M-Instruct-q4f16_1-MLC',
      name: 'SmolLM2 360M Instruct',
      family: 'Ultra-Light',
      sizeLabel: '~260 MB',
      vramGb: '0.6 GB VRAM',
      quantization: 'q4f16_1',
      description: 'Fastest download for quick WebGPU smoke-testing in the browser.',
    },
  ];

  readonly selectedModelId = signal<string>('gemma-2-2b-it-q4f16_1-MLC');
  readonly engineState = signal<'idle' | 'loading' | 'ready' | 'simulated' | 'error'>('idle');
  readonly loadProgress = signal<number>(0);
  readonly loadStatusText = signal<string>('Model not loaded yet. Click "Load into WebGPU" or try Simulated Mode.');
  readonly isGenerating = signal<boolean>(false);
  readonly lastTokensPerSec = signal<number | null>(null);
  readonly messages = signal<ChatMessage[]>([
    {
      id: 'webllm-intro',
      role: 'assistant',
      content:
        'Ready to run **Gemma** 100% locally inside your browser via **WebLLM + WebGPU**! Load a real model into GPU memory or switch to **Simulated On-Device Mode** for an instant preview.',
      timestamp: new Date(),
      meta: { model: 'gemma-2-2b-it-q4f16_1-MLC', mode: 'simulated' },
    },
  ]);

  private engine: MLCEngineLike | null = null;
  private loadedModelId: string | null = null;

  /**
   * Dynamically imports `@mlc-ai/web-llm` so the heavy WebGPU runtime is lazy-loaded
   * only when the user actually initializes an on-device model.
   */
  async loadModel(modelId: string = this.selectedModelId()): Promise<void> {
    this.selectedModelId.set(modelId);
    this.engineState.set('loading');
    this.loadProgress.set(0);
    this.loadStatusText.set('Checking WebGPU adapter & importing @mlc-ai/web-llm...');

    const nav = navigator as Navigator & { gpu?: { requestAdapter: () => Promise<unknown> } };
    if (!nav.gpu) {
      this.engineState.set('error');
      this.loadStatusText.set(
        'WebGPU is not available in this browser. Use Chrome/Edge 113+ or enable Simulated On-Device Mode.'
      );
      return;
    }

    try {
      if (this.engine && this.loadedModelId !== modelId && this.engine.unload) {
        await this.engine.unload();
        this.engine = null;
      }

      const webllm = await import('@mlc-ai/web-llm');
      this.loadStatusText.set(`Downloading & compiling ${modelId} (cached in IndexedDB)...`);

      this.engine = (await webllm.CreateMLCEngine(modelId, {
        initProgressCallback: (report: { progress: number; text: string }) => {
          this.loadProgress.set(Math.round((report.progress || 0) * 100));
          this.loadStatusText.set(report.text);
        },
      })) as unknown as MLCEngineLike;

      this.loadedModelId = modelId;
      this.loadProgress.set(100);
      this.engineState.set('ready');
      this.loadStatusText.set(`${modelId} loaded in WebGPU memory — 100% offline inference ready.`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to initialize WebLLM engine';
      this.engineState.set('error');
      this.loadStatusText.set(`WebGPU load failed: ${msg}`);
    }
  }

  enableSimulatedMode(): void {
    this.engineState.set('simulated');
    this.loadProgress.set(100);
    this.loadStatusText.set(
      `Simulated On-Device Mode active (${this.selectedModelId()}) — previewing Gemma WebLLM streaming without downloading weights.`
    );
  }

  async sendMessage(prompt: string): Promise<void> {
    const trimmed = prompt.trim();
    if (!trimmed || this.isGenerating()) return;

    if (this.engineState() === 'idle' || this.engineState() === 'error') {
      this.enableSimulatedMode();
    }

    this.isGenerating.set(true);
    const userMsg: ChatMessage = {
      id: `wu-${Date.now()}`,
      role: 'user',
      content: trimmed,
      timestamp: new Date(),
    };
    const assistantId = `wa-${Date.now() + 1}`;
    const assistantMsg: ChatMessage = {
      id: assistantId,
      role: 'assistant',
      content: '',
      timestamp: new Date(),
      streaming: true,
      meta: {
        model: this.selectedModelId(),
        mode: this.engineState() === 'ready' ? 'live' : 'simulated',
      },
    };

    this.messages.update((list) => [...list, userMsg, assistantMsg]);

    const t0 = performance.now();
    let accumulated = '';

    try {
      if (this.engineState() === 'ready' && this.engine) {
        const history = this.messages()
          .filter((m) => m.id !== assistantId && (m.role === 'user' || m.role === 'assistant'))
          .slice(-6)
          .map((m) => ({ role: m.role as 'user' | 'assistant', content: m.content }));

        const chunks = await this.engine.chat.completions.create({
          messages: [
            {
              role: 'system',
              content:
                'You are Gemma running locally inside an Angular 22 web app via WebLLM and WebGPU. Keep answers crisp and helpful.',
            },
            ...history,
          ],
          stream: true,
          temperature: 0.7,
          max_tokens: 512,
        });

        for await (const chunk of chunks) {
          const delta = chunk.choices[0]?.delta?.content || '';
          if (delta) {
            accumulated += delta;
            this.updateAssistantMessage(assistantId, accumulated, true);
          }
        }
      } else {
        const simulated = this.buildSimulatedGemmaReply(trimmed);
        for (const piece of simulated.split(/(\s+)/)) {
          await this.delay(16 + Math.random() * 18);
          accumulated += piece;
          this.updateAssistantMessage(assistantId, accumulated, true);
        }
      }

      const elapsedMs = Math.max(1, Math.round(performance.now() - t0));
      const estTokens = Math.max(1, Math.round(accumulated.length / 4));
      const tps = +((estTokens / elapsedMs) * 1000).toFixed(1);
      this.lastTokensPerSec.set(tps);

      this.messages.update((list) =>
        list.map((m) =>
          m.id === assistantId
            ? {
                ...m,
                content: accumulated,
                streaming: false,
                meta: {
                  ...m.meta,
                  latencyMs: elapsedMs,
                  tokensPerSec: tps,
                },
              }
            : m
        )
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'On-device inference error';
      this.updateAssistantMessage(assistantId, `⚠️ **WebLLM Error:** ${msg}`, false);
    } finally {
      this.isGenerating.set(false);
    }
  }

  clearChat(): void {
    this.messages.set([
      {
        id: `webllm-clear-${Date.now()}`,
        role: 'assistant',
        content: 'Local KV-cache cleared. Ask Gemma anything — zero data leaves your browser!',
        timestamp: new Date(),
        meta: {
          model: this.selectedModelId(),
          mode: this.engineState() === 'ready' ? 'live' : 'simulated',
        },
      },
    ]);
  }

  private updateAssistantMessage(id: string, content: string, streaming: boolean): void {
    this.messages.update((list) =>
      list.map((m) => (m.id === id ? { ...m, content, streaming } : m))
    );
  }

  private buildSimulatedGemmaReply(prompt: string): string {
    return `**[Simulated On-Device Gemma · ${this.selectedModelId()}]**

Answering *"${prompt.slice(0, 70)}${prompt.length > 70 ? '...' : ''}"* locally:

- **Zero Cloud Latency & 100% Privacy**: With \`@mlc-ai/web-llm\`, Gemma's quantized weights (\`q4f16_1\`) are cached in browser IndexedDB/CacheStorage and executed via **WebGPU compute shaders**.
- **Angular Performance Pattern**: In production, offload \`CreateMLCEngine\` into a **Web Worker** (\`CreateWebWorkerMLCEngine\`) so Angular's main UI thread stays locked at 60fps while tokens stream into Signals.
- **Cost**: \$0 per token — inference runs entirely on the user's GPU!

> ⚡ *Click **"Load into WebGPU"** above on a WebGPU-capable browser to run the real Gemma 2 2B weights locally.*`;
  }

  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
