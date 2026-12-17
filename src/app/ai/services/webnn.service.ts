import { Injectable, signal } from '@angular/core';
import { WebNnDeviceProbe, WebNnInferenceResult } from '../models/ai-types';

/**
 * Minimal WebNN type definitions so the app compiles cleanly across all TypeScript lib versions
 * while invoking the real W3C Web Neural Network API (`navigator.ml`) at runtime.
 */
interface MLContextLike {
  createTensor?: (desc: {
    dataType: string;
    shape: number[];
    writable?: boolean;
    readable?: boolean;
  }) => Promise<unknown>;
  writeTensor?: (tensor: unknown, data: ArrayBufferView) => void;
  readTensor?: (tensor: unknown) => Promise<ArrayBuffer>;
  dispatch?: (
    graph: unknown,
    inputs: Record<string, unknown>,
    outputs: Record<string, unknown>
  ) => void;
  compute?: (
    graph: unknown,
    inputs: Record<string, ArrayBufferView>,
    outputs: Record<string, ArrayBufferView>
  ) => Promise<{ outputs: Record<string, ArrayBufferView> }>;
}

interface MLGraphBuilderLike {
  input: (name: string, desc: { dataType: string; shape: number[]; dimensions?: number[] }) => unknown;
  constant: (
    desc: { dataType: string; shape: number[]; dimensions?: number[] },
    buffer: ArrayBufferView
  ) => unknown;
  matmul: (a: unknown, b: unknown) => unknown;
  add: (a: unknown, b: unknown) => unknown;
  relu: (x: unknown) => unknown;
  softmax: (x: unknown, axis?: number) => unknown;
  build: (outputs: Record<string, unknown>) => Promise<unknown>;
}

interface NavigatorWithML extends Navigator {
  ml?: {
    createContext: (options?: {
      deviceType?: 'npu' | 'gpu' | 'cpu';
      powerPreference?: 'default' | 'high-performance' | 'low-power';
    }) => Promise<MLContextLike>;
  };
}

/**
 * Demonstrates real W3C WebNN (`navigator.ml`) graph compilation and execution
 * for a 2-layer MLP text-intent / sentiment classifier:
 *   Input [1, 4] -> MatMul(W1 [4, 6]) + b1 -> ReLU -> MatMul(W2 [6, 3]) + b2 -> Softmax [1, 3]
 *
 * Classes:
 *   0: Cloud AI (Gemini / Vertex)
 *   1: Hybrid AI (Firebase AI Logic)
 *   2: On-Device AI (Gemma + WebLLM / WebNN)
 *
 * Input features [0..1]:
 *   f0: Privacy / Offline Sensitivity
 *   f1: Reasoning Complexity / Context Size
 *   f2: Low-Latency Real-Time Requirement
 *   f3: Enterprise Auth / Multi-User Scale
 */
@Injectable({
  providedIn: 'root',
})
export class WebNnService {
  readonly probes = signal<WebNnDeviceProbe[]>([]);
  readonly isProbing = signal(false);
  readonly lastResult = signal<WebNnInferenceResult | null>(null);
  readonly selectedDevice = signal<'npu' | 'gpu' | 'cpu'>('gpu');

  // Pre-trained 2-layer MLP weights (4 -> 6 -> 3) for AI Architecture Recommendation
  private readonly W1 = new Float32Array([
    // h0   h1    h2    h3    h4    h5
    -1.2, 0.2, 2.4, -0.4, 1.8, -0.8, // f0: Privacy / Offline
    2.3, 1.4, -1.6, 0.9, -0.9, 1.5, // f1: Reasoning Complexity
    -0.6, 0.4, 1.9, 0.3, 1.6, -0.5, // f2: Ultra-Low Latency
    0.5, 2.2, -1.1, 2.0, -0.7, 0.8, // f3: Enterprise / App Check
  ]);
  private readonly b1 = new Float32Array([-0.2, -0.3, -0.2, -0.2, -0.1, -0.2]);

