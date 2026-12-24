import { DatePipe } from '@angular/common';
import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';

import { ServiceRequest } from '../core/models';
import { LabelPipe } from './label.pipe';
import { StatusBadge } from './status-badge';

/** Request card from the wireframe kit: "REQUEST #RPL 2048", title, service · visit, tags, View details. */
@Component({
  selector: 'app-request-card',
  imports: [RouterLink, DatePipe, LabelPipe, StatusBadge],
  template: `
    @let r = request();
    <div class="card flex flex-wrap items-start justify-between gap-3 p-4">
      <div class="min-w-0 flex-1">
        <p class="caption">Request #RPL {{ r.request_id }}</p>
        <p class="mt-1 truncate font-semibold text-neutral-900">{{ title() }}</p>
        <p class="mt-0.5 text-sm text-neutral-600">{{ r.category.name }} · {{ r.fulfillment_mode | label }}</p>
        <p class="mt-0.5 text-xs text-neutral-400">
          {{ r.created_at | date: 'medium' }} ·
          {{ perspective() === 'provider' ? r.customer.full_name : r.provider.business_name }}
        </p>
      </div>
      <div class="flex flex-col items-end gap-2">
        <div class="flex gap-1">
          @if (r.is_emergency) {
            <span class="tag tag-accent">Emergency</span>
          }
          @if (perspective() === 'provider' && r.status === 'pending') {
            <span class="tag">New</span>
          } @else {
            <app-status-badge [status]="r.status" />
          }
        </div>
        <a [routerLink]="['/requests', r.request_id]" class="btn btn-primary btn-sm">View details</a>
      </div>
    </div>
  `,
})
export class RequestCard {
  readonly request = input.required<ServiceRequest>();
  readonly perspective = input<'customer' | 'provider' | 'admin'>('customer');

  /** First line of the description, used as the card title. */
  protected readonly title = computed(() => {
    const text = this.request().description.split('\n')[0].trim();
    return text.length > 80 ? text.slice(0, 77) + '…' : text;
  });
}
