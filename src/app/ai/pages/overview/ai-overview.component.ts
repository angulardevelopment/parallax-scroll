import { Component, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DeviceCapabilitiesService } from '../../services/device-capabilities.service';
import { AiTermComponent } from '../../components/ai-term.component';

interface PillarCard {
  route: string;
  badge: string;
  badgeClass: string;
  title: string;
  subtitle: string;
  sdk: string;
  highlights: string[];
  cta: string;
}

@Component({
  selector: 'app-ai-overview',
  standalone: true,
  imports: [RouterLink, AiTermComponent],
  template: `
    <section class="hero card">
      <div class="hero-content">
        <div class="hero-badges">
          <span class="badge blue">Angular 22 + Signals</span>
          <span class="badge amber">Cloud &amp; Hybrid AI</span>
          <span class="badge emerald">On-Device AI</span>
        </div>
        <h1>Angular &amp; AI Integration Studio</h1>
        <p>
          Interactive engineering playground demonstrating how to integrate cloud APIs
          (<app-ai-term term="gemini" placement="below"><strong>Gemini API</strong></app-ai-term> &amp;
          <app-ai-term term="firebase-ai" placement="below"><strong>Firebase AI Logic</strong></app-ai-term>)
          alongside privacy-first, on-device inference powered by
          <app-ai-term term="gemma" placement="below"><strong>Gemma</strong></app-ai-term>,
          <app-ai-term term="webllm" placement="below"><strong>WebLLM</strong></app-ai-term>
          (<app-ai-term term="webgpu" placement="below">WebGPU</app-ai-term>), and
          <app-ai-term term="webnn" placement="below"><strong>WebNN</strong></app-ai-term>.
          Hover or tap any underlined term for a simple explanation.
        </p>
        <div class="hero-actions">
          <a routerLink="/gemini" class="btn primary">Launch Gemini API Demo →</a>
          <a routerLink="/webllm" class="btn emerald">Run On-Device Gemma</a>
          <a routerLink="/webnn" class="btn">Explore WebNN Graph</a>
        </div>
      </div>
    </section>

    <!-- Live Hardware & Browser AI Capabilities -->
    <section class="section">
      <div class="section-head">
        <div>
          <h2>Live Device &amp; Browser AI Readiness</h2>
          <p>Real-time feature detection running in your current browser session.</p>
        </div>
        <button class="btn sm" (click)="rescan()" [disabled]="capsService.detecting()">
          {{ capsService.detecting() ? 'Scanning...' : '↻ Re-scan Hardware' }}
        </button>
      </div>

      @if (capsService.capabilities(); as caps) {
        <div class="cap-grid">
          <div class="cap-card card">
            <div class="cap-top">
              <span class="cap-label">
                <app-ai-term term="webgpu">WebGPU</app-ai-term> (<app-ai-term term="webllm">WebLLM</app-ai-term>)
              </span>
              <span class="badge" [class.emerald]="caps.webGpu.supported" [class.rose]="!caps.webGpu.supported">
                {{ caps.webGpu.supported ? 'Supported' : 'Unavailable' }}
              </span>
            </div>
            <div class="cap-value">{{ caps.webGpu.adapterName }}</div>
            <p class="cap-detail">{{ caps.webGpu.details }}</p>
          </div>

          <div class="cap-card card">
            <div class="cap-top">
              <span class="cap-label"><app-ai-term term="webnn">WebNN</app-ai-term> (navigator.ml)</span>
              <span class="badge" [class.emerald]="caps.webNn.supported" [class.amber]="!caps.webNn.supported">
                {{ caps.webNn.supported ? 'Active' : 'Fallback Ready' }}
              </span>
            </div>
            <div class="cap-value">
              {{ caps.webNn.backends.length ? caps.webNn.backends.join(' / ').toUpperCase() : 'JS Reference Engine' }}
            </div>
            <p class="cap-detail">{{ caps.webNn.details }}</p>
          </div>

          <div class="cap-card card">
            <div class="cap-top">
              <span class="cap-label"><app-ai-term term="gemini-nano">Built-in AI (Gemini Nano)</app-ai-term></span>
              <span class="badge" [class.emerald]="caps.chromeBuiltInAi.supported" [class.purple]="!caps.chromeBuiltInAi.supported">
                {{ caps.chromeBuiltInAi.supported ? 'Detected' : 'Optional' }}
              </span>
            </div>
            <div class="cap-value">{{ caps.chromeBuiltInAi.apiName }}</div>
            <p class="cap-detail">{{ caps.chromeBuiltInAi.details }}</p>
          </div>

          <div class="cap-card card">
            <div class="cap-top">
              <span class="cap-label">Compute &amp; <app-ai-term term="wasm-simd">WASM SIMD</app-ai-term></span>
              <span class="badge blue">{{ caps.hardwareConcurrency }} Threads</span>
            </div>
            <div class="cap-value">
              SIMD: {{ caps.wasmSimd ? 'Enabled' : 'No' }}
              @if (caps.deviceMemoryGb) {
                · {{ caps.deviceMemoryGb }} GB RAM
              }
            </div>
            <p class="cap-detail">Client hardware available for Web Workers &amp; local tensor ops.</p>
          </div>
        </div>
      }
    </section>

    <!-- 4 Integration Pillars -->
    <section class="section">
      <div class="section-head">
        <div>
          <h2>4 AI Integration Patterns in Angular</h2>
          <p>Every module works immediately in interactive sandbox mode and supports live APIs / real hardware.</p>
        </div>
      </div>

      <div class="pillar-grid">
        @for (card of pillars; track card.route) {
          <article class="pillar-card card">
            <div class="pillar-top">
              <span class="badge" [class]="card.badgeClass">{{ card.badge }}</span>
              <code class="sdk-tag">{{ card.sdk }}</code>
            </div>
            <h3>{{ card.title }}</h3>
            <p class="pillar-sub">{{ card.subtitle }}</p>
            <ul class="pillar-list">
              @for (item of card.highlights; track item) {
                <li>{{ item }}</li>
              }
            </ul>
            <a [routerLink]="card.route" class="btn primary pillar-cta">{{ card.cta }} →</a>
          </article>
        }
      </div>
    </section>

    <!-- Architecture Comparison Matrix -->
    <section class="section">
      <div class="card">
        <h2 style="margin-top:0">Cloud vs. Hybrid vs. On-Device AI Matrix</h2>
        <div class="table-wrap">
          <table class="matrix-table">
            <thead>
              <tr>
                <th>Integration</th>
                <th>Execution</th>
                <th>Offline Support</th>
                <th>Privacy</th>
                <th>Model Capability</th>
                <th>Best Angular Use Cases</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><strong><app-ai-term term="gemini">Gemini API</app-ai-term></strong><br /><span class="muted">&#64;google/genai</span></td>
                <td><span class="badge blue">Cloud</span></td>
                <td>No</td>
                <td>Cloud-processed</td>
                <td>Frontier (1M+ context, <app-ai-term term="multimodal">multimodal</app-ai-term>)</td>
                <td>Code generation, rich <app-ai-term term="rag">RAG</app-ai-term>, image/video reasoning, <app-ai-term term="structured-json">structured JSON</app-ai-term></td>
              </tr>
              <tr>
                <td><strong><app-ai-term term="firebase-ai">Firebase AI Logic</app-ai-term></strong><br /><span class="muted">firebase/ai</span></td>
                <td><span class="badge amber">Managed Client SDK</span></td>
                <td>No</td>
                <td><app-ai-term term="app-check">App Check</app-ai-term> protected</td>
                <td>Gemini Developer &amp; <app-ai-term term="vertex-ai-backend">Vertex AI</app-ai-term></td>
                <td>Production Angular apps needing auth, App Check, <app-ai-term term="function-calling">tool calling</app-ai-term> &amp; zero proxy</td>
              </tr>
              <tr>
                <td><strong><app-ai-term term="gemma">Gemma</app-ai-term> + <app-ai-term term="webllm">WebLLM</app-ai-term></strong><br /><span class="muted">&#64;mlc-ai/web-llm</span></td>
                <td><span class="badge emerald">On-Device (<app-ai-term term="webgpu">WebGPU</app-ai-term>)</span></td>
                <td>Yes (IndexedDB cached)</td>
                <td>100% Local</td>
                <td>Compact LLMs (Gemma 2 2B / 3 1B)</td>
                <td>Private drafting, offline copilots, zero-API-cost summarization</td>
              </tr>
              <tr>
                <td><strong><app-ai-term term="webnn">WebNN API</app-ai-term></strong><br /><span class="muted">navigator.ml</span></td>
                <td><span class="badge purple">On-Device (<app-ai-term term="npu">NPU</app-ai-term>/GPU/CPU)</span></td>
                <td>Yes</td>
                <td>100% Local</td>
                <td>Custom graphs, <app-ai-term term="onnx">ONNX</app-ai-term>, embeddings</td>
                <td>Sub-millisecond classification, embeddings, vision &amp; NPU acceleration</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </section>
  `,
  styles: [
    `
      .hero {
        background: linear-gradient(135deg, rgba(79, 70, 229, 0.22), rgba(16, 185, 129, 0.14)),
          var(--bg-glass);
        border-color: rgba(129, 140, 248, 0.35);
        padding: 2rem;
        margin-bottom: 1.75rem;
      }
      .hero-badges {
        display: flex;
        flex-wrap: wrap;
        gap: 0.5rem;
        margin-bottom: 0.9rem;
      }
      .hero h1 {
        margin: 0 0 0.6rem;
        font-size: 2.1rem;
        font-weight: 800;
        letter-spacing: -0.03em;
      }
      .hero p {
        margin: 0 0 1.35rem;
        color: #cbd5e1;
        max-width: 760px;
        font-size: 1rem;
      }
      .hero-actions {
        display: flex;
        flex-wrap: wrap;
        gap: 0.75rem;
      }
      .section {
        margin-bottom: 1.75rem;
      }
      .section-head {
        display: flex;
        flex-wrap: wrap;
        justify-content: space-between;
        align-items: flex-end;
        gap: 1rem;
        margin-bottom: 1rem;
      }
      .section-head h2 {
        margin: 0 0 0.2rem;
        font-size: 1.25rem;
      }
      .section-head p {
        margin: 0;
        color: var(--text-secondary);
        font-size: 0.9rem;
      }
      .cap-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(230px, 1fr));
        gap: 1rem;
      }
      .cap-card {
        padding: 1.1rem 1.2rem;
      }
      .cap-top {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 0.5rem;
        margin-bottom: 0.6rem;
      }
      .cap-label {
        font-size: 0.8rem;
        font-weight: 600;
        color: var(--text-secondary);
      }
      .cap-value {
        font-size: 1rem;
        font-weight: 700;
        margin-bottom: 0.35rem;
      }
      .cap-detail {
        margin: 0;
        font-size: 0.8rem;
        color: var(--text-secondary);
      }
      .pillar-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
        gap: 1.15rem;
      }
      .pillar-card {
        display: flex;
        flex-direction: column;
      }
      .pillar-top {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 0.5rem;
        margin-bottom: 0.85rem;
      }
      .sdk-tag {
        font-size: 0.74rem;
        color: var(--text-secondary);
        background: rgba(15, 23, 42, 0.7);
        padding: 0.18rem 0.5rem;
        border-radius: 6px;
      }
      .pillar-card h3 {
        margin: 0 0 0.35rem;
        font-size: 1.15rem;
      }
      .pillar-sub {
        margin: 0 0 0.85rem;
        font-size: 0.88rem;
        color: var(--text-secondary);
      }
      .pillar-list {
        margin: 0 0 1.25rem;
        padding-left: 1.15rem;
        color: #cbd5e1;
        font-size: 0.84rem;
        flex: 1;
      }
      .pillar-list li {
        margin-bottom: 0.35rem;
      }
      .pillar-cta {
        width: 100%;
        text-decoration: none;
      }
      .table-wrap {
        overflow-x: auto;
      }
      .matrix-table {
        width: 100%;
        border-collapse: collapse;
        font-size: 0.86rem;
      }
      .matrix-table th,
      .matrix-table td {
        text-align: left;
        padding: 0.75rem 0.85rem;
        border-bottom: 1px solid var(--border-subtle);
        vertical-align: top;
      }
      .matrix-table th {
        color: var(--text-secondary);
        font-weight: 600;
        font-size: 0.78rem;
        text-transform: uppercase;
        letter-spacing: 0.04em;
      }
      .muted {
        color: var(--text-muted);
        font-size: 0.78rem;
      }
    `,
  ],
})
export class AiOverviewComponent implements OnInit {
  readonly capsService = inject(DeviceCapabilitiesService);

