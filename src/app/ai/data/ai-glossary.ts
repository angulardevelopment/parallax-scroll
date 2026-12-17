export interface AiGlossaryEntry {
  title: string;
  category: 'Cloud AI' | 'On-Device AI' | 'Hardware' | 'AI Concept' | 'Angular';
  explanation: string;
}

export const AI_GLOSSARY = {
  gemini: {
    title: 'Gemini',
    category: 'Cloud AI',
    explanation:
      'Google’s family of cloud AI models that can understand and generate text, code, images, and structured data.',
  },
  'firebase-ai': {
    title: 'Firebase AI Logic',
    category: 'Cloud AI',
    explanation:
      'Firebase’s client-safe SDK that lets your Angular app call Gemini or Vertex AI directly without building a custom backend proxy.',
  },
  'app-check': {
    title: 'Firebase App Check',
    category: 'Cloud AI',
    explanation:
      'A security layer that proves requests come from your genuine app, protecting your AI API quota from bots and abuse.',
  },
  'google-ai-backend': {
    title: 'GoogleAIBackend',
    category: 'Cloud AI',
    explanation:
      'Connects Firebase AI Logic to the Gemini Developer API — ideal for quick prototyping and small-to-medium apps.',
  },
  'vertex-ai-backend': {
    title: 'Vertex AI / AgentPlatformBackend',
    category: 'Cloud AI',
    explanation:
      'Connects Firebase AI Logic to Google Cloud’s enterprise AI platform with stricter privacy, SLAs, and regional controls.',
  },
  'function-calling': {
    title: 'Function Calling (Tools)',
    category: 'AI Concept',
    explanation:
      'Lets the AI ask your Angular app to run a local TypeScript function (like reading diagnostics) and use that live result in its reply.',
  },
  gemma: {
    title: 'Gemma',
    category: 'On-Device AI',
    explanation:
      'Google’s lightweight, open-weights AI models built from Gemini research, small enough to run right on a user’s laptop or browser.',
  },
  webllm: {
    title: 'WebLLM',
    category: 'On-Device AI',
    explanation:
      'An open-source engine that runs full language models 100% inside your browser using WebGPU — zero cloud calls and completely private.',
  },
  webgpu: {
    title: 'WebGPU',
    category: 'Hardware',
    explanation:
      'A modern browser API that gives web apps direct access to your graphics card (GPU) for fast parallel AI math.',
  },
  webnn: {
    title: 'WebNN (Web Neural Network API)',
    category: 'On-Device AI',
    explanation:
      'A W3C browser standard that lets web apps run neural network graphs natively on your device’s NPU, GPU, or CPU.',
  },
  npu: {
    title: 'NPU (Neural Processing Unit)',
    category: 'Hardware',
    explanation:
      'A dedicated AI chip inside modern laptops and phones designed to run neural networks fast while using very little battery.',
  },
  'wasm-simd': {
    title: 'WebAssembly SIMD',
    category: 'Hardware',
    explanation:
      'Single Instruction, Multiple Data — lets the browser’s CPU process multiple AI numbers in a single step for faster local math.',
  },
  'gemini-nano': {
    title: 'Built-in AI (Gemini Nano)',
    category: 'On-Device AI',
    explanation:
      'A compact AI model built directly into Chrome so web apps can run local prompts without downloading model weights themselves.',
  },
  quantization: {
    title: 'Quantization (e.g. q4f16)',
    category: 'AI Concept',
    explanation:
      'Compresses AI model numbers (like shrinking 16-bit weights down to 4-bit) so big models fit in browser memory with minimal quality loss.',
  },
  vram: {
    title: 'VRAM (Video RAM)',
    category: 'Hardware',
    explanation:
      'High-speed memory on your graphics card where on-device models like Gemma are loaded while generating replies.',
  },
  'kv-cache': {
    title: 'KV-Cache',
    category: 'AI Concept',
    explanation:
      'Short-term memory inside an LLM that remembers earlier chat tokens so it doesn’t have to re-read the entire conversation on every word.',
  },
  ttft: {
    title: 'TTFT (Time To First Token)',
    category: 'AI Concept',
    explanation:
      'How many milliseconds it takes from sending a prompt until the very first word starts appearing on screen.',
  },
  'tok-s': {
    title: 'Tokens / sec (tok/s)',
    category: 'AI Concept',
    explanation:
      'How fast the AI generates text. One token is roughly 3/4 of an English word — 20+ tok/s feels faster than human reading speed.',
  },
  'structured-json': {
    title: 'Structured JSON Output',
    category: 'AI Concept',
    explanation:
      'Forces the AI to reply in a strict, predictable JSON shape so your Angular templates can safely render cards, tables, or forms.',
  },
  multimodal: {
    title: 'Multimodal AI',
    category: 'AI Concept',
    explanation:
      'AI that can understand multiple input types together — such as reading an uploaded image or diagram alongside your text question.',
  },
  rag: {
    title: 'RAG (Retrieval-Augmented Generation)',
    category: 'AI Concept',
    explanation:
      'Looking up relevant facts from your own docs or database and pasting them into the AI’s prompt so its answers stay accurate.',
  },
  'ml-graph-builder': {
    title: 'MLGraphBuilder',
    category: 'On-Device AI',
    explanation:
      'WebNN’s builder class for wiring neural network math operations (like matrix multiply and ReLU) into a single hardware-optimized graph.',
  },
  matmul: {
    title: 'MatMul (Matrix Multiplication)',
    category: 'AI Concept',
    explanation:
      'The core math operation of neural networks: multiplying input numbers by learned weights to extract patterns.',
  },
  relu: {
    title: 'ReLU Activation',
    category: 'AI Concept',
    explanation:
      'Rectified Linear Unit — a simple rule that turns negative neuron values into 0 and keeps positive values, helping networks learn complex patterns.',
  },
  softmax: {
    title: 'Softmax',
    category: 'AI Concept',
    explanation:
      'Converts raw model scores into clean probabilities that add up to 100%, showing how confident the AI is in each choice.',
  },
  onnx: {
    title: 'ONNX Runtime Web',
    category: 'On-Device AI',
    explanation:
      'An open standard format and browser runtime for executing AI models across WebNN, WebGPU, and WebAssembly.',
  },
  signals: {
    title: 'Angular Signals',
    category: 'Angular',
    explanation:
      'Angular’s fine-grained reactive state primitives that update only the exact DOM text changed by each incoming AI token.',
  },
} as const satisfies Record<string, AiGlossaryEntry>;

export type AiTermKey = keyof typeof AI_GLOSSARY;
