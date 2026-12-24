import { Component, computed, input, output } from '@angular/core';

/** Previous / next buttons for the API's limit/offset paging. */
@Component({
  selector: 'app-pager',
  template: `
    @if (total() > limit()) {
      <div class="mt-4 flex items-center justify-between text-sm text-neutral-600">
        <span>{{ from() }}–{{ to() }} of {{ total() }}</span>
        <div class="flex gap-2">
          <button
            type="button"
            class="btn btn-secondary btn-sm"
            [disabled]="offset() === 0"
            (click)="offsetChange.emit(offset() - limit())"
          >
            Previous
          </button>
          <button
            type="button"
            class="btn btn-secondary btn-sm"
            [disabled]="to() >= total()"
            (click)="offsetChange.emit(offset() + limit())"
          >
            Next
          </button>
        </div>
      </div>
    }
  `,
})
export class Pager {
  readonly total = input.required<number>();
  readonly limit = input.required<number>();
  readonly offset = input.required<number>();
  readonly offsetChange = output<number>();

  protected readonly from = computed(() => (this.total() === 0 ? 0 : this.offset() + 1));
  protected readonly to = computed(() => Math.min(this.offset() + this.limit(), this.total()));
}