  readonly pillars: PillarCard[] = [
    {
      route: '/gemini',
      badge: 'Cloud API',
      badgeClass: 'blue',
      title: 'Gemini API Integration',
      subtitle: 'Token streaming, structured JSON schemas, and multimodal image analysis.',
      sdk: '@google/genai',
      highlights: [
        'Signal-driven token streaming with TTFT & tok/s metrics',
        'Typed JSON blueprint generator (responseMimeType)',
        'Multimodal image upload & inlineData vision prompt',
      ],
      cta: 'Open Gemini Playground',
    },
    {
      route: '/firebase-ai',
      badge: 'Client-Safe SDK',
      badgeClass: 'amber',
      title: 'Firebase AI Logic',
      subtitle: 'Call Gemini or Vertex AI directly from Angular with App Check & Function Calling.',
      sdk: 'firebase/ai',
      highlights: [
        'Switch GoogleAIBackend vs VertexAIBackend seamlessly',
        'Multi-turn chat sessions with Angular Signals',
        'Live Function Calling & Tool Execution Inspector',
      ],
      cta: 'Open Firebase AI Logic',
    },
    {
      route: '/webllm',
      badge: 'On-Device LLM',
      badgeClass: 'emerald',
      title: 'Gemma + WebLLM',
      subtitle: 'Run quantized Gemma 2 models 100% locally in the browser on WebGPU.',
      sdk: '@mlc-ai/web-llm',
      highlights: [
        'Lazy-loaded WebGPU runtime with IndexedDB weight caching',
        'Live download & shader compilation progress bar',
        'Zero-cost, offline-capable streaming chat',
      ],
      cta: 'Open Gemma WebLLM',
    },
    {
      route: '/webnn',
      badge: 'Hardware Graph',
      badgeClass: 'purple',
      title: 'WebNN Inference',
      subtitle: 'Direct W3C Neural Network API targeting NPU, GPU, and CPU accelerators.',
      sdk: 'navigator.ml',
      highlights: [
        'Live NPU / GPU / CPU MLContext hardware probe',
        'Interactive 2-layer MLP built with MLGraphBuilder',
        'Real-time neuron activations & Softmax visualizer',
      ],
      cta: 'Open WebNN Playground',
    },
  ];

  ngOnInit(): void {
    this.capsService.detect();
  }

  rescan(): void {
    this.capsService.capabilities.set(null);
    this.capsService.detect();
  }
}
