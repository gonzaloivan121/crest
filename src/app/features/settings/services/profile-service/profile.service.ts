import { computed, inject, Service, signal } from '@angular/core';
import { AuthService } from '../../../../core/services/auth-service/auth.service';
import { MASTER_DATA_REPOSITORY } from '../../../../core/services/master-data-store/master-data.store';

interface ProfileDetails {
  readonly fullName: string;
  readonly email: string;
  readonly phone: string;
}

const maxPhotoBytes = 1024 * 1024;
const photoTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);

@Service()
export class ProfileService {
  private readonly auth = inject(AuthService);
  private readonly repository = inject(MASTER_DATA_REPOSITORY);
  private readonly photoRevision = signal(0);

  readonly photo = computed(() => {
    this.photoRevision();
    const employee = this.auth.employee();
    return employee ? localStorage.getItem(this.photoKey(employee.id)) : null;
  });

  updateDetails(details: ProfileDetails): void {
    const employee = this.requireEmployee();
    const fullName = details.fullName.trim();
    const email = details.email.trim();
    if (!fullName || !email) throw new Error('Full name and email are required.');
    if (
      this.repository.list('employees').some(
        (record) =>
          record.id !== employee.id &&
          String(record.fields['email'] ?? '')
            .trim()
            .toLocaleLowerCase() === email.toLocaleLowerCase(),
      )
    ) {
      throw new Error('This email is already used by another employee.');
    }
    this.repository.update('employees', employee.id, {
      ...employee.fields,
      fullName,
      email,
      phone: details.phone.trim(),
    });
  }

  async uploadPhoto(file: File): Promise<void> {
    const employee = this.requireEmployee();
    if (!photoTypes.has(file.type)) throw new Error('Choose a JPG, PNG, or WebP image.');
    if (file.size === 0 || file.size > maxPhotoBytes) {
      throw new Error('Choose an image no larger than 1 MB that is not empty.');
    }
    const source = await readPhoto(file);
    await new Promise<void>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve();
      image.onerror = () => reject(new Error('This image could not be opened. Try another photo.'));
      image.src = source;
    });
    if (this.requireEmployee().id !== employee.id) {
      throw new Error('Your account changed. Select the photo again.');
    }
    localStorage.setItem(this.photoKey(employee.id), source);
    this.photoRevision.update((revision) => revision + 1);
  }

  removePhoto(): void {
    const employee = this.requireEmployee();
    localStorage.removeItem(this.photoKey(employee.id));
    this.photoRevision.update((revision) => revision + 1);
  }

  private requireEmployee() {
    const employee = this.auth.employee();
    if (!employee) throw new Error('Sign in before updating your profile.');
    return employee;
  }

  private photoKey(employeeId: string): string {
    return `crest.profile-photo.${employeeId}`;
  }
}

function readPhoto(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('This photo could not be read. Try another image.'));
    };
    reader.onerror = () => reject(new Error('This photo could not be read. Try another image.'));
    reader.onabort = () => reject(new Error('Photo upload was interrupted. Try again.'));
    reader.readAsDataURL(file);
  });
}
