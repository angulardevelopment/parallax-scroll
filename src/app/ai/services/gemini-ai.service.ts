import { Injectable, signal } from '@angular/core';
import { GoogleGenAI } from '@google/genai';
import { GeminiStructuredSpec, StreamMetrics } from '../models/ai-types';

export interface GeminiModelOption {
  id: string;
  label: string;
  badge: string;
  description: string;
}

@Injectable({
  providedIn: 'root',
})
export class GeminiAiService {
  private readonly STORAGE_KEY = 'angular_ai_demo_gemini_key';

  readonly models: GeminiModelOption[] = [
    {
      id: 'gemini-2.5-flash',
      label: 'Gemini 2.5 Flash',
      badge: 'Recommended',
      description: 'Fast, cost-efficient reasoning & multimodal streaming.',
    },
    {
      id: 'gemini-2.5-pro',
      label: 'Gemini 2.5 Pro',
      badge: 'Deep Reasoning',
      description: 'Best for complex Angular architecture, code generation & analysis.',
    },
    {
      id: 'gemini-2.0-flash',
      label: 'Gemini 2.0 Flash',
      badge: 'Low Latency',
      description: 'Ultra-responsive streaming for interactive UI copilots.',
    },
  ];

  readonly apiKey = signal<string>(this.loadStoredKey());
  readonly selectedModel = signal<string>('gemini-2.5-flash');
  readonly useSimulation = signal<boolean>(!this.loadStoredKey());
  readonly isStreaming = signal<boolean>(false);
  readonly lastMetrics = signal<StreamMetrics | null>(null);
  readonly lastError = signal<string | null>(null);

  setApiKey(key: string): void {
    const trimmed = key.trim();
    this.apiKey.set(trimmed);
    try {
      if (trimmed) {
        sessionStorage.setItem(this.STORAGE_KEY, trimmed);
        this.useSimulation.set(false);
      } else {
        sessionStorage.removeItem(this.STORAGE_KEY);
      }
    } catch {
      // Ignore storage errors in restricted contexts
    }
  }

  /**
   * Streams text tokens from Gemini API (`@google/genai`) or realistic simulation.
   */
  async streamPrompt(
    prompt: string,
    onChunk: (partialText: string) => void,
    imageAttachment?: { base64Data: string; mimeType: string }
  ): Promise<{ fullText: string; metrics: StreamMetrics; mode: 'live' | 'simulated' }> {
    this.isStreaming.set(true);
    this.lastError.set(null);

    const startTime = performance.now();
    let firstTokenTime: number | null = null;
    let accumulated = '';

    try {
      if (!this.useSimulation() && this.apiKey()) {
        const ai = new GoogleGenAI({ apiKey: this.apiKey() });

        const contents = imageAttachment
          ? [
              {
                role: 'user',
                parts: [
                  { text: prompt },
                  {
                    inlineData: {
                      mimeType: imageAttachment.mimeType,
                      data: imageAttachment.base64Data,
                    },
                  },
                ],
              },
            ]
          : prompt;

        const stream = await ai.models.generateContentStream({
          model: this.selectedModel(),
          contents,
        });

        for await (const chunk of stream) {
          const text = chunk.text || '';
          if (text) {
            if (firstTokenTime === null) {
              firstTokenTime = performance.now();
            }
            accumulated += text;
            onChunk(accumulated);
          }
        }

        const metrics = this.computeMetrics(startTime, firstTokenTime, accumulated);
        this.lastMetrics.set(metrics);
        return { fullText: accumulated, metrics, mode: 'live' };
      }

      // Simulated Streaming Mode (works out of the box with zero API keys)
      const simulatedResponse = this.buildSimulatedResponse(prompt, Boolean(imageAttachment));
      const tokens = simulatedResponse.split(/(\s+)/);

      for (const token of tokens) {
        await this.delay(18 + Math.random() * 22);
        if (firstTokenTime === null) {
          firstTokenTime = performance.now();
        }
        accumulated += token;
        onChunk(accumulated);
      }

      const metrics = this.computeMetrics(startTime, firstTokenTime, accumulated);
      this.lastMetrics.set(metrics);
      return { fullText: accumulated, metrics, mode: 'simulated' };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unknown Gemini API error';
      this.lastError.set(msg);
      throw err;
    } finally {
      this.isStreaming.set(false);
    }
  }

