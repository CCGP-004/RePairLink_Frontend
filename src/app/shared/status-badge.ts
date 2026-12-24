import { Component, computed, input } from '@angular/core';

import { label } from './labels';

const COLORS: Record<string, string> = {
  pending: 'bg-amber-100 text-amber-800',
  accepted: 'bg-brand-100 text-brand-700',
  completed: 'bg-emerald-100 text-emerald-800',
  rejected: 'bg-red-100 text-red-700',
  open: 'bg-amber-100 text-amber-800',
  under_review: 'bg-brand-100 text-brand-700',
  in_progress: 'bg-brand-100 text-brand-700',
  resolved: 'bg-emerald-100 text-emerald-800',
  dismissed: 'bg-slate-200 text-slate-700',
};

/** Coloured pill for a request / report / inquiry status. */
@Component({
  selector: 'app-status-badge',
  template: `<span class="inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium {{ color() }}">{{
    text()
  }}</span>`,
})
export class StatusBadge {
  readonly status = input.required<string>();
  protected readonly color = computed(() => COLORS[this.status()] ?? 'bg-slate-100 text-slate-700');
  protected readonly text = computed(() => label(this.status()));
}
