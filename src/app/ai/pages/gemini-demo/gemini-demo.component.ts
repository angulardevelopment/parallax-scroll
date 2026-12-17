import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { JsonPipe } from '@angular/common';
import { GeminiAiService } from '../../services/gemini-ai.service';
import { GeminiStructuredSpec } from '../../models/ai-types';
import { AiTermComponent } from '../../components/ai-term.component';

@Component({
  selector: 'app-gemini-demo',
  standalone: true,
  imports: [FormsModule, JsonPipe, AiTermComponent],
  template: `
    <div class="page-header">
      <div>
        <div style="display:flex;gap:0.5rem;align-items:center;margin-bottom:0.45rem;">
          <span class="badge blue">@google/genai</span>
          <span class="badge" [class.emerald]="!gemini.useSimulation()" [class.amber]="gemini.useSimulation()">
            {{ gemini.useSimulation() ? 'Simulation Mode' : 'Live Gemini API' }}
          </span>
        </div>
        <h1>Gemini API Integration</h1>
        <p>
          Stream tokens directly into <app-ai-term term="signals" placement="below">Angular Signals</app-ai-term>,
          enforce <app-ai-term term="structured-json" placement="below">deterministic JSON schemas</app-ai-term>,
          and analyze <app-ai-term term="multimodal" placement="below">multimodal images</app-ai-term> with
          Google's official <app-ai-term term="gemini" placement="below"><code>&#64;google/genai</code></app-ai-term> SDK.
        </p>
      </div>
      <button class="btn sm" (click)="showCode.set(!showCode())">
        {{ showCode() ? 'Hide Angular Code' : 'View Angular Service Code' }}
      </button>
    </div>

    <!-- Config Bar -->
    <div class="card config-bar">
      <div class="config-field">
        <label>Model</label>
        <select
          class="select"
          [ngModel]="gemini.selectedModel()"
          (ngModelChange)="gemini.selectedModel.set($event)"
        >
          @for (m of gemini.models; track m.id) {
            <option [value]="m.id">{{ m.label }} ({{ m.badge }})</option>
          }
        </select>
      </div>

      <div class="config-field grow">
        <label>Gemini API Key <span class="hint">(stored in sessionStorage only — use a backend proxy in prod)</span></label>
        <input
          type="password"
          class="input"
          placeholder="AIza... (optional — leave blank for Simulation Mode)"
          [ngModel]="gemini.apiKey()"
          (ngModelChange)="gemini.setApiKey($event)"
        />
      </div>

      <div class="config-toggle">
        <label class="switch-label">
          <input
            type="checkbox"
            [ngModel]="gemini.useSimulation()"
            (ngModelChange)="gemini.useSimulation.set($event)"
          />
          <span>Simulation Mode</span>
        </label>
      </div>
    </div>

    <!-- Mode Tabs -->
    <div class="tabs">
      <button class="tab" [class.active]="activeTab() === 'stream'" (click)="activeTab.set('stream')">
        ⚡ Streaming Prompt
      </button>
      <button class="tab" [class.active]="activeTab() === 'structured'" (click)="activeTab.set('structured')">
        🧩 Structured JSON Spec
      </button>
      <button class="tab" [class.active]="activeTab() === 'multimodal'" (click)="activeTab.set('multimodal')">
        🖼️ Multimodal Vision
      </button>
    </div>

    <!-- TAB 1: STREAMING -->
    @if (activeTab() === 'stream') {
      <div class="card">
        <div class="preset-row">
          <span class="preset-label">Try a prompt:</span>
          @for (p of streamPresets; track p) {
            <button class="chip" (click)="streamPromptText.set(p)">{{ p }}</button>
          }
        </div>

        <textarea
          class="textarea"
          [ngModel]="streamPromptText()"
          (ngModelChange)="streamPromptText.set($event)"
          placeholder="Ask Gemini anything about Angular, Signals, RxJS, or AI architecture..."
        ></textarea>

        <div class="action-row">
          <button
            class="btn primary"
            (click)="runStream()"
            [disabled]="gemini.isStreaming() || !streamPromptText().trim()"
          >
            {{ gemini.isStreaming() ? 'Streaming tokens...' : '▶ Stream Response' }}
          </button>

          @if (gemini.lastMetrics(); as m) {
            <div class="metrics">
              <span class="badge blue"><app-ai-term term="ttft">TTFT</app-ai-term>: {{ m.ttftMs }}ms</span>
              <span class="badge emerald">{{ m.tokensPerSec }} <app-ai-term term="tok-s">tok/s</app-ai-term></span>
              <span class="badge">~{{ m.estimatedTokens }} tokens · {{ m.totalMs }}ms</span>
            </div>
          }
        </div>

        @if (gemini.lastError()) {
          <div class="error-banner">{{ gemini.lastError() }}</div>
        }

        @if (streamOutput()) {
          <div class="output-panel">
            <div class="output-header">
              <span>Streamed Signal Output</span>
              @if (gemini.isStreaming()) {
                <span class="badge emerald"><span class="pulse-dot"></span> Receiving chunks</span>
              }
            </div>
            <div class="output-body">{{ streamOutput() }}</div>
          </div>
        }
      </div>
    }

    <!-- TAB 2: STRUCTURED JSON -->
    @if (activeTab() === 'structured') {
      <div class="card">
        <p class="tab-intro">
          Uses <code>config: &#123; responseMimeType: 'application/json' &#125;</code> to guarantee
          strongly-typed Angular component blueprints you can render directly in templates.
        </p>

        <div class="inline-form">
          <input
            class="input"
            [ngModel]="featureIdea()"
            (ngModelChange)="featureIdea.set($event)"
            placeholder="e.g. Voice-enabled expense tracker with receipt OCR"
          />
          <button
            class="btn primary"
            (click)="runStructured()"
            [disabled]="gemini.isStreaming() || !featureIdea().trim()"
          >
            {{ gemini.isStreaming() ? 'Generating...' : 'Generate Typed Spec' }}
          </button>
        </div>

        @if (structuredSpec(); as spec) {
          <div class="spec-grid">
            <div class="spec-card">
              <div class="spec-top">
                <div>
                  <h3>{{ spec.componentName }}</h3>
                  <code>&lt;{{ spec.selector }}&gt;&lt;/{{ spec.selector }}&gt;</code>
                </div>
                <span class="badge purple">Complexity: {{ spec.estimatedComplexity }}</span>
              </div>
              <p class="spec-summary">{{ spec.summary }}</p>

              <h4>Recommended Angular Signals</h4>
              <div class="signals-list">
                @for (sig of spec.signals; track sig.name) {
                  <div class="sig-row">
                    <code>{{ sig.name }}: {{ sig.type }}</code>
                    <span>{{ sig.purpose }}</span>
                  </div>
                }
              </div>

              <h4>AI Capabilities</h4>
              <ul class="spec-list">
                @for (feat of spec.aiFeatures; track feat) {
                  <li>{{ feat }}</li>
                }
              </ul>
            </div>

            <div class="spec-raw">
              <div class="raw-label">Raw Typed JSON ({{ structuredLatencyMs() }}ms)</div>
              <pre class="code-block">{{ spec | json }}</pre>
            </div>
          </div>
        }
      </div>
    }

    <!-- TAB 3: MULTIMODAL VISION -->
    @if (activeTab() === 'multimodal') {
      <div class="card">
        <p class="tab-intro">
          Attach any image (or generate a sample architecture diagram on a canvas) and send it as
          base64 <code>inlineData</code> to Gemini's multimodal endpoint.
        </p>

        <div class="vision-controls">
          <label class="btn">
            📁 Upload Image
            <input type="file" accept="image/*" hidden (change)="onFileSelected($event)" />
          </label>
          <button class="btn emerald" (click)="generateSampleDiagram()">
            ✨ Generate Sample Architecture Image
          </button>
        </div>

        @if (imagePreviewUrl()) {
          <div class="vision-workspace">
            <img [src]="imagePreviewUrl()" alt="Attached preview" class="vision-img" />
            <div class="vision-prompt-col">
              <textarea
                class="textarea"
                [ngModel]="visionPrompt()"
                (ngModelChange)="visionPrompt.set($event)"
              ></textarea>
              <button
                class="btn primary"
                (click)="runVision()"
                [disabled]="gemini.isStreaming()"
              >
                {{ gemini.isStreaming() ? 'Analyzing Image...' : '🔍 Analyze with Gemini' }}
              </button>
            </div>
          </div>
        }

        @if (visionOutput()) {
          <div class="output-panel">
            <div class="output-header"><span>Multimodal Analysis</span></div>
            <div class="output-body">{{ visionOutput() }}</div>
          </div>
        }
      </div>
    }

    @if (showCode()) {
      <div class="card" style="margin-top:1.25rem;">
        <h3 style="margin-top:0">Angular Service Implementation (&#64;google/genai)</h3>
        <pre class="code-block">{{ codeSnippet }}</pre>
      </div>
    }
  `,
  styles: [
    `
      .config-bar {
        display: flex;
        flex-wrap: wrap;
        gap: 1rem;
        align-items: flex-end;
        margin-bottom: 1.25rem;
      }
      .config-field {
        display: flex;
        flex-direction: column;
        gap: 0.35rem;
        min-width: 210px;
      }
      .config-field.grow {
        flex: 1;
        min-width: 260px;
      }
      .config-field label {
        font-size: 0.78rem;
        font-weight: 600;
        color: var(--text-secondary);
      }
      .hint {
        font-weight: 400;
        color: var(--text-muted);
      }
      .config-toggle {
        padding-bottom: 0.55rem;
      }
      .switch-label {
        display: inline-flex;
        align-items: center;
        gap: 0.5rem;
        font-size: 0.85rem;
        font-weight: 600;
        cursor: pointer;
      }
      .tabs {
        display: flex;
        flex-wrap: wrap;
        gap: 0.5rem;
        margin-bottom: 1rem;
      }
      .tab {
        padding: 0.6rem 1rem;
        border-radius: var(--radius-sm);
        border: 1px solid var(--border-subtle);
        background: rgba(18, 25, 49, 0.7);
        color: var(--text-secondary);
        font-weight: 600;
        font-size: 0.86rem;
        cursor: pointer;
        transition: all 0.15s ease;
      }
      .tab.active {
        background: rgba(79, 70, 229, 0.25);
        border-color: rgba(129, 140, 248, 0.6);
        color: #ffffff;
      }
      .preset-row {
        display: flex;
        flex-wrap: wrap;
        gap: 0.45rem;
        align-items: center;
        margin-bottom: 0.85rem;
      }
      .preset-label {
        font-size: 0.78rem;
        color: var(--text-muted);
        margin-right: 0.25rem;
      }
      .action-row {
        display: flex;
        flex-wrap: wrap;
        justify-content: space-between;
        align-items: center;
        gap: 0.75rem;
        margin-top: 0.85rem;
      }
      .metrics {
        display: flex;
        flex-wrap: wrap;
        gap: 0.45rem;
      }
      .output-panel {
        margin-top: 1.25rem;
        background: rgba(7, 11, 22, 0.82);
        border: 1px solid var(--border-subtle);
        border-radius: var(--radius-md);
        overflow: hidden;
      }
      .output-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 0.6rem 1rem;
        border-bottom: 1px solid var(--border-subtle);
        font-size: 0.78rem;
        font-weight: 600;
        color: var(--text-secondary);
      }
      .output-body {
        padding: 1rem 1.15rem;
        white-space: pre-wrap;
        font-size: 0.92rem;
        line-height: 1.65;
        color: #e2e8f0;
      }
      .error-banner {
        margin-top: 0.85rem;
        padding: 0.75rem 1rem;
        border-radius: var(--radius-sm);
        background: rgba(244, 63, 94, 0.15);
        border: 1px solid rgba(251, 113, 133, 0.4);
        color: #fda4af;
        font-size: 0.86rem;
      }
      .tab-intro {
        margin: 0 0 1rem;
        color: var(--text-secondary);
        font-size: 0.9rem;
      }
      .inline-form {
        display: flex;
        flex-wrap: wrap;
        gap: 0.75rem;
      }
      .inline-form .input {
        flex: 1;
        min-width: 240px;
      }
      .spec-grid {
        display: grid;
        grid-template-columns: 1.2fr 1fr;
        gap: 1.15rem;
        margin-top: 1.25rem;
      }
      @media (max-width: 900px) {
        .spec-grid {
          grid-template-columns: 1fr;
        }
      }
      .spec-card {
        background: rgba(11, 16, 32, 0.7);
        border: 1px solid var(--border-subtle);
        border-radius: var(--radius-md);
        padding: 1.15rem;
      }
      .spec-top {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        gap: 0.75rem;
        margin-bottom: 0.75rem;
      }
      .spec-top h3 {
        margin: 0 0 0.25rem;
      }
      .spec-summary {
        color: #cbd5e1;
        font-size: 0.88rem;
        margin: 0 0 1rem;
      }
      .spec-card h4 {
        margin: 0.85rem 0 0.45rem;
        font-size: 0.82rem;
        text-transform: uppercase;
        letter-spacing: 0.04em;
        color: var(--text-secondary);
      }
      .signals-list {
        display: flex;
        flex-direction: column;
        gap: 0.45rem;
      }
      .sig-row {
        display: flex;
        flex-direction: column;
        padding: 0.5rem 0.7rem;
        border-radius: 8px;
        background: rgba(30, 41, 59, 0.55);
        font-size: 0.82rem;
      }
      .sig-row code {
        color: #93c5fd;
        font-weight: 600;
      }
      .sig-row span {
        color: var(--text-secondary);
        font-size: 0.78rem;
      }
      .spec-list {
        margin: 0;
        padding-left: 1.15rem;
        font-size: 0.85rem;
        color: #cbd5e1;
      }
      .raw-label {
        font-size: 0.78rem;
        font-weight: 600;
        color: var(--text-secondary);
      }
      .vision-controls {
        display: flex;
        flex-wrap: wrap;
        gap: 0.75rem;
        margin-bottom: 1rem;
      }
      .vision-workspace {
        display: grid;
        grid-template-columns: 280px 1fr;
        gap: 1rem;
        align-items: start;
      }
      @media (max-width: 760px) {
        .vision-workspace {
          grid-template-columns: 1fr;
        }
      }
      .vision-img {
        width: 100%;
        border-radius: var(--radius-md);
        border: 1px solid var(--border-subtle);
      }
      .vision-prompt-col {
        display: flex;
        flex-direction: column;
        gap: 0.75rem;
      }
    `,
  ],
})
export class GeminiDemoComponent {
  readonly gemini = inject(GeminiAiService);

