import { Component, computed, input } from '@angular/core';

import { label } from './labels';

/**
 * Outlined uppercase tag, as in the wireframe kit: statuses that need action are red,
 * the rest stay grayscale.
 */
const VARIANTS: Record<string, string> = {
  // needs attention
  pending: 'tag-accent',
  open: 'tag-accent',
  // in progress
  accepted: '',
  under_review: '',
  in_progress: '',
  // finished
  completed: 'tag-dark',
  resolved: 'tag-dark',
  // closed without action
  rejected: 'border-neutral-300 text-neutral-400 line-through',
  dismissed: 'border-neutral-300 text-neutral-400',
};

@Component({
  selector: 'app-status-badge',
  template: `<span class="tag {{ variant() }}">{{ text() }}</span>`,
})
export class StatusBadge {
  readonly status = input.required<string>();
  protected readonly variant = computed(() => VARIANTS[this.status()] ?? '');
  protected readonly text = computed(() => label(this.status()));
}
