import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { JsonPipe } from '@angular/common';
import { FirebaseAiService } from '../../services/firebase-ai.service';
import { AiTermComponent } from '../../components/ai-term.component';

@Component({
  selector: 'app-firebase-ai-demo',
  standalone: true,
  imports: [FormsModule, JsonPipe, AiTermComponent],
  template: `
    <div class="page-header">
      <div>
        <div style="display:flex;gap:0.5rem;align-items:center;margin-bottom:0.45rem;">
          <span class="badge amber">firebase/ai</span>
          <span class="badge" [class.emerald]="!fbAi.useSandbox()" [class.blue]="fbAi.useSandbox()">
            {{ fbAi.useSandbox() ? 'Interactive Sandbox' : 'Live Firebase Project' }}
          </span>
          <span class="badge purple">App Check Ready</span>
        </div>
        <h1>Firebase AI Logic</h1>
        <p>
          Call <app-ai-term term="gemini" placement="below">Gemini</app-ai-term> or
          <app-ai-term term="vertex-ai-backend" placement="below">Vertex AI</app-ai-term> directly from Angular using
          <app-ai-term term="firebase-ai" placement="below">Firebase AI Logic</app-ai-term>
          (<code>getAI()</code> &amp; <code>getGenerativeModel()</code>) with
          <app-ai-term term="app-check" placement="below">App Check</app-ai-term> and client-side
          <app-ai-term term="function-calling" placement="below"><strong>Function Calling</strong></app-ai-term>.
        </p>
      </div>
      <div style="display:flex;gap:0.5rem;">
        <button class="btn sm" (click)="showConfig.set(!showConfig())">
          ⚙ {{ showConfig() ? 'Hide' : 'Firebase' }} Config
        </button>
        <button class="btn sm" (click)="showCode.set(!showCode())">
          {{ showCode() ? 'Hide Code' : 'View Code' }}
        </button>
      </div>
    </div>

    <!-- Backend & Mode Bar -->
    <div class="card toolbar">
      <div class="tb-group">
        <label>AI Backend (<app-ai-term term="google-ai-backend">GoogleAI</app-ai-term> vs <app-ai-term term="vertex-ai-backend">Vertex AI</app-ai-term>)</label>
        <div class="seg-btns">
          <button
            class="seg"
            [class.active]="fbAi.config().backend === 'google-ai'"
            (click)="fbAi.updateConfig({ backend: 'google-ai' })"
          >
            GoogleAIBackend (Gemini Dev)
          </button>
          <button
            class="seg"
            [class.active]="fbAi.config().backend === 'vertex-ai'"
            (click)="fbAi.updateConfig({ backend: 'vertex-ai' })"
          >
            AgentPlatformBackend (Vertex AI)
          </button>
        </div>
      </div>

      <div class="tb-group">
        <label>Model</label>
        <select
          class="select"
          [ngModel]="fbAi.config().model"
          (ngModelChange)="fbAi.updateConfig({ model: $event })"
        >
          <option value="gemini-2.5-flash">gemini-2.5-flash</option>
          <option value="gemini-2.5-pro">gemini-2.5-pro</option>
          <option value="gemini-2.0-flash">gemini-2.0-flash</option>
        </select>
      </div>

      <div class="tb-toggles">
        <label class="switch-label">
          <input
            type="checkbox"
            [ngModel]="fbAi.useSandbox()"
            (ngModelChange)="fbAi.useSandbox.set($event)"
          />
          <span>Sandbox Mode</span>
        </label>
        <label class="switch-label">
          <input
            type="checkbox"
            [ngModel]="fbAi.appCheckSimulated()"
            (ngModelChange)="fbAi.appCheckSimulated.set($event)"
          />
          <span>App Check Enforced</span>
        </label>
      </div>
    </div>

    @if (showConfig()) {
      <div class="card config-drawer">
        <h3 style="margin-top:0">Connect Your Live Firebase Project</h3>
        <div class="config-grid">
          <div>
            <label>apiKey</label>
            <input
              class="input"
              placeholder="AIzaSy..."
              [ngModel]="fbAi.config().apiKey"
              (ngModelChange)="fbAi.updateConfig({ apiKey: $event })"
            />
          </div>
          <div>
            <label>projectId</label>
            <input
              class="input"
              placeholder="my-angular-ai-app"
              [ngModel]="fbAi.config().projectId"
              (ngModelChange)="fbAi.updateConfig({ projectId: $event })"
            />
          </div>
          <div>
            <label>appId</label>
            <input
              class="input"
              placeholder="1:123456:web:abcdef"
              [ngModel]="fbAi.config().appId"
              (ngModelChange)="fbAi.updateConfig({ appId: $event })"
            />
          </div>
          <div>
            <label>authDomain</label>
            <input
              class="input"
              placeholder="my-angular-ai-app.firebaseapp.com"
              [ngModel]="fbAi.config().authDomain"
              (ngModelChange)="fbAi.updateConfig({ authDomain: $event })"
            />
          </div>
        </div>
        <p class="config-note">
          Once filled, uncheck <strong>Sandbox Mode</strong> above to call your real Firebase AI Logic backend.
        </p>
      </div>
    }

    <!-- Main Split: Chat + Tool Execution Inspector -->
    <div class="split-layout">
      <div class="card chat-card">
        <div class="chat-head">
          <strong>Multi-Turn Chat Session (<code>startChat()</code>)</strong>
          <button class="btn sm ghost" (click)="fbAi.resetChat()">Reset Session</button>
        </div>

        <div class="chat-feed">
          @for (msg of fbAi.messages(); track msg.id) {
            <div class="bubble" [class.user]="msg.role === 'user'" [class.assistant]="msg.role !== 'user'">
              <div class="bubble-meta">
                <span>{{ msg.role === 'user' ? 'You' : 'Firebase AI Logic' }}</span>
                @if (msg.meta?.latencyMs) {
                  <span>{{ msg.meta?.latencyMs }}ms · {{ msg.meta?.mode }}</span>
                }
              </div>
              <div class="bubble-text">{{ msg.content }}</div>
            </div>
          }
          @if (fbAi.isBusy()) {
            <div class="bubble assistant">
              <span class="pulse-dot"></span> Thinking &amp; checking declared tools...
            </div>
          }
        </div>

        <div class="quick-prompts">
          <button class="chip" (click)="sendQuick('Check app diagnostics and memory status')">
            🛠️ Trigger getAppDiagnostics()
          </button>
          <button class="chip" (click)="sendQuick('Recommend parallax speed config for mobile')">
            📱 Trigger calculateParallaxConfig()
          </button>
          <button class="chip" (click)="sendQuick('Why use Firebase AI Logic instead of direct API keys?')">
            🔐 Why Firebase AI Logic?
          </button>
        </div>

        <form class="chat-input-row" (ngSubmit)="submit()">
          <input
            class="input"
            name="fbInput"
            [ngModel]="inputText()"
            (ngModelChange)="inputText.set($event)"
            placeholder="Message Firebase AI Logic or invoke a tool..."
          />
          <button type="submit" class="btn amber" [disabled]="fbAi.isBusy() || !inputText().trim()">
            Send
          </button>
        </form>
      </div>

      <div class="card inspector-card">
        <h3 style="margin-top:0"><app-ai-term term="function-calling">Function Calling</app-ai-term> Inspector</h3>
        <p class="inspector-sub">
          Declared client-side Angular tools executed automatically when the model emits a
          <code>functionCalls()</code> payload.
        </p>

        @if (fbAi.toolLogs().length === 0) {
          <div class="empty-tools">
            No tool calls yet. Click one of the <strong>Trigger</strong> chips in the chat to watch
            the model invoke an Angular function and feed the JSON response back!
          </div>
        } @else {
          <div class="tool-list">
            @for (log of fbAi.toolLogs(); track log.id) {
              <div class="tool-item">
                <div class="tool-header">
                  <code class="tool-name">{{ log.toolName }}()</code>
                  <span class="badge emerald">Executed</span>
                </div>
                <div class="tool-label">Arguments</div>
                <pre class="code-block small">{{ log.args | json }}</pre>
                <div class="tool-label">Tool Response</div>
                <pre class="code-block small">{{ log.result | json }}</pre>
              </div>
            }
          </div>
        }
      </div>
    </div>

    @if (showCode()) {
      <div class="card" style="margin-top:1.25rem;">
        <h3 style="margin-top:0">Angular + Firebase AI Logic (firebase/ai)</h3>
        <pre class="code-block">{{ codeSnippet }}</pre>
      </div>
    }
  `,
  styles: [
    `
      .toolbar {
        display: flex;
        flex-wrap: wrap;
        gap: 1.15rem;
        align-items: flex-end;
        margin-bottom: 1.25rem;
      }
      .tb-group {
        display: flex;
        flex-direction: column;
        gap: 0.35rem;
      }
      .tb-group label {
        font-size: 0.76rem;
        font-weight: 600;
        color: var(--text-secondary);
      }
      .seg-btns {
        display: flex;
        gap: 0.35rem;
        flex-wrap: wrap;
      }
      .seg {
        padding: 0.5rem 0.8rem;
        border-radius: var(--radius-sm);
        border: 1px solid var(--border-subtle);
        background: rgba(11, 16, 32, 0.7);
        color: var(--text-secondary);
        font-size: 0.8rem;
        font-weight: 600;
        cursor: pointer;
      }
      .seg.active {
        background: rgba(251, 191, 36, 0.16);
        border-color: rgba(251, 191, 36, 0.55);
        color: #fcd34d;
      }
      .tb-toggles {
        display: flex;
        flex-wrap: wrap;
        gap: 1rem;
        padding-bottom: 0.45rem;
        margin-left: auto;
      }
      .switch-label {
        display: inline-flex;
        align-items: center;
        gap: 0.45rem;
        font-size: 0.84rem;
        font-weight: 600;
        cursor: pointer;
      }
      .config-drawer {
        margin-bottom: 1.25rem;
      }
      .config-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
        gap: 0.85rem;
      }
      .config-grid label {
        display: block;
        font-size: 0.76rem;
        color: var(--text-secondary);
        margin-bottom: 0.25rem;
      }
      .config-note {
        margin: 0.75rem 0 0;
        font-size: 0.8rem;
        color: var(--text-secondary);
      }
      .split-layout {
        display: grid;
        grid-template-columns: 1.45fr 1fr;
        gap: 1.15rem;
        align-items: start;
      }
      @media (max-width: 960px) {
        .split-layout {
          grid-template-columns: 1fr;
        }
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
      }
      .chat-feed {
        display: flex;
        flex-direction: column;
        gap: 0.75rem;
        max-height: 430px;
        overflow-y: auto;
        padding-right: 0.25rem;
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
        background: linear-gradient(135deg, #4338ca, #2563eb);
        color: #ffffff;
      }
      .bubble.assistant {
        align-self: flex-start;
        max-width: 92%;
        background: rgba(11, 16, 32, 0.8);
        border: 1px solid var(--border-subtle);
        color: #e2e8f0;
      }
      .bubble-meta {
        display: flex;
        justify-content: space-between;
        gap: 0.75rem;
        font-size: 0.72rem;
        opacity: 0.72;
        margin-bottom: 0.3rem;
        font-weight: 600;
      }
      .quick-prompts {
        display: flex;
        flex-wrap: wrap;
        gap: 0.45rem;
      }
      .chat-input-row {
        display: flex;
        gap: 0.6rem;
      }
      .inspector-sub {
        margin: 0 0 1rem;
        font-size: 0.84rem;
        color: var(--text-secondary);
      }
      .empty-tools {
        padding: 1.25rem;
        border-radius: var(--radius-md);
        border: 1px dashed var(--border-strong);
        color: var(--text-secondary);
        font-size: 0.84rem;
      }
      .tool-list {
        display: flex;
        flex-direction: column;
        gap: 0.85rem;
        max-height: 460px;
        overflow-y: auto;
      }
      .tool-item {
        padding: 0.85rem;
        border-radius: var(--radius-md);
        background: rgba(11, 16, 32, 0.78);
        border: 1px solid var(--border-subtle);
      }
      .tool-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 0.5rem;
      }
      .tool-name {
        color: #fcd34d;
        font-weight: 600;
        font-size: 0.86rem;
      }
      .tool-label {
        font-size: 0.72rem;
        color: var(--text-muted);
        text-transform: uppercase;
        margin-top: 0.45rem;
      }
      .code-block.small {
        font-size: 0.74rem;
        padding: 0.55rem 0.75rem;
        margin-top: 0.25rem;
      }
    `,
  ],
})
export class FirebaseAiDemoComponent {
  readonly fbAi = inject(FirebaseAiService);

  readonly inputText = signal('');
  readonly showConfig = signal(false);
  readonly showCode = signal(false);

  readonly codeSnippet = `import { initializeApp } from 'firebase/app';
import { getAI, getGenerativeModel, GoogleAIBackend } from 'firebase/ai';

const app = initializeApp(firebaseConfig);

// Switch to new VertexAIBackend('us-central1') for enterprise Vertex AI
const ai = getAI(app, { backend: new GoogleAIBackend() });

const model = getGenerativeModel(ai, {
  model: 'gemini-2.5-flash',
  systemInstruction: 'You are an Angular AI assistant.',
});

const chat = model.startChat();
const result = await chat.sendMessage('Check app diagnostics');
console.log(result.response.text());`;

  async submit(): Promise<void> {
    const text = this.inputText().trim();
    if (!text) return;
    this.inputText.set('');
    await this.fbAi.sendMessage(text);
  }

  async sendQuick(prompt: string): Promise<void> {
    await this.fbAi.sendMessage(prompt);
  }
}
