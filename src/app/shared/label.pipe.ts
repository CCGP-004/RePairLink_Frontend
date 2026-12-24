import { Pipe, PipeTransform } from '@angular/core';

import { label } from './labels';

/** {{ 'home_visit' | label }} -> "Home visit" */
@Pipe({ name: 'label' })
export class LabelPipe implements PipeTransform {
  transform(value: string | null | undefined): string {
    return label(value);
  }
}