  private readonly W2 = new Float32Array([
    // Cloud  Hybrid  On-Device
    2.1, 0.3, -1.5, // h0
    0.4, 2.0, -1.1, // h1
    -1.6, -0.4, 2.3, // h2
    0.2, 1.9, -0.9, // h3
    -1.2, -0.3, 1.9, // h4
    1.7, 0.6, -1.3, // h5
  ]);
  private readonly b2 = new Float32Array([0.05, 0.05, 0.05]);

  private readonly classMeta = [
    { label: 'Cloud AI (Gemini API)', color: '#60a5fa' },
    { label: 'Hybrid AI (Firebase AI Logic)', color: '#fbbf24' },
    { label: 'On-Device AI (Gemma + WebNN/WebLLM)', color: '#34d399' },
  ];

  async probeHardware(): Promise<WebNnDeviceProbe[]> {
    this.isProbing.set(true);
    const nav = navigator as NavigatorWithML;
    const results: WebNnDeviceProbe[] = [];

    for (const deviceType of ['npu', 'gpu', 'cpu'] as const) {
      if (!nav.ml?.createContext) {
        results.push({
          deviceType,
          available: false,
          initMs: null,
          note: 'navigator.ml unavailable — using Float32Array reference engine',
        });
        continue;
      }

      const t0 = performance.now();
      try {
        await nav.ml.createContext({ deviceType });
        results.push({
          deviceType,
          available: true,
          initMs: +(performance.now() - t0).toFixed(2),
          note: `Native WebNN ${deviceType.toUpperCase()} MLContext ready`,
        });
      } catch (err) {
        results.push({
          deviceType,
          available: false,
          initMs: null,
          note: err instanceof Error ? err.message : `${deviceType.toUpperCase()} context unavailable`,
        });
      }
    }

    this.probes.set(results);
    const firstAvailable = results.find((p) => p.available);
    if (firstAvailable) {
      this.selectedDevice.set(firstAvailable.deviceType);
    }
    this.isProbing.set(false);
    return results;
  }

