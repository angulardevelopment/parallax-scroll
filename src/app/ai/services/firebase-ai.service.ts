import { Injectable, signal } from '@angular/core';
import { initializeApp, getApps, FirebaseApp } from '@firebase/app';
import {
  getAI,
  getGenerativeModel,
  GoogleAIBackend,
  AgentPlatformBackend,
  Schema,
  GenerativeModel,
  ChatSession,
} from '@firebase/ai';
import { ChatMessage, FirebaseAiConfig } from '../models/ai-types';

export interface ToolExecutionLog {
  id: string;
  toolName: string;
  args: Record<string, unknown>;
  result: Record<string, unknown>;
  timestamp: Date;
}

@Injectable({
  providedIn: 'root',
})
export class FirebaseAiService {
  readonly config = signal<FirebaseAiConfig>({
    apiKey: '',
    authDomain: '',
    projectId: '',
    appId: '',
    backend: 'google-ai',
    model: 'gemini-2.5-flash',
  });

  readonly useSandbox = signal<boolean>(true);
  readonly appCheckSimulated = signal<boolean>(true);
  readonly isBusy = signal<boolean>(false);
  readonly messages = signal<ChatMessage[]>([
    {
      id: 'welcome-fb',
      role: 'assistant',
      content:
        'Welcome to the **Firebase AI Logic** playground! Ask a question or trigger a client-side Angular tool (try: *"Check app diagnostics"* or *"Recommend parallax speed for mobile"*).',
      timestamp: new Date(),
      meta: { model: 'gemini-2.5-flash', mode: 'simulated' },
    },
  ]);
  readonly toolLogs = signal<ToolExecutionLog[]>([]);
  readonly lastError = signal<string | null>(null);

  private firebaseApp: FirebaseApp | null = null;
  private modelInstance: GenerativeModel | null = null;
  private chatSession: ChatSession | null = null;

  updateConfig(partial: Partial<FirebaseAiConfig>): void {
    this.config.update((prev) => ({ ...prev, ...partial }));
    this.modelInstance = null;
    this.chatSession = null;
  }

  resetChat(): void {
    this.chatSession = null;
    this.toolLogs.set([]);
    this.messages.set([
      {
        id: `reset-${Date.now()}`,
        role: 'assistant',
        content: 'Conversation cleared. Ready for a new **Firebase AI Logic** multi-turn session!',
        timestamp: new Date(),
        meta: { model: this.config().model, mode: this.useSandbox() ? 'simulated' : 'live' },
      },
    ]);
  }

  /**
   * Sends a message through Firebase AI Logic (`firebase/ai`), supporting
   * both `GoogleAIBackend` and `VertexAIBackend`, multi-turn chat, and function calling.
   */
  async sendMessage(userText: string): Promise<void> {
    const trimmed = userText.trim();
    if (!trimmed || this.isBusy()) return;

    this.isBusy.set(true);
    this.lastError.set(null);

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: trimmed,
      timestamp: new Date(),
    };
    this.messages.update((list) => [...list, userMsg]);

    const t0 = performance.now();

