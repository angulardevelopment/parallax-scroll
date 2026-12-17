import { Component, computed, input, signal } from '@angular/core';
import { AI_GLOSSARY, AiTermKey } from '../data/ai-glossary';

@Component({
  selector: 'app-ai-term',
  standalone: true,
  template: `
    <span
      class="term-wrap"
      tabindex="0"
      role="button"
      [attr.aria-label]="entry().title + ': ' + entry().explanation"
      (mouseenter)="open.set(true)"
      (mouseleave)="open.set(false)"
      (focus)="open.set(true)"
      (blur)="open.set(false)"
      (click)="toggle($event)"
    >
      <span class="term-text"><ng-content /></span>
      <span class="term-q" aria-hidden="true">?</span>

      @if (open()) {
        <span class="tooltip-card" [class.below]="placement() === 'below'" role="tooltip">
          <span class="tooltip-head">
            <strong class="tooltip-title">{{ entry().title }}</strong>
            <span class="tooltip-cat">{{ entry().category }}</span>
          </span>
          <span class="tooltip-body">{{ entry().explanation }}</span>
        </span>
      }
    </span>
  `,
  styles: [
    `
      :host {
        display: inline;
      }
      .term-wrap {
        position: relative;
        display: inline-flex;
        align-items: baseline;
        gap: 0.18rem;
        cursor: help;
        border-bottom: 1px dotted rgba(148, 163, 184, 0.7);
        border-radius: 2px;
        outline: none;
        transition: color 0.15s ease, border-color 0.15s ease;
      }
      .term-wrap:hover,
      .term-wrap:focus-visible {
        color: #ffffff;
        border-bottom-color: #818cf8;
      }
      .term-q {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 13px;
        height: 13px;
        font-size: 9px;
        font-weight: 700;
        line-height: 1;
        border-radius: 50%;
        background: rgba(129, 140, 248, 0.22);
        color: #c7d2fe;
        border: 1px solid rgba(129, 140, 248, 0.45);
        transform: translateY(-1px);
        flex-shrink: 0;
      }
      .tooltip-card {
        position: absolute;
        left: 50%;
        bottom: calc(100% + 10px);
        transform: translateX(-50%);
        width: max-content;
        max-width: 280px;
        padding: 0.7rem 0.85rem;
        border-radius: 10px;
        background: #0f172a;
        border: 1px solid rgba(129, 140, 248, 0.5);
        box-shadow: 0 14px 32px rgba(2, 6, 23, 0.78);
        color: #e2e8f0;
        font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        font-size: 0.78rem;
        font-weight: 400;
        line-height: 1.45;
        text-align: left;
        white-space: normal;
        z-index: 999;
        pointer-events: none;
        animation: tipFade 0.14s ease-out;
      }
      .tooltip-card.below {
        bottom: auto;
        top: calc(100% + 10px);
      }
      .tooltip-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 0.5rem;
        margin-bottom: 0.3rem;
      }
      .tooltip-title {
        color: #ffffff;
        font-size: 0.8rem;
        font-weight: 700;
      }
      .tooltip-cat {
        font-size: 0.65rem;
        font-weight: 600;
        padding: 0.1rem 0.42rem;
        border-radius: 999px;
        background: rgba(99, 102, 241, 0.2);
        color: #a5b4fc;
        white-space: nowrap;
      }
      .tooltip-body {
        display: block;
        color: #cbd5e1;
      }
      @keyframes tipFade {
        from {
          opacity: 0;
          transform: translateX(-50%) translateY(4px);
        }
        to {
          opacity: 1;
          transform: translateX(-50%) translateY(0);
        }
      }
    `,
  ],
})
export class AiTermComponent {
  readonly term = input.required<AiTermKey>();
  readonly placement = input<'above' | 'below'>('above');
  readonly open = signal(false);

  readonly entry = computed(() => AI_GLOSSARY[this.term()]);

  toggle(event: Event): void {
    event.stopPropagation();
    this.open.update((v) => !v);
  }
}