  readonly activeTab = signal<'stream' | 'structured' | 'multimodal'>('stream');
  readonly showCode = signal(false);

  readonly streamPromptText = signal(
    'Explain how to stream Gemini API responses into Angular 22 Signals without triggering excessive change detection.'
  );
  readonly streamOutput = signal('');

  readonly featureIdea = signal('Smart Angular Code Reviewer with On-Device Privacy Mode');
  readonly structuredSpec = signal<GeminiStructuredSpec | null>(null);
  readonly structuredLatencyMs = signal(0);

  readonly imagePreviewUrl = signal<string | null>(null);
  readonly imageBase64 = signal<string | null>(null);
  readonly imageMime = signal<string>('image/png');
  readonly visionPrompt = signal('Describe this architecture diagram and suggest 2 Angular improvements.');
  readonly visionOutput = signal('');

  readonly streamPresets = [
    'Compare Angular Signals vs RxJS for AI token streaming',
    'Write a zoneless Angular 22 directive for AI autocomplete',
    'How should I secure Gemini API keys in an Angular SPA?',
  ];

  readonly codeSnippet = `import { Injectable, signal } from '@angular/core';
import { GoogleGenAI } from '@google/genai';

@Injectable({ providedIn: 'root' })
export class GeminiService {
  readonly output = signal('');

  async streamPrompt(prompt: string, apiKey: string) {
    const ai = new GoogleGenAI({ apiKey });
    const stream = await ai.models.generateContentStream({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });

    this.output.set('');
    for await (const chunk of stream) {
      this.output.update(prev => prev + (chunk.text ?? ''));
    }
  }
}`;