    try {
      if (!this.useSandbox() && this.isConfigValid()) {
        await this.runLiveFirebaseChat(trimmed, t0);
      } else {
        await this.runSandboxFirebaseChat(trimmed, t0);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Firebase AI Logic request failed';
      this.lastError.set(msg);
      this.messages.update((list) => [
        ...list,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          content: `⚠️ **Firebase AI Error:** ${msg}`,
          timestamp: new Date(),
        },
      ]);
    } finally {
      this.isBusy.set(false);
    }
  }

  isConfigValid(): boolean {
    const c = this.config();
    return Boolean(c.apiKey.trim() && c.projectId.trim() && c.appId.trim());
  }

  private ensureLiveModel(): ChatSession {
    const c = this.config();
    if (!this.firebaseApp) {
      const existing = getApps().find((a) => a.name === 'angular-ai-logic-demo');
      this.firebaseApp =
        existing ||
        initializeApp(
          {
            apiKey: c.apiKey,
            authDomain: c.authDomain || `${c.projectId}.firebaseapp.com`,
            projectId: c.projectId,
            appId: c.appId,
          },
          'angular-ai-logic-demo'
        );
    }

    if (!this.modelInstance) {
      const backend =
        c.backend === 'vertex-ai' ? new AgentPlatformBackend('us-central1') : new GoogleAIBackend();

      const ai = getAI(this.firebaseApp, { backend });

      this.modelInstance = getGenerativeModel(ai, {
        model: c.model,
        systemInstruction:
          'You are an Angular & Firebase AI Logic specialist assistant. Be concise and helpful. Use tools when asked about app diagnostics or parallax configuration.',
        tools: [
          {
            functionDeclarations: [
              {
                name: 'getAppDiagnostics',
                description: 'Returns live Angular app diagnostics, browser capabilities, and runtime info.',
                parameters: Schema.object({
                  properties: {
                    includeMemory: Schema.boolean({
                      description: 'Whether to include JS heap/device memory details',
                    }),
                  },
                }),
              },
              {
                name: 'calculateParallaxConfig',
                description: 'Calculates optimal ngx-parallax-scroll speed and throttle settings for a device type.',
                parameters: Schema.object({
                  properties: {
                    device: Schema.string({
                      description: 'Target device: desktop, tablet, or mobile',
                    }),
                  },
                  required: ['device'],
                }),
              },
            ],
          },
        ],
      });
    }

    if (!this.chatSession) {
      this.chatSession = this.modelInstance.startChat();
    }
    return this.chatSession;
  }

  private async runLiveFirebaseChat(prompt: string, t0: number): Promise<void> {
    const chat = this.ensureLiveModel();
    let result = await chat.sendMessage(prompt);
    let response = result.response;

    // Handle Firebase AI Logic function calling loop
    const functionCalls = response.functionCalls();
    if (functionCalls && functionCalls.length > 0) {
      const call = functionCalls[0];
      const toolOutput = this.executeLocalTool(call.name, (call.args as Record<string, unknown>) || {});
      this.recordToolCall(call.name, (call.args as Record<string, unknown>) || {}, toolOutput);

      result = await chat.sendMessage([
        {
          type: 'functionResponse',
          functionResponse: {
            name: call.name,
            response: toolOutput,
          },
        },
      ]);
      response = result.response;
    }

    const text = response.text();
    this.messages.update((list) => [
      ...list,
      {
        id: `a-${Date.now()}`,
        role: 'assistant',
        content: text,
        timestamp: new Date(),
        meta: {
          model: this.config().model,
          latencyMs: Math.round(performance.now() - t0),
          mode: 'live',
        },
      },
    ]);
  }

  private async runSandboxFirebaseChat(prompt: string, t0: number): Promise<void> {
    const lower = prompt.toLowerCase();
    const backendLabel =
      this.config().backend === 'vertex-ai' ? 'VertexAIBackend' : 'GoogleAIBackend';

    let finalReply = '';

    // Simulate Function Calling when user asks about diagnostics or parallax
    if (lower.includes('diagnostic') || lower.includes('status') || lower.includes('memory')) {
      await this.delay(350);
      const args = { includeMemory: true };
      const toolOutput = this.executeLocalTool('getAppDiagnostics', args);
      this.recordToolCall('getAppDiagnostics', args, toolOutput);

      await this.delay(400);
      finalReply = `**[Firebase AI Logic Sandbox · ${backendLabel}]**

I invoked the client-side Angular tool \`getAppDiagnostics()\`:
- **Framework**: ${toolOutput['framework']}
- **CPU Cores**: ${toolOutput['cores']}
- **Viewport**: ${toolOutput['viewport']}
- **App Check Status**: ${toolOutput['appCheck']}

With Firebase AI Logic, function declarations execute safely inside your Angular service while App Check protects your Gemini/Vertex quota.`;
    } else if (lower.includes('parallax') || lower.includes('mobile') || lower.includes('speed')) {
      await this.delay(350);
      const device = lower.includes('mobile') ? 'mobile' : lower.includes('tablet') ? 'tablet' : 'desktop';
      const args = { device };
      const toolOutput = this.executeLocalTool('calculateParallaxConfig', args);
      this.recordToolCall('calculateParallaxConfig', args, toolOutput);

      await this.delay(400);
      finalReply = `**[Firebase AI Logic Sandbox · ${backendLabel}]**

Executed \`calculateParallaxConfig({ device: "${device}" })\`:
- **Recommended Speed**: \`${toolOutput['parallaxSpeed']}\`
- **Throttle Time**: \`${toolOutput['throttleMs']}ms\`
- **Smoothness**: \`${toolOutput['smoothness']}\`

*Tip*: You can dynamically bind these tool outputs directly to Angular Signals!`;
    } else {
      await this.delay(550);
      finalReply = `**[Firebase AI Logic Sandbox · ${backendLabel} · ${this.config().model}]**

Received your message: *"${prompt}"*

Here is why **Firebase AI Logic** (\`firebase/ai\`) shines in Angular:
1. **Direct Client-to-Model SDK**: Uses \`getAI(app, { backend: new ${backendLabel}() })\` with zero custom proxy boilerplate.
2. **Firebase App Check**: Blocks unauthorized traffic and protects your Gemini/Vertex AI billing automatically.
3. **Seamless Switching**: Switch between \`GoogleAIBackend\` (prototyping) and \`VertexAIBackend\` (enterprise SLA & VPC-SC) with one line of code.

Try asking *"Check app diagnostics"* or *"Recommend parallax speed for mobile"* to see **Function Calling** in action!`;
    }

    this.messages.update((list) => [
      ...list,
      {
        id: `a-${Date.now()}`,
        role: 'assistant',
        content: finalReply,
        timestamp: new Date(),
        meta: {
          model: this.config().model,
          latencyMs: Math.round(performance.now() - t0),
          mode: 'simulated',
        },
      },
    ]);
  }

  private executeLocalTool(name: string, args: Record<string, unknown>): Record<string, unknown> {
    if (name === 'getAppDiagnostics') {
      return {
        framework: 'Angular 22.0.5 (Signals + Standalone)',
        cores: navigator.hardwareConcurrency || 4,
        viewport: `${window.innerWidth}×${window.innerHeight}`,
        online: navigator.onLine,
        appCheck: this.appCheckSimulated() ? 'Verified (reCAPTCHA Enterprise)' : 'Bypassed',
        includeMemory: Boolean(args['includeMemory']),
      };
    }

    if (name === 'calculateParallaxConfig') {
      const device = String(args['device'] || 'desktop').toLowerCase();
      if (device === 'mobile') {
        return { device, parallaxSpeed: 0.25, throttleMs: 120, smoothness: 0.8 };
      }
      if (device === 'tablet') {
        return { device, parallaxSpeed: 0.4, throttleMs: 90, smoothness: 1.0 };
      }
      return { device, parallaxSpeed: 0.65, throttleMs: 60, smoothness: 1.2 };
    }

    return { status: 'unknown_tool', name };
  }

  private recordToolCall(
    toolName: string,
    args: Record<string, unknown>,
    result: Record<string, unknown>
  ): void {
    this.toolLogs.update((logs) => [
      {
        id: `tool-${Date.now()}`,
        toolName,
        args,
        result,
        timestamp: new Date(),
      },
      ...logs,
    ]);
  }

  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
