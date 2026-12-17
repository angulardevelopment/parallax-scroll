export type AiProvider = 'gemini' | 'firebase-ai' | 'webllm' | 'webnn';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system' | 'tool';
  content: string;
  timestamp: Date;
  streaming?: boolean;
  meta?: {
    model?: string;
    latencyMs?: number;
    ttftMs?: number;
    tokensPerSec?: number;
    mode?: 'live' | 'simulated';
    toolName?: string;
    toolArgs?: Record<string, unknown>;
    toolResult?: unknown;
  };
}

export interface StreamMetrics {
  ttftMs: number;
  totalMs: number;
  estimatedTokens: number;
  tokensPerSec: number;
}

export interface DeviceCapabilities {
  webGpu: {
    supported: boolean;
    adapterName: string;
    details: string;
  };
  webNn: {
    supported: boolean;
    backends: ('npu' | 'gpu' | 'cpu')[];
    details: string;
  };
  chromeBuiltInAi: {
    supported: boolean;
    apiName: string;
    details: string;
  };
  wasmSimd: boolean;
  hardwareConcurrency: number;
  deviceMemoryGb: number | null;
  userAgent: string;
}

export interface GeminiStructuredSpec {
  componentName: string;
  selector: string;
  summary: string;
  signals: Array<{ name: string; type: string; purpose: string }>;
  aiFeatures: string[];
  estimatedComplexity: 'Low' | 'Medium' | 'High';
}

export interface FirebaseAiConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  appId: string;
  backend: 'google-ai' | 'vertex-ai';
  model: string;
}

export interface WebLlmModelOption {
  id: string;
  name: string;
  family: string;
  sizeLabel: string;
  vramGb: string;
  quantization: string;
  description: string;
  recommended?: boolean;
}

export interface WebNnDeviceProbe {
  deviceType: 'npu' | 'gpu' | 'cpu';
  available: boolean;
  initMs: number | null;
  note: string;
}

export interface WebNnInferenceResult {
  backendUsed: 'webnn-npu' | 'webnn-gpu' | 'webnn-cpu' | 'ts-fallback';
  inputFeatures: number[];
  hiddenActivations: number[];
  probabilities: Array<{ label: string; score: number; color: string }>;
  predictedLabel: string;
  confidence: number;
  inferenceMs: number;
  graphBuildMs: number;
}
