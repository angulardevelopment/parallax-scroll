import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { WebLlmService } from '../../services/webllm.service';
import { AiTermComponent } from '../../components/ai-term.component';

@Component({
  selector: 'app-webllm-demo',
  standalone: true,
  imports: [FormsModule, AiTermComponent],
  template: `
    <div class="page-header">
      <div>
        <div style="display:flex;gap:0.5rem;align-items:center;margin-bottom:0.45rem;">
          <span class="badge emerald">On-Device AI</span>
          <span class="badge blue">&#64;mlc-ai/web-llm</span>
          <span class="badge purple">WebGPU Shaders</span>
        </div>
        <h1>On-Device Gemma with WebLLM</h1>
        <p>
          Run Google's open-weights <app-ai-term term="gemma" placement="below"><strong>Gemma</strong></app-ai-term>
          models directly inside the browser using <app-ai-term term="webllm" placement="below"><strong>WebLLM</strong></app-ai-term>
          and <app-ai-term term="webgpu" placement="below"><strong>WebGPU</strong></app-ai-term>.
          Uses 4-bit <app-ai-term term="quantization" placement="below">quantization</app-ai-term> so models fit in
          <app-ai-term term="vram" placement="below">VRAM</app-ai-term> and run 100% offline.
        </p>
      </div>
      <button class="btn sm" (click)="showCode.set(!showCode())">
        {{ showCode() ? 'Hide Code' : 'View WebLLM Code' }}
      </button>
    </div>

    <!-- Model Selection Cards -->
    <div class="model-grid">
      @for (m of webllm.models; track m.id) {
        <div
          class="card model-card"
          [class.selected]="webllm.selectedModelId() === m.id"
          (click)="webllm.selectedModelId.set(m.id)"
        >
          <div class="model-top">
            <span class="badge" [class.emerald]="m.recommended" [class.blue]="!m.recommended">
              {{ m.family }}
            </span>
            <span class="mono size-tag">{{ m.sizeLabel }} · {{ m.quantization }}</span>
          </div>
          <h3>{{ m.name }}</h3>
          <p>{{ m.description }}</p>
          <div class="model-foot">
            <span class="vram">{{ m.vramGb }}</span>
            <code>{{ m.id }}</code>
          </div>
        </div>
      }
    </div>

    <!-- Engine Loader & Telemetry -->
    <div class="card loader-card">
      <div class="loader-top">
        <div>
          <div class="status-title">
            Engine Status:
            <span
              class="badge"
              [class.emerald]="webllm.engineState() === 'ready'"
              [class.amber]="webllm.engineState() === 'loading' || webllm.engineState() === 'simulated'"
              [class.rose]="webllm.engineState() === 'error'"
            >
              {{ webllm.engineState().toUpperCase() }}
            </span>
            @if (webllm.lastTokensPerSec(); as tps) {
              <span class="badge blue">{{ tps }} <app-ai-term term="tok-s">tok/s</app-ai-term> (local)</span>
            }
          </div>
          <p class="status-msg">{{ webllm.loadStatusText() }}</p>
        </div>

        <div class="loader-actions">
          <button
            class="btn emerald"
            (click)="webllm.loadModel()"
            [disabled]="webllm.engineState() === 'loading'"
          >
            {{ webllm.engineState() === 'loading' ? 'Loading Weights...' : '⚡ Load into WebGPU' }}
          </button>
          <button
            class="btn"
            (click)="webllm.enableSimulatedMode()"
            [disabled]="webllm.engineState() === 'loading'"
          >
            ▶ Try Simulated Mode
          </button>
        </div>
      </div>

      <div class="progress-track">
        <div class="progress-fill" [style.width.%]="webllm.loadProgress()"></div>
      </div>
    </div>

    <!-- Private Local Chat -->
    <div class="card chat-card">
      <div class="chat-head">
        <div style="display:flex;align-items:center;gap:0.6rem;">
          <span class="pulse-dot"></span>
          <strong>Private Browser Chat</strong>
          <span class="badge emerald">0 KB Sent to Cloud</span>
        </div>
        <button class="btn sm ghost" (click)="webllm.clearChat()">Clear <app-ai-term term="kv-cache">KV-Cache</app-ai-term></button>
      </div>

      <div class="chat-feed">
        @for (msg of webllm.messages(); track msg.id) {
          <div class="bubble" [class.user]="msg.role === 'user'" [class.assistant]="msg.role !== 'user'">
            <div class="bubble-meta">
              <span>{{ msg.role === 'user' ? 'You' : msg.meta?.model || 'Gemma Local' }}</span>
              @if (msg.meta?.tokensPerSec) {
                <span>{{ msg.meta?.tokensPerSec }} tok/s · {{ msg.meta?.latencyMs }}ms</span>
              }
            </div>
            <div class="bubble-text">{{ msg.content }}</div>
          </div>
        }
      </div>

      <div class="preset-row">
        <button class="chip" (click)="sendQuick('Summarize why on-device Gemma is great for healthcare Angular apps')">
          🏥 Private Healthcare Use Case
        </button>
        <button class="chip" (click)="sendQuick('Explain how WebGPU runs 4-bit quantized LLMs in the browser')">
          ⚙️ How WebGPU Quantization Works
        </button>
        <button class="chip" (click)="sendQuick('Write an Angular Signal debounce helper in TypeScript')">
          💻 Offline Angular Code Helper
        </button>
      </div>

      <form class="input-row" (ngSubmit)="submit()">
        <input
          class="input"
          name="webllmInput"
          [ngModel]="promptText()"
          (ngModelChange)="promptText.set($event)"
          placeholder="Ask local Gemma anything — runs 100% inside your browser..."
        />
        <button
          type="submit"
          class="btn emerald"
          [disabled]="webllm.isGenerating() || !promptText().trim()"
        >
          {{ webllm.isGenerating() ? 'Generating...' : 'Send Local' }}
        </button>
      </form>
    </div>

    @if (showCode()) {
      <div class="card" style="margin-top:1.25rem;">
        <h3 style="margin-top:0">Lazy-Loading Gemma in Angular with WebLLM</h3>
        <pre class="code-block">{{ codeSnippet }}</pre>
      </div>
    }
  `,
  styles: [
    `
      .model-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
        gap: 1rem;
        margin-bottom: 1.25rem;
      }
      .model-card {
        cursor: pointer;
        transition: border-color 0.16s ease, transform 0.16s ease;
        padding: 1.1rem 1.25rem;
      }
      .model-card:hover {
        border-color: var(--border-strong);
        transform: translateY(-2px);
      }
      .model-card.selected {
        border-color: var(--accent-emerald);
        box-shadow: 0 0 0 1px rgba(52, 211, 153, 0.45), var(--shadow-card);
      }
      .model-top {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 0.5rem;
        margin-bottom: 0.6rem;
      }
      .size-tag {
        font-size: 0.72rem;
        color: var(--text-secondary);
      }
      .model-card h3 {
        margin: 0 0 0.35rem;
        font-size: 1.05rem;
      }
      .model-card p {
        margin: 0 0 0.75rem;
        font-size: 0.82rem;
        color: var(--text-secondary);
      }
      .model-foot {
        display: flex;
        flex-direction: column;
        gap: 0.25rem;
        font-size: 0.74rem;
      }
      .vram {
        color: #6ee7b7;
        font-weight: 600;
      }
      .model-foot code {
        color: var(--text-muted);
        word-break: break-all;
      }
      .loader-card {
        margin-bottom: 1.25rem;
      }
      .loader-top {
        display: flex;
        flex-wrap: wrap;
        justify-content: space-between;
        align-items: center;
        gap: 1rem;
        margin-bottom: 0.85rem;
      }
      .status-title {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 0.5rem;
        font-weight: 700;
        margin-bottom: 0.3rem;
      }
      .status-msg {
        margin: 0;
        font-size: 0.84rem;
        color: var(--text-secondary);
      }
      .loader-actions {
        display: flex;
        flex-wrap: wrap;
        gap: 0.6rem;
      }
      .progress-track {
        height: 8px;
        border-radius: 999px;
        background: rgba(15, 23, 42, 0.9);
        overflow: hidden;
      }
      .progress-fill {
        height: 100%;
        background: linear-gradient(90deg, #10b981, #34d399, #60a5fa);
        transition: width 0.25s ease;
      }
      .chat-card {
        display: flex;
        flex-direction: column;
        gap: 0.85rem;
      }
      .chat-head {
        display: flex;
        justify-content: space-between;
        align-items: center;
        flex-wrap: wrap;
        gap: 0.5rem;
      }
      .chat-feed {
        display: flex;
        flex-direction: column;
        gap: 0.75rem;
        max-height: 400px;
        overflow-y: auto;
      }
      .bubble {
        padding: 0.85rem 1rem;
        border-radius: var(--radius-md);
        font-size: 0.88rem;
        white-space: pre-wrap;
        line-height: 1.55;
      }
      .bubble.user {
        align-self: flex-end;
        max-width: 82%;
        background: linear-gradient(135deg, #047857, #059669);
        color: #ffffff;
      }
      .bubble.assistant {
        align-self: flex-start;
        max-width: 92%;
        background: rgba(11, 16, 32, 0.82);
        border: 1px solid var(--border-subtle);
      }
      .bubble-meta {
        display: flex;
        justify-content: space-between;
        gap: 0.75rem;
        font-size: 0.72rem;
        opacity: 0.75;
        margin-bottom: 0.3rem;
        font-weight: 600;
      }
      .preset-row {
        display: flex;
        flex-wrap: wrap;
        gap: 0.45rem;
      }
      .input-row {
        display: flex;
        gap: 0.6rem;
      }
    `,
  ],
})
export class WebLlmDemoComponent {
  readonly webllm = inject(WebLlmService);
  readonly promptText = signal('');
  readonly showCode = signal(false);

  readonly codeSnippet = `// Dynamic import keeps your initial Angular bundle small!
const { CreateMLCEngine } = await import('@mlc-ai/web-llm');

const engine = await CreateMLCEngine('gemma-2-2b-it-q4f16_1-MLC', {
  initProgressCallback: (report) => {
    this.progress.set(Math.round(report.progress * 100));
  },
});

const stream = await engine.chat.completions.create({
  messages: [{ role: 'user', content: prompt }],
  stream: true,
});

for await (const chunk of stream) {
  this.output.update(t => t + (chunk.choices[0]?.delta?.content ?? ''));
}`;

  async submit(): Promise<void> {
    const text = this.promptText().trim();
    if (!text) return;
    this.promptText.set('');
    await this.webllm.sendMessage(text);
  }

  async sendQuick(prompt: string): Promise<void> {
    await this.webllm.sendMessage(prompt);
  }
}
