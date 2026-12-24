import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { apiErrorMessage } from '../../core/http/api-error';
import { AuthService } from '../../core/services/auth.service';
import { UserService } from '../../core/services/user.service';
import { LabelPipe } from '../../shared/label.pipe';

const PASSWORD_PATTERN = /^(?=.*[A-Za-z])(?=.*\d).{8,72}$/;
const PHONE_PATTERN = /^\+?[0-9 -]{7,20}$/;

@Component({
  selector: 'app-profile-page',
  imports: [ReactiveFormsModule, RouterLink, LabelPipe],
  templateUrl: './profile-page.html',
})
export class ProfilePage {
  private readonly users = inject(UserService);
  private readonly fb = inject(FormBuilder).nonNullable;
  protected readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected logout(): void {
    this.auth.logout();
    void this.router.navigateByUrl('/');
  }

  protected readonly profileForm = this.fb.group({
    full_name: [this.auth.user()?.full_name ?? '', [Validators.required, Validators.minLength(2), Validators.maxLength(120)]],
    phone: [this.auth.user()?.phone ?? '', [Validators.required, Validators.pattern(PHONE_PATTERN)]],
  });
  protected readonly passwordForm = this.fb.group({
    current_password: ['', Validators.required],
    new_password: ['', [Validators.required, Validators.pattern(PASSWORD_PATTERN)]],
  });

  protected readonly profileMsg = signal('');
  protected readonly profileError = signal('');
  protected readonly passwordMsg = signal('');
  protected readonly passwordError = signal('');

  protected saveProfile(): void {
    if (this.profileForm.invalid) {
      this.profileForm.markAllAsTouched();
      return;
    }
    this.profileMsg.set('');
    this.profileError.set('');
    this.users.updateMe(this.profileForm.getRawValue()).subscribe({
      next: () => this.profileMsg.set('Profile updated.'),
      error: (err) => this.profileError.set(apiErrorMessage(err)),
    });
  }

  protected changePassword(): void {
    if (this.passwordForm.invalid) {
      this.passwordForm.markAllAsTouched();
      return;
    }
    this.passwordMsg.set('');
    this.passwordError.set('');
    this.users.changePassword(this.passwordForm.getRawValue()).subscribe({
      next: () => {
        this.passwordMsg.set('Password changed.');
        this.passwordForm.reset();
      },
      error: (err) => this.passwordError.set(apiErrorMessage(err)),
    });
  }
}