  /**
   * Generates a strongly-typed JSON specification using Gemini's `responseMimeType: 'application/json'`.
   */
  async generateStructuredComponentSpec(
    featureIdea: string
  ): Promise<{ spec: GeminiStructuredSpec; mode: 'live' | 'simulated'; latencyMs: number }> {
    this.isStreaming.set(true);
    this.lastError.set(null);
    const t0 = performance.now();

    try {
      if (!this.useSimulation() && this.apiKey()) {
        const ai = new GoogleGenAI({ apiKey: this.apiKey() });
        const prompt = `Design an Angular 22 standalone component for this feature idea: "${featureIdea}".
Return ONLY a valid JSON object matching this schema:
{
  "componentName": "PascalCaseComponent",
  "selector": "app-kebab-case",
  "summary": "1-2 sentence architectural summary",
  "signals": [{"name": "signalName", "type": "Type", "purpose": "What it tracks"}],
  "aiFeatures": ["list of 3-4 AI capabilities"],
  "estimatedComplexity": "Low" | "Medium" | "High"
}`;

        const response = await ai.models.generateContent({
          model: this.selectedModel(),
          contents: prompt,
          config: {
            responseMimeType: 'application/json',
          },
        });

        const parsed = JSON.parse(response.text || '{}') as GeminiStructuredSpec;
        return {
          spec: parsed,
          mode: 'live',
          latencyMs: Math.round(performance.now() - t0),
        };
      }

      // Simulated structured JSON generation
      await this.delay(650);
      const cleanName =
        featureIdea
          .replace(/[^a-zA-Z0-9\s]/g, '')
          .split(/\s+/)
          .filter(Boolean)
          .slice(0, 3)
          .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
          .join('') || 'AiAssistant';

      const kebab = cleanName
        .replace(/([a-z])([A-Z])/g, '$1-$2')
        .toLowerCase();

      const spec: GeminiStructuredSpec = {
        componentName: `${cleanName}Component`,
        selector: `app-${kebab}`,
        summary: `Signal-driven Angular 22 standalone component implementing "${featureIdea}" with streaming Gemini responses, optimistic UI updates, and graceful on-device fallback.`,
        signals: [
          { name: 'promptInput', type: 'signal<string>', purpose: 'Two-way bound user query state' },
          { name: 'streamedOutput', type: 'signal<string>', purpose: 'Incrementally updated token stream' },
          { name: 'isGenerating', type: 'signal<boolean>', purpose: 'Controls loading skeleton & cancel action' },
          { name: 'tokenRate', type: 'computed<number>', purpose: 'Derives live tokens/sec telemetry' },
        ],
        aiFeatures: [
          'Token-by-token streaming via @google/genai generateContentStream()',
          'Structured JSON schema validation for deterministic UI rendering',
          'Multimodal image/file context attachment with base64 inlineData',
          'Automatic fallback to WebLLM / Gemma when offline',
        ],
        estimatedComplexity: 'Medium',
      };

      return {
        spec,
        mode: 'simulated',
        latencyMs: Math.round(performance.now() - t0),
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Structured generation failed';
      this.lastError.set(msg);
      throw err;
    } finally {
      this.isStreaming.set(false);
    }
  }

  private buildSimulatedResponse(prompt: string, hasImage: boolean): string {
    if (hasImage) {
      return `**[Simulated Multimodal Analysis — ${this.selectedModel()}]**

I analyzed the attached image alongside your prompt: *"${prompt}"*

1. **Visual Structure**: The image contains distinct high-contrast regions suitable for layout inspection, OCR extraction, or accessibility alt-text generation.
2. **Angular Integration Pattern**: Using \`FileReader.readAsDataURL()\`, the image is base64-encoded and passed via \`inlineData: { mimeType, data }\` to \`ai.models.generateContentStream()\`.
3. **Production Tip**: Resize large images on an offscreen \`<canvas>\` before sending to Gemini to minimize payload size and reduce Time-to-First-Token (TTFT).

> 💡 *Add your Gemini API key above and toggle off Simulation Mode to run live inference against Google's Gemini API.*`;
    }

    return `**[Simulated Streaming Response — ${this.selectedModel()}]**

Here is how to architect **"${prompt.slice(0, 80)}${prompt.length > 80 ? '...' : ''}"** cleanly in **Angular 22**:

- **Reactive State with Signals**: Bind \`streamedText = signal('')\` and update it inside \`for await (const chunk of stream)\` so Angular performs fine-grained DOM updates without full tree checks.
- **Security Best Practice**: In production Angular apps, proxy \`@google/genai\` calls through a backend (Cloud Run / Angular SSR API route) or use **Firebase AI Logic** with **App Check** so raw API keys are never exposed in client bundles.
- **Resilience**: Pair cloud Gemini models with **WebLLM (Gemma)** or **WebNN** for instant offline-capable fallbacks.

> 💡 *Enter a Gemini API key from Google AI Studio and switch to Live Mode to stream real responses.*`;
  }

  private computeMetrics(
    startTime: number,
    firstTokenTime: number | null,
    text: string
  ): StreamMetrics {
    const totalMs = Math.max(1, Math.round(performance.now() - startTime));
    const ttftMs = firstTokenTime ? Math.round(firstTokenTime - startTime) : totalMs;
    const estimatedTokens = Math.max(1, Math.round(text.length / 4));
    const tokensPerSec = +((estimatedTokens / totalMs) * 1000).toFixed(1);
    return { ttftMs, totalMs, estimatedTokens, tokensPerSec };
  }

  private loadStoredKey(): string {
    try {
      return sessionStorage.getItem(this.STORAGE_KEY) || '';
    } catch {
      return '';
    }
  }

  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
