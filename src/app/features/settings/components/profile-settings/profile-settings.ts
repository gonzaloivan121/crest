import { Component, computed, inject, linkedSignal, signal } from '@angular/core';
import {
  email,
  form,
  FormField,
  maxLength,
  required,
  submit,
  validate,
} from '@angular/forms/signals';
import { NgIcon } from '@ng-icons/core';
import { AuthService } from '../../../../core/services/auth-service/auth.service';
import { UserAvatar } from '../../../../shared/components/user-avatar/user-avatar';
import { ProfileService } from '../../services/profile-service/profile.service';

@Component({
  selector: 'app-profile-settings',
  imports: [FormField, NgIcon, UserAvatar],
  templateUrl: './profile-settings.html',
})
export class ProfileSettings {
  protected readonly auth = inject(AuthService);
  protected readonly profile = inject(ProfileService);
  private readonly savedDetails = computed(() => {
    const fields = this.auth.employee()?.fields;
    return {
      fullName: String(fields?.['fullName'] ?? ''),
      email: String(fields?.['email'] ?? ''),
      phone: String(fields?.['phone'] ?? ''),
    };
  });
  protected readonly details = linkedSignal(() => this.savedDetails());
  protected readonly profileForm = form(this.details, (path) => {
    required(path.fullName, { message: 'Enter your full name.' });
    maxLength(path.fullName, 100, { message: 'Use 100 characters or fewer.' });
    validate(path.fullName, ({ value }) =>
      value().length > 0 && !value().trim()
        ? { kind: 'required', message: 'Enter your full name.' }
        : null,
    );
    required(path.email, { message: 'Enter your email address.' });
    email(path.email, { message: 'Enter a valid email address.' });
    maxLength(path.email, 254, { message: 'Use 254 characters or fewer.' });
    maxLength(path.phone, 50, { message: 'Use 50 characters or fewer.' });
  });
  protected readonly changed = computed(
    () => JSON.stringify(this.details()) !== JSON.stringify(this.savedDetails()),
  );
  protected readonly savingPhoto = signal(false);
  protected readonly photoError = signal('');
  protected readonly photoMessage = signal('');
  protected readonly saveError = signal('');
  protected readonly saveMessage = signal('');

  protected save(event: Event): void {
    event.preventDefault();
    this.saveError.set('');
    this.saveMessage.set('');
    void submit(this.profileForm, {
      action: async () => {
        try {
          this.profile.updateDetails(this.details());
          this.profileForm().reset(this.savedDetails());
          this.saveMessage.set('Your profile has been updated.');
          return undefined;
        } catch (error) {
          const message =
            error instanceof Error ? error.message : 'Your profile could not be saved. Try again.';
          this.saveError.set(message);
          return { kind: 'save', message };
        }
      },
      onInvalid: (field) => field().errorSummary()[0]?.fieldTree().focusBoundControl(),
    });
  }

  protected cancel(): void {
    this.profileForm().reset(this.savedDetails());
    this.saveError.set('');
    this.saveMessage.set('');
  }

  protected async uploadPhoto(event: Event): Promise<void> {
    if (!(event.target instanceof HTMLInputElement)) return;
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    this.photoError.set('');
    this.photoMessage.set('');
    this.savingPhoto.set(true);
    try {
      await this.profile.uploadPhoto(file);
      this.photoMessage.set('Profile photo updated.');
    } catch (error) {
      this.photoError.set(
        error instanceof DOMException && error.name === 'QuotaExceededError'
          ? 'Browser storage is full. Try a smaller photo or free up space.'
          : error instanceof Error
            ? error.message
            : 'Your photo could not be saved. Try again.',
      );
    } finally {
      this.savingPhoto.set(false);
    }
  }

  protected removePhoto(): void {
    this.photoError.set('');
    this.photoMessage.set('');
    try {
      this.profile.removePhoto();
      this.photoMessage.set('Profile photo removed. Your initials will be shown instead.');
    } catch (error) {
      this.photoError.set(
        error instanceof Error ? error.message : 'Your photo could not be removed. Try again.',
      );
    }
  }
}
