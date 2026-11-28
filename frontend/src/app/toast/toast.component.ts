import { Component } from '@angular/core';
import { ToastService } from '../toast.service';

@Component({
  selector: 'app-toast',
  template: `
    <div class="toasts" aria-live="polite" aria-atomic="false">
      <div class="toast" *ngFor="let t of toasts.toasts()" [class.error]="t.type === 'error'" [class.info]="t.type === 'info'" role="status">
        <span class="icon" aria-hidden="true">{{ t.type === 'error' ? '!' : t.type === 'info' ? 'i' : '✓' }}</span>
        <span class="msg">{{ t.message }}</span>
        <button type="button" class="close" (click)="toasts.dismiss(t.id)" aria-label="Fermer la notification">×</button>
      </div>
    </div>
  `,
  styles: [`
    .toasts { position: fixed; right: 16px; bottom: 16px; z-index: 500; display: flex; flex-direction: column; gap: 10px; width: min(380px, calc(100vw - 32px)); pointer-events: none; }
    .toast { pointer-events: auto; display: flex; align-items: center; gap: 12px; padding: 12px 14px; border-radius: 12px; background: var(--ink); color: #fff; box-shadow: 0 10px 30px rgba(0,0,0,.25); animation: in .25s ease; }
    .icon { display: grid; place-items: center; width: 24px; height: 24px; flex-shrink: 0; border-radius: 50%; background: #2e9d52; font-size: 13px; font-weight: 700; }
    .toast.error .icon { background: #d64545; }
    .toast.info .icon { background: #4a78c2; }
    .msg { flex: 1; font-size: .92rem; }
    .close { border: 0; background: none; color: #fff; opacity: .7; font-size: 20px; cursor: pointer; line-height: 1; }
    .close:hover { opacity: 1; }
    @keyframes in { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: none; } }
  `]
})
export class ToastComponent {
  constructor(public toasts: ToastService) {}
}