  /**
   * Executes the 2-layer MLP using real WebNN (`MLGraphBuilder`) if available on the chosen device,
   * otherwise seamlessly falls back to an exact Float32Array reference implementation.
   */
  async runClassifier(
    features: [number, number, number, number],
    preferredDevice: 'npu' | 'gpu' | 'cpu' = this.selectedDevice()
  ): Promise<WebNnInferenceResult> {
    const input = new Float32Array(features);
    const nav = navigator as NavigatorWithML;
    const MLGraphBuilderCtor = (
      window as unknown as { MLGraphBuilder?: new (ctx: MLContextLike) => MLGraphBuilderLike }
    ).MLGraphBuilder;

    // Attempt native WebNN execution first
    if (nav.ml?.createContext && MLGraphBuilderCtor) {
      try {
        const buildStart = performance.now();
        const context = await nav.ml.createContext({ deviceType: preferredDevice });
        const builder = new MLGraphBuilderCtor(context);

        const x = builder.input('x', { dataType: 'float32', shape: [1, 4], dimensions: [1, 4] });
        const w1 = builder.constant({ dataType: 'float32', shape: [4, 6], dimensions: [4, 6] }, this.W1);
        const b1 = builder.constant({ dataType: 'float32', shape: [1, 6], dimensions: [1, 6] }, this.b1);
        const w2 = builder.constant({ dataType: 'float32', shape: [6, 3], dimensions: [6, 3] }, this.W2);
        const b2 = builder.constant({ dataType: 'float32', shape: [1, 3], dimensions: [1, 3] }, this.b2);

        const hidden = builder.relu(builder.add(builder.matmul(x, w1), b1));
        const logits = builder.add(builder.matmul(hidden, w2), b2);
        const probs = builder.softmax(logits, 1);

        const graph = await builder.build({ probs, hidden });
        const graphBuildMs = +(performance.now() - buildStart).toFixed(3);

        const inferStart = performance.now();
        let probsData: Float32Array | null = null;
        let hiddenData: Float32Array | null = null;

        if (context.createTensor && context.writeTensor && context.dispatch && context.readTensor) {
          const xTensor = await context.createTensor({
            dataType: 'float32',
            shape: [1, 4],
            writable: true,
          });
          const probsTensor = await context.createTensor({
            dataType: 'float32',
            shape: [1, 3],
            readable: true,
          });
          const hiddenTensor = await context.createTensor({
            dataType: 'float32',
            shape: [1, 6],
            readable: true,
          });
          context.writeTensor(xTensor, input);
          context.dispatch(graph, { x: xTensor }, { probs: probsTensor, hidden: hiddenTensor });
          probsData = new Float32Array(await context.readTensor(probsTensor));
          hiddenData = new Float32Array(await context.readTensor(hiddenTensor));
        } else if (context.compute) {
          const outProbs = new Float32Array(3);
          const outHidden = new Float32Array(6);
          const computed = await context.compute(
            graph,
            { x: input },
            { probs: outProbs, hidden: outHidden }
          );
          probsData = new Float32Array(computed.outputs['probs'].buffer);
          hiddenData = new Float32Array(computed.outputs['hidden'].buffer);
        }

        const inferenceMs = +(performance.now() - inferStart).toFixed(3);

        if (probsData && hiddenData) {
          const res = this.formatResult(
            `webnn-${preferredDevice}`,
            features,
            Array.from(hiddenData),
            Array.from(probsData),
            inferenceMs,
            graphBuildMs
          );
          this.lastResult.set(res);
          return res;
        }
      } catch {
        // Fall through cleanly to JS Float32Array reference engine
      }
    }

    // Exact Float32Array Reference Execution (identically mirrors the WebNN graph math)
    const t0 = performance.now();
    const hidden = new Float32Array(6);
    for (let j = 0; j < 6; j++) {
      let sum = this.b1[j];
      for (let i = 0; i < 4; i++) {
        sum += input[i] * this.W1[i * 6 + j];
      }
      hidden[j] = Math.max(0, sum); // ReLU
    }

    const logits = new Float32Array(3);
    let maxLogit = -Infinity;
    for (let k = 0; k < 3; k++) {
      let sum = this.b2[k];
      for (let j = 0; j < 6; j++) {
        sum += hidden[j] * this.W2[j * 3 + k];
      }
      logits[k] = sum;
      if (sum > maxLogit) maxLogit = sum;
    }

    // Softmax
    const exps = logits.map((v) => Math.exp(v - maxLogit));
    const sumExp = exps.reduce((a, b) => a + b, 0);
    const probs = Array.from(exps).map((v) => v / sumExp);
    const inferenceMs = +(performance.now() - t0).toFixed(3);

    const res = this.formatResult('ts-fallback', features, Array.from(hidden), probs, inferenceMs, 0);
    this.lastResult.set(res);
    return res;
  }

  private formatResult(
    backendUsed: WebNnInferenceResult['backendUsed'],
    inputFeatures: number[],
    hiddenActivations: number[],
    probs: number[],
    inferenceMs: number,
    graphBuildMs: number
  ): WebNnInferenceResult {
    const probabilities = this.classMeta.map((meta, idx) => ({
      label: meta.label,
      score: probs[idx] ?? 0,
      color: meta.color,
    }));

    const best = probabilities.reduce((a, b) => (b.score > a.score ? b : a), probabilities[0]);

    return {
      backendUsed,
      inputFeatures,
      hiddenActivations: hiddenActivations.map((v) => +v.toFixed(3)),
      probabilities,
      predictedLabel: best.label,
      confidence: best.score,
      inferenceMs,
      graphBuildMs,
    };
  }
}
