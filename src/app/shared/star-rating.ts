import { Component, input, model } from '@angular/core';

/** 1–5 stars. Read-only by default; set [editable]="true" and bind [(value)] to pick a rating. */
@Component({
  selector: 'app-star-rating',
  template: `
    <span class="inline-flex items-center gap-0.5" [attr.aria-label]="value() + ' out of 5 stars'">
      @for (star of stars; track star) {
        @if (editable()) {
          <button
            type="button"
            class="cursor-pointer text-2xl leading-none"
            [class.text-neutral-900]="star <= value()"
            [class.text-neutral-300]="star > value()"
            [attr.aria-label]="star + ' stars'"
            (click)="value.set(star)"
          >
            ★
          </button>
        } @else {
          <span
            class="text-base leading-none"
            [class.text-neutral-900]="star <= roundedValue()"
            [class.text-neutral-300]="star > roundedValue()"
            >★</span
          >
        }
      }
    </span>
  `,
})
export class StarRating {
  readonly value = model(0);
  readonly editable = input(false);
  protected readonly stars = [1, 2, 3, 4, 5];

  protected roundedValue(): number {
    return Math.round(this.value());
  }
}
