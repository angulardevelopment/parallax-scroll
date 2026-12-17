import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DecimalPipe } from '@angular/common';
import { WebNnService } from '../../services/webnn.service';
import { AiTermComponent } from '../../components/ai-term.component';

@Component({
  selector: 'app-webnn-demo',
  standalone: true,
  imports: [FormsModule, DecimalPipe, AiTermComponent],
  template: `
    <div class="page-header">
      <div>
        <div style="display:flex;gap:0.5rem;align-items:center;margin-bottom:0.45rem;">
          <span class="badge purple">W3C WebNN API</span>
          <span class="badge emerald">navigator.ml</span>
          <span class="badge blue">NPU / GPU / CPU</span>
        </div>
        <h1>WebNN Hardware-Accelerated Inference</h1>
        <p>
          Build and run a live 2-layer neural network graph
          (<app-ai-term term="matmul" placement="below">MatMul</app-ai-term>+Add →
          <app-ai-term term="relu" placement="below">ReLU</app-ai-term> →
          MatMul+Add → <app-ai-term term="softmax" placement="below">Softmax</app-ai-term>)
          using <app-ai-term term="ml-graph-builder" placement="below"><strong>MLGraphBuilder</strong></app-ai-term>
          via <app-ai-term term="webnn" placement="below">WebNN</app-ai-term> targeting your device's
          <app-ai-term term="npu" placement="below">NPU</app-ai-term>, GPU, or CPU — with an exact
          <code>Float32Array</code> fallback when <code>navigator.ml</code> is not enabled.
        </p>
      </div>
      <button class="btn sm" (click)="showCode.set(!showCode())">
        {{ showCode() ? 'Hide Code' : 'View MLGraphBuilder Code' }}
      </button>
    </div>

    <!-- Hardware Probes -->
    <div class="probe-grid">
      @for (p of webnn.probes(); track p.deviceType) {
        <div
          class="card probe-card"
          [class.selected]="webnn.selectedDevice() === p.deviceType"
          (click)="selectDevice(p.deviceType)"
        >
          <div class="probe-top">
            <strong>{{ p.deviceType.toUpperCase() }} Backend</strong>
            <span class="badge" [class.emerald]="p.available" [class.amber]="!p.available">
              {{ p.available ? 'Native WebNN' : 'Fallback' }}
            </span>
          </div>
          <div class="probe-note">{{ p.note }}</div>
          @if (p.initMs !== null) {
            <div class="probe-ms">Context init: {{ p.initMs }} ms</div>
          }
        </div>
      }
    </div>

    <!-- Interactive Neural Graph Playground -->
    <div class="playground-grid">
      <div class="card">
        <h3 style="margin-top:0">Input Feature Vector <code>x = [1, 4]</code></h3>
        <p class="sub">
          Adjust your Angular app's requirements (or pick a preset) and watch the neural network
          classify the optimal AI architecture in real time.
        </p>

        <div class="preset-row">
          <button class="chip" (click)="applyPreset(0.95, 0.35, 0.9, 0.2)">
            🏥 Offline Medical Notes
          </button>
          <button class="chip" (click)="applyPreset(0.2, 0.95, 0.3, 0.45)">
            🧠 Deep Code Architect
          </button>
          <button class="chip" (click)="applyPreset(0.35, 0.65, 0.5, 0.95)">
            🏢 Enterprise SaaS Copilot
          </button>
        </div>

        <div class="slider-group">
          <div class="slider-head">
            <label>f0 · Privacy / Offline Sensitivity</label>
            <span class="mono">{{ f0() | number : '1.2-2' }}</span>
          </div>
          <input
            type="range"
            min="0"
            max="1"
            step="0.05"
            [ngModel]="f0()"
            (ngModelChange)="f0.set(+$event); runInference()"
          />
        </div>

        <div class="slider-group">
          <div class="slider-head">
            <label>f1 · Reasoning Complexity / Context Window</label>
            <span class="mono">{{ f1() | number : '1.2-2' }}</span>
          </div>
          <input
            type="range"
            min="0"
            max="1"
            step="0.05"
            [ngModel]="f1()"
            (ngModelChange)="f1.set(+$event); runInference()"
          />
        </div>

        <div class="slider-group">
          <div class="slider-head">
            <label>f2 · Ultra-Low Latency Requirement</label>
            <span class="mono">{{ f2() | number : '1.2-2' }}</span>
          </div>
          <input
            type="range"
            min="0"
            max="1"
            step="0.05"
            [ngModel]="f2()"
            (ngModelChange)="f2.set(+$event); runInference()"
          />
        </div>

        <div class="slider-group">
          <div class="slider-head">
            <label>f3 · Enterprise Auth / App Check Scale</label>
            <span class="mono">{{ f3() | number : '1.2-2' }}</span>
          </div>
          <input
            type="range"
            min="0"
            max="1"
            step="0.05"
            [ngModel]="f3()"
            (ngModelChange)="f3.set(+$event); runInference()"
          />
        </div>

        <button class="btn primary" style="margin-top:0.5rem;width:100%" (click)="runInference()">
          ⚡ Execute WebNN Graph
        </button>
      </div>

      <!-- Live Activations & Output Probabilities -->
      <div class="card">
        @if (webnn.lastResult(); as res) {
          <div class="res-head">
            <div>
              <span class="res-kicker">Recommended Architecture</span>
              <h3>{{ res.predictedLabel }}</h3>
            </div>
            <div style="text-align:right">
              <span class="badge purple">{{ res.backendUsed }}</span>
              <div class="latency mono">{{ res.inferenceMs }} ms</div>
            </div>
          </div>

          <h4><app-ai-term term="softmax">Softmax</app-ai-term> Output Probabilities <code>[1, 3]</code></h4>
          <div class="prob-list">
            @for (p of res.probabilities; track p.label) {
              <div class="prob-row">
                <div class="prob-meta">
                  <span>{{ p.label }}</span>
                  <strong class="mono">{{ p.score * 100 | number : '1.1-1' }}%</strong>
                </div>
                <div class="bar-track">
                  <div
                    class="bar-fill"
                    [style.width.%]="p.score * 100"
                    [style.background]="p.color"
                  ></div>
                </div>
              </div>
            }
          </div>

          <h4>Hidden Layer <app-ai-term term="relu">ReLU</app-ai-term> Activations <code>[1, 6]</code></h4>
          <div class="neuron-grid">
            @for (val of res.hiddenActivations; track $index) {
              <div class="neuron" [class.active]="val > 0">
                <span class="n-idx">h{{ $index }}</span>
                <strong class="mono">{{ val | number : '1.2-2' }}</strong>
              </div>
            }
          </div>

          <div class="webnn-note">
            <strong>How this scales to <app-ai-term term="gemma">Gemma</app-ai-term> &amp; <app-ai-term term="onnx">ONNX</app-ai-term>:</strong>
            Frameworks like <code>ONNX Runtime Web</code> and <code>Transformers.js</code> compile
            transformer layers into <app-ai-term term="webnn">WebNN</app-ai-term> graphs so models
            run natively on Apple Neural Engine, Intel/AMD/Qualcomm <app-ai-term term="npu">NPUs</app-ai-term>,
            and DirectML GPUs.
          </div>
        }
      </div>
    </div>

    @if (showCode()) {
      <div class="card" style="margin-top:1.25rem;">
        <h3 style="margin-top:0">W3C WebNN MLGraphBuilder in Angular</h3>
        <pre class="code-block">{{ codeSnippet }}</pre>
      </div>
    }
  `,
  styles: [
    `
      .probe-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
        gap: 1rem;
        margin-bottom: 1.25rem;
      }
      .probe-card {
        cursor: pointer;
        padding: 1rem 1.15rem;
      }
      .probe-card.selected {
        border-color: var(--accent-purple);
        box-shadow: 0 0 0 1px rgba(192, 132, 252, 0.45), var(--shadow-card);
      }
      .probe-top {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 0.45rem;
      }
      .probe-note {
        font-size: 0.78rem;
        color: var(--text-secondary);
      }
      .probe-ms {
        margin-top: 0.4rem;
        font-size: 0.75rem;
        color: #6ee7b7;
      }
      .playground-grid {
        display: grid;
        grid-template-columns: 1fr 1.15fr;
        gap: 1.15rem;
        align-items: start;
      }
      @media (max-width: 900px) {
        .playground-grid {
          grid-template-columns: 1fr;
        }
      }
      .sub {
        margin: 0 0 0.9rem;
        font-size: 0.85rem;
        color: var(--text-secondary);
      }
      .preset-row {
        display: flex;
        flex-wrap: wrap;
        gap: 0.45rem;
        margin-bottom: 1rem;
      }
      .slider-group {
        margin-bottom: 0.95rem;
      }
      .slider-head {
        display: flex;
        justify-content: space-between;
        font-size: 0.82rem;
        margin-bottom: 0.3rem;
      }
      input[type='range'] {
        width: 100%;
        accent-color: #a855f7;
        cursor: pointer;
      }
      .res-head {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        gap: 0.75rem;
        margin-bottom: 1rem;
      }
      .res-kicker {
        font-size: 0.74rem;
        text-transform: uppercase;
        letter-spacing: 0.05em;
        color: var(--text-muted);
      }
      .res-head h3 {
        margin: 0.2rem 0 0;
        font-size: 1.2rem;
      }
      .latency {
        font-size: 0.78rem;
        color: #6ee7b7;
        margin-top: 0.3rem;
      }
      h4 {
        margin: 1rem 0 0.55rem;
        font-size: 0.82rem;
        text-transform: uppercase;
        letter-spacing: 0.04em;
        color: var(--text-secondary);
      }
      .prob-list {
        display: flex;
        flex-direction: column;
        gap: 0.7rem;
      }
      .prob-meta {
        display: flex;
        justify-content: space-between;
        font-size: 0.84rem;
        margin-bottom: 0.25rem;
      }
      .bar-track {
        height: 10px;
        border-radius: 999px;
        background: rgba(15, 23, 42, 0.9);
        overflow: hidden;
      }
      .bar-fill {
        height: 100%;
        border-radius: 999px;
        transition: width 0.2s ease;
      }
      .neuron-grid {
        display: grid;
        grid-template-columns: repeat(6, 1fr);
        gap: 0.45rem;
      }
      .neuron {
        padding: 0.55rem 0.35rem;
        text-align: center;
        border-radius: 8px;
        background: rgba(15, 23, 42, 0.7);
        border: 1px solid var(--border-subtle);
        display: flex;
        flex-direction: column;
        gap: 0.15rem;
      }
      .neuron.active {
        border-color: rgba(192, 132, 252, 0.55);
        background: rgba(168, 85, 247, 0.18);
      }
      .n-idx {
        font-size: 0.68rem;
        color: var(--text-muted);
      }
      .webnn-note {
        margin-top: 1.15rem;
        padding: 0.8rem 0.95rem;
        border-radius: var(--radius-sm);
        background: rgba(99, 102, 241, 0.1);
        border: 1px solid rgba(129, 140, 248, 0.25);
        font-size: 0.8rem;
        color: #cbd5e1;
      }
    `,
  ],
})
export class WebNnDemoComponent implements OnInit {
  readonly webnn = inject(WebNnService);
  readonly showCode = signal(false);

