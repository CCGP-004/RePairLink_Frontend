import { Component, OnInit, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { switchMap } from 'rxjs';

import { apiErrorMessage } from '../../core/http/api-error';
import { AuthService } from '../../core/services/auth.service';

/** Same rules as the API: 8+ characters with at least one letter and one digit. */
const PASSWORD_PATTERN = /^(?=.*[A-Za-z])(?=.*\d).{8,72}$/;
const PHONE_PATTERN = /^\+?[0-9 -]{7,20}$/;

@Component({
  selector: 'app-register-page',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './register-page.html',
})
export class RegisterPage implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  /** ?role=provider preselects the provider account type. */
  readonly role = input<string>();

  protected readonly form = inject(FormBuilder).nonNullable.group({
    role: ['customer' as 'customer' | 'provider', Validators.required],
    full_name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(120)]],
    email: ['', [Validators.required, Validators.email]],
    phone: ['', [Validators.required, Validators.pattern(PHONE_PATTERN)]],
    password: ['', [Validators.required, Validators.pattern(PASSWORD_PATTERN)]],
  });
  protected readonly loading = signal(false);
  protected readonly error = signal('');

  ngOnInit(): void {
    if (this.role() === 'provider') {
      this.form.controls.role.setValue('provider');
    }
  }

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.loading.set(true);
    this.error.set('');
    const data = this.form.getRawValue();
    this.auth
      .register(data)
      .pipe(switchMap(() => this.auth.login({ email: data.email, password: data.password })))
      .subscribe({
        next: (res) => {
          // New providers set up their business profile first, so customers can find them.
          const target = res.user.role === 'provider' ? '/provider/profile' : this.auth.homeFor(res.user.role);
          void this.router.navigateByUrl(target);
        },
        error: (err) => {
          this.error.set(apiErrorMessage(err));
          this.loading.set(false);
        },
      });
  }
}