  async runStream(): Promise<void> {
    this.streamOutput.set('');
    try {
      await this.gemini.streamPrompt(this.streamPromptText(), (partial) => {
        this.streamOutput.set(partial);
      });
    } catch {
      // Error surfaced via gemini.lastError()
    }
  }

  async runStructured(): Promise<void> {
    try {
      const res = await this.gemini.generateStructuredComponentSpec(this.featureIdea());
      this.structuredSpec.set(res.spec);
      this.structuredLatencyMs.set(res.latencyMs);
    } catch {
      // Error surfaced via gemini.lastError()
    }
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    this.imageMime.set(file.type || 'image/png');
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      this.imagePreviewUrl.set(dataUrl);
      const base64 = dataUrl.split(',')[1] || '';
      this.imageBase64.set(base64);
    };
    reader.readAsDataURL(file);
  }

  generateSampleDiagram(): void {
    const canvas = document.createElement('canvas');
    canvas.width = 520;
    canvas.height = 300;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 520, 300);

    const drawBox = (x: number, y: number, w: number, h: number, color: string, label: string) => {
      ctx.fillStyle = color;
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = '#94a3b8';
      ctx.strokeRect(x, y, w, h);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 14px Inter, sans-serif';
      ctx.fillText(label, x + 14, y + 34);
    };

    drawBox(30, 110, 130, 60, '#312e81', 'Angular 22 UI');
    drawBox(200, 40, 145, 60, '#1e3a8a', 'Gemini Cloud');
    drawBox(200, 180, 145, 60, '#065f46', 'Gemma WebLLM');
    drawBox(385, 110, 110, 60, '#581c87', 'WebNN NPU');

    ctx.strokeStyle = '#60a5fa';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(160, 130);
    ctx.lineTo(200, 70);
    ctx.moveTo(160, 150);
    ctx.lineTo(200, 210);
    ctx.moveTo(345, 210);
    ctx.lineTo(385, 145);
    ctx.stroke();

    const dataUrl = canvas.toDataURL('image/png');
    this.imagePreviewUrl.set(dataUrl);
    this.imageBase64.set(dataUrl.split(',')[1]);
    this.imageMime.set('image/png');
  }

  async runVision(): Promise<void> {
    if (!this.imageBase64()) return;
    this.visionOutput.set('');
    try {
      await this.gemini.streamPrompt(
        this.visionPrompt(),
        (partial) => this.visionOutput.set(partial),
        { base64Data: this.imageBase64()!, mimeType: this.imageMime() }
      );
    } catch {
      // Error surfaced via gemini.lastError()
    }
  }
}