  readonly f0 = signal(0.85);
  readonly f1 = signal(0.4);
  readonly f2 = signal(0.8);
  readonly f3 = signal(0.25);

  readonly codeSnippet = `const context = await navigator.ml.createContext({ deviceType: 'npu' });
const builder = new MLGraphBuilder(context);

const x = builder.input('x', { dataType: 'float32', shape: [1, 4] });
const w1 = builder.constant({ dataType: 'float32', shape: [4, 6] }, W1);
const b1 = builder.constant({ dataType: 'float32', shape: [1, 6] }, B1);
const w2 = builder.constant({ dataType: 'float32', shape: [6, 3] }, W2);
const b2 = builder.constant({ dataType: 'float32', shape: [1, 3] }, B2);

const hidden = builder.relu(builder.add(builder.matmul(x, w1), b1));
const probs = builder.softmax(builder.add(builder.matmul(hidden, w2), b2), 1);

const graph = await builder.build({ probs, hidden });`;

  async ngOnInit(): Promise<void> {
    await this.webnn.probeHardware();
    await this.runInference();
  }

  selectDevice(device: 'npu' | 'gpu' | 'cpu'): void {
    this.webnn.selectedDevice.set(device);
    this.runInference();
  }

  applyPreset(v0: number, v1: number, v2: number, v3: number): void {
    this.f0.set(v0);
    this.f1.set(v1);
    this.f2.set(v2);
    this.f3.set(v3);
    this.runInference();
  }

  async runInference(): Promise<void> {
    await this.webnn.runClassifier(
      [this.f0(), this.f1(), this.f2(), this.f3()],
      this.webnn.selectedDevice()
    );
  }
}
