import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { App } from './app';
import { routes } from './app.routes';
import { AUTH_SESSION_KEY, DEMO_LOGIN_PASSWORD } from './auth/auth.service';
import { MASTER_DATA_REPOSITORY } from './data/master-data.store';
import { entityDefinitions, entityKinds } from './domain/master-data';
import { FILE_DOWNLOADER } from './shared/export/record-export';

describe('App', () => {
  const showModal = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, 'showModal');
  const close = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, 'close');

  beforeAll(() => {
    Object.defineProperty(HTMLDialogElement.prototype, 'showModal', {
      configurable: true,
      value(this: HTMLDialogElement) { this.open = true; },
    });
    Object.defineProperty(HTMLDialogElement.prototype, 'close', {
      configurable: true,
      value(this: HTMLDialogElement) { this.open = false; },
    });
  });

  afterAll(() => {
    if (showModal) {
      Object.defineProperty(HTMLDialogElement.prototype, 'showModal', showModal);
    } else {
      Reflect.deleteProperty(HTMLDialogElement.prototype, 'showModal');
    }
    if (close) {
      Object.defineProperty(HTMLDialogElement.prototype, 'close', close);
    } else {
      Reflect.deleteProperty(HTMLDialogElement.prototype, 'close');
    }
  });

  beforeEach(async () => {
    localStorage.removeItem('crest.credentials');
    localStorage.removeItem('crest.auth-codes');
    localStorage.removeItem('crest.settings.employee-001');
    localStorage.removeItem('crest.settings.employee-002');
    sessionStorage.setItem(AUTH_SESSION_KEY, 'employee-001');
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter(routes)],
    }).compileComponents();
  });

  afterEach(() => {
    localStorage.removeItem('crest.credentials');
    localStorage.removeItem('crest.auth-codes');
    sessionStorage.removeItem(AUTH_SESSION_KEY);
    localStorage.removeItem('crest.settings.employee-001');
    localStorage.removeItem('crest.settings.employee-002');
    TestBed.resetTestingModule();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('should render the operations dashboard', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await TestBed.inject(Router).navigateByUrl('/');
    fixture.detectChanges();
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h1')?.textContent).toContain('Operations overview');
  });

  it('applies saved table and display preferences', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/settings');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(document.title).toBe('Settings | CREST');
    const selects = compiled.querySelectorAll<HTMLSelectElement>('app-settings-page select');
    selects[0].value = '5';
    selects[0].dispatchEvent(new Event('change', { bubbles: true }));
    selects[1].value = 'short';
    selects[1].dispatchEvent(new Event('change', { bubbles: true }));
    selects[2].value = 'utc';
    selects[2].dispatchEvent(new Event('change', { bubbles: true }));
    const checkboxes = compiled.querySelectorAll<HTMLInputElement>(
      'app-settings-page section[aria-labelledby="general-settings-title"] input[type="checkbox"]',
    );
    checkboxes[1].click();
    checkboxes[2].click();
    checkboxes[3].click();
    checkboxes[4].click();
    fixture.detectChanges();

    selects[3].value = 'packages';
    selects[3].dispatchEvent(new Event('change', { bubbles: true }));
    fixture.detectChanges();
    const columnEditor = compiled.querySelector('app-column-settings');
    columnEditor?.querySelector<HTMLInputElement>('li:first-child input')?.click();
    fixture.detectChanges();
    const moveItem = columnEditor?.querySelector<HTMLButtonElement>('button[aria-label="Move Item up"]');
    moveItem?.focus();
    moveItem?.click();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(document.activeElement).toBe(moveItem);

    await router.navigateByUrl('/workspace/packages');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(compiled.querySelector<HTMLSelectElement>('select[aria-label="Rows per page"]')?.value).toBe('5');
    expect(compiled.querySelectorAll('tbody tr[id^="record-"]')).toHaveLength(5);
    expect(compiled.querySelector<HTMLDetailsElement>('app-workspace-table details')?.open).toBe(true);
    const headers = Array.from(compiled.querySelectorAll('thead th button span:first-child'))
      .map((element) => element.textContent?.trim());
    expect(headers[0]).toBe('Item');
    expect(headers).not.toContain('Package label');
    expect(compiled.querySelector('#record-package-001 button[aria-label="Delete PKG-2026-0042"]')).not.toBeNull();
    expect(compiled.querySelector('tbody tr td')?.classList.contains('py-2')).toBe(true);
    expect(compiled.querySelector('tbody tr')?.classList.contains('odd:bg-[#fdfefd]')).toBe(false);
    expect(compiled.querySelector('tbody tr td:last-child')?.classList.contains('py-2')).toBe(true);
    expect(compiled.querySelector('tbody tr time')?.textContent?.trim()).toBe(
      `${new Intl.DateTimeFormat(undefined, { dateStyle: 'short', timeStyle: 'short', timeZone: 'UTC' }).format(new Date('2024-01-01T00:00:00.000Z'))} UTC`,
    );
    expect(compiled.querySelector('app-layout > div')?.className).toContain('**:duration-0!');

    await router.navigateByUrl('/settings');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    Array.from(compiled.querySelectorAll('button'))
      .find((button) => button.textContent?.trim() === 'Reset all settings')?.click();
    fixture.detectChanges();
    expect(localStorage.getItem('crest.settings.employee-001')).toBeNull();
    await router.navigateByUrl('/workspace/packages');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(compiled.querySelector<HTMLSelectElement>('select[aria-label="Rows per page"]')?.value).toBe('10');
    expect(compiled.querySelector('thead th button span')?.textContent?.trim()).toBe('Package label');
  });

  it('keeps the rows-per-page selection in sync with displayed records', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await TestBed.inject(Router).navigateByUrl('/workspace/packages');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    const select = compiled.querySelector<HTMLSelectElement>('select[aria-label="Rows per page"]');
    if (!select) {
      throw new Error('Rows per page control is missing.');
    }

    expect(select.value).toBe('10');
    expect(compiled.querySelectorAll('tbody tr[id^="record-"]')).toHaveLength(10);

    for (const size of [5, 20, 10]) {
      select.value = String(size);
      select.dispatchEvent(new Event('change', { bubbles: true }));
      fixture.detectChanges();
      expect(select.value).toBe(String(size));
      expect(compiled.querySelectorAll('tbody tr[id^="record-"]')).toHaveLength(size);
    }
    select.value = 'all';
    select.dispatchEvent(new Event('change', { bubbles: true }));
    fixture.detectChanges();
    expect(select.value).toBe('all');
    expect(compiled.querySelectorAll('tbody tr[id^="record-"]')).toHaveLength(
      TestBed.inject(MASTER_DATA_REPOSITORY).list('packages').length,
    );
  });

  it('renders reusable badges with distinct tones for record statuses', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/workspace/packages');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    const badge = (recordId: string) =>
      compiled.querySelector<HTMLElement>(`#record-${recordId} app-badge span`);
    expect(badge('package-001')?.textContent?.trim()).toBe('Active');
    expect(badge('package-001')?.classList.contains('bg-[#dcfce7]')).toBe(true);
    expect(badge('package-006')?.textContent?.trim()).toBe('On hold');
    expect(badge('package-006')?.classList.contains('bg-[#fef3c7]')).toBe(true);
    expect(badge('package-003')?.classList.contains('bg-[#f1f5f9]')).toBe(true);

    const store = TestBed.inject(MASTER_DATA_REPOSITORY);
    const first = store.list('packages')[0];
    store.update('packages', first.id, { ...first.fields, status: 'Unrecognized' });
    fixture.detectChanges();
    expect(badge('package-001')?.textContent?.trim()).toBe('Unrecognized');
    expect(badge('package-001')?.classList.contains('bg-[#f1f5f9]')).toBe(true);

    await router.navigateByUrl('/workspace/employees');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const employee = store.list('employees')[1];
    store.update('employees', employee.id, { ...employee.fields, status: 'Inactive' });
    fixture.detectChanges();
    expect(badge('employee-002')?.textContent?.trim()).toBe('Inactive');
    expect(badge('employee-002')?.classList.contains('bg-[#fee2e2]')).toBe(true);
    expect(compiled.querySelector('[aria-live="polite"] app-badge')?.textContent).toContain('0 active');
  });

  it('updates the document title for each workspace and record route', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const router = TestBed.inject(Router);

    await router.navigateByUrl('/');
    expect(document.title).toBe('Operations overview | CREST');

    for (const entity of entityKinds) {
      await router.navigateByUrl(`/workspace/${entity}`);
      expect(document.title).toBe(`${entityDefinitions[entity].label} | CREST`);

      await router.navigateByUrl(`/workspace/${entity}/record-001`);
      expect(document.title).toBe(`${entityDefinitions[entity].label} | CREST`);
    }

    await router.navigateByUrl('/workspace/employees');
    await router.navigateByUrl('/workspace/roles');
    expect(document.title).toBe('Roles | CREST');
    await router.navigateByUrl('/workspace/employees/record-001');
    await router.navigateByUrl('/workspace/roles/record-001');
    expect(document.title).toBe('Roles | CREST');

    await router.navigateByUrl('/workspace/not-an-entity');
    expect(document.title).toBe('Master data | CREST');

    await router.navigateByUrl('/login');
    expect(document.title).toBe('Employee sign in | CREST');
  });

  it('dismisses both modals after their closing animation without changing records', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await TestBed.inject(Router).navigateByUrl('/workspace/employees');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;

    for (const kind of ['editor', 'delete'] as const) {
      for (const method of ['close', 'cancel', 'escape', 'backdrop'] as const) {
        const opener = kind === 'editor'
          ? Array.from(compiled.querySelectorAll('button')).find(
              (button) => button.textContent?.includes('Add Employee'),
            )
          : compiled.querySelector<HTMLButtonElement>('#record-employee-001 button[aria-label^="Delete "]');
        expect(opener).toBeTruthy();
        opener?.click();
        fixture.detectChanges();
        const dialog = compiled.querySelector<HTMLDialogElement>('dialog');
        if (!dialog) {
          throw new Error('Modal dialog is missing.');
        }
        expect(dialog.open).toBe(true);
        expect(compiled.querySelector('section[aria-labelledby="page-title"]')?.contains(dialog))
          .toBe(false);
        dialog.dispatchEvent(new MouseEvent('pointerdown', { clientX: 0, clientY: 0, bubbles: true }));
        dialog.dispatchEvent(new MouseEvent('click', { clientX: 100, clientY: 100, bubbles: true }));
        fixture.detectChanges();
        expect(dialog.classList.contains('closing')).toBe(false);

        if (method === 'close') {
          dialog.querySelector<HTMLButtonElement>('button[aria-label="Close dialog"]')?.click();
        } else if (method === 'cancel') {
          Array.from(dialog.querySelectorAll('button')).find(
            (button) => button.textContent?.trim() === 'Cancel',
          )?.click();
        } else if (method === 'escape') {
          dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        } else {
          dialog.dispatchEvent(new MouseEvent('pointerdown', { clientX: 100, clientY: 100, bubbles: true }));
          dialog.dispatchEvent(new MouseEvent('click', { clientX: 100, clientY: 100, bubbles: true }));
        }

        fixture.detectChanges();
        expect(dialog.classList.contains('closing')).toBe(true);
        expect(dialog.open).toBe(true);
        dialog.dispatchEvent(new Event('animationend'));
        fixture.detectChanges();
        expect(compiled.querySelector('dialog')).toBeNull();
        expect(compiled.querySelector('#record-employee-001')).not.toBeNull();
      }
    }
  });

  it('selects rows, shows the selected count, exports them and deletes them in a batch', async () => {
    const downloads: { name: string; blob: Blob }[] = [];
    TestBed.overrideProvider(FILE_DOWNLOADER, {
      useValue: (name: string, blob: Blob) => downloads.push({ name, blob }),
    });
    const repository = TestBed.inject(MASTER_DATA_REPOSITORY);
    const first = repository.create('categories', { categoryName: 'Batch one', description: '', status: 'Active' });
    const second = repository.create('categories', { categoryName: 'Batch two', description: '', status: 'Active' });
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await TestBed.inject(Router).navigateByUrl('/workspace/categories');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    const pageSize = compiled.querySelector<HTMLSelectElement>('select[aria-label="Rows per page"]');
    if (!pageSize) throw new Error('Rows per page control is missing.');
    pageSize.value = 'all';
    pageSize.dispatchEvent(new Event('change', { bubbles: true }));
    fixture.detectChanges();
    expect(compiled.querySelector('[role="toolbar"]')).toBeNull();

    for (const id of [first.id, second.id]) {
      const box = compiled.querySelector<HTMLInputElement>(`#record-${id} input[type="checkbox"]`);
      if (!box) throw new Error('Row checkbox is missing.');
      box.dispatchEvent(new MouseEvent('click', { bubbles: true, shiftKey: id === second.id }));
      fixture.detectChanges();
    }
    expect(compiled.textContent).toContain('2 selected');
    const header = compiled.querySelector<HTMLInputElement>('thead input[type="checkbox"]');
    expect(header?.indeterminate).toBe(true);

    compiled.querySelector<HTMLButtonElement>('button[aria-label="Export selected rows as CSV"]')?.click();
    fixture.detectChanges();
    expect(downloads).toHaveLength(1);
    expect(downloads[0].name).toMatch(/^categories-\d{4}-\d{2}-\d{2}\.csv$/);
    expect(await downloads[0].blob.text()).toContain('Batch two');

    Array.from(compiled.querySelectorAll('button')).find((b) => b.textContent?.trim() === 'Delete selected')?.click();
    fixture.detectChanges();
    const dialog = compiled.querySelector<HTMLDialogElement>('dialog');
    if (!dialog) throw new Error('Batch delete confirmation is missing.');
    expect(dialog.textContent).toContain('2 categories');
    Array.from(dialog.querySelectorAll('button')).find((b) => b.textContent?.trim() === 'Delete 2 categories')?.click();
    dialog.dispatchEvent(new Event('animationend'));
    fixture.detectChanges();
    expect(repository.list('categories').some((r) => r.id === first.id || r.id === second.id)).toBe(false);
    expect(compiled.querySelector('[role="toolbar"]')).toBeNull();
    expect(compiled.textContent).not.toContain('selected');
  });

  it('deletes only after the confirmation closes and moves focus to the page heading', async () => {
    const repository = TestBed.inject(MASTER_DATA_REPOSITORY);
    const record = repository.create('categories', {
      categoryName: 'Temporary category',
      description: '',
      status: 'Active',
    });
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await TestBed.inject(Router).navigateByUrl('/workspace/categories');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    const pageSize = compiled.querySelector<HTMLSelectElement>('select[aria-label="Rows per page"]');
    if (!pageSize) {
      throw new Error('Rows per page control is missing.');
    }
    pageSize.value = 'all';
    pageSize.dispatchEvent(new Event('change', { bubbles: true }));
    fixture.detectChanges();
    const deleteButton = compiled.querySelector<HTMLButtonElement>(
      `#record-${record.id} button[aria-label^="Delete "]`,
    );
    if (!deleteButton) {
      throw new Error('Delete button is missing.');
    }
    deleteButton.focus();
    deleteButton.click();
    fixture.detectChanges();
    const dialog = compiled.querySelector<HTMLDialogElement>('dialog');
    if (!dialog) {
      throw new Error('Delete confirmation is missing.');
    }
    Array.from(dialog.querySelectorAll('button')).find(
      (button) => button.textContent?.trim() === 'Delete record',
    )?.click();
    fixture.detectChanges();
    expect(repository.list('categories').some((item) => item.id === record.id)).toBe(true);
    dialog.dispatchEvent(new Event('animationend'));
    fixture.detectChanges();
    expect(repository.list('categories').some((item) => item.id === record.id)).toBe(false);
    expect(document.activeElement).toBe(compiled.querySelector('#page-title'));
  });

  it('groups related workspaces in collapsible navigation menus', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    const dropdowns = Array.from(compiled.querySelectorAll('app-sidebar-dropdown'));
    const peopleGroup = dropdowns.find((dropdown) =>
      dropdown.querySelector('button')?.textContent?.includes('People & Access'),
    );
    const dropdownLabels = dropdowns
      .map((dropdown) => dropdown.querySelector('button')?.textContent?.trim())
      .join(' ');

    expect(dropdownLabels).toContain('Product Catalog');
    expect(dropdownLabels).toContain('Cultivation');
    expect(dropdownLabels).toContain('Inventory');
    expect(dropdownLabels).toContain('Transportation');
    expect(
      Array.from(peopleGroup?.querySelectorAll('a[href^="/workspace/"]') ?? [])
        .map((link) => link.getAttribute('href')),
    ).toEqual([
      '/workspace/employees',
      '/workspace/roles',
      '/workspace/permissions',
    ]);

    const peopleToggle = peopleGroup?.querySelector<HTMLButtonElement>('button');
    expect(peopleToggle?.getAttribute('aria-expanded')).toBe('false');
    peopleToggle?.click();
    fixture.detectChanges();
    expect(peopleToggle?.getAttribute('aria-expanded')).toBe('true');
  });

  it('resets a forgotten password and activates accounts with one-time codes', async () => {
    sessionStorage.removeItem(AUTH_SESSION_KEY);
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/login');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    const type = (selector: string, value: string): void => {
      const control = compiled.querySelector<HTMLInputElement>(selector);
      if (!control) throw new Error(`Missing ${selector}`);
      control.value = value;
      control.dispatchEvent(new Event('input', { bubbles: true }));
      fixture.detectChanges();
    };
    const click = (label: string): void => {
      Array.from(compiled.querySelectorAll('button'))
        .find((button) => button.textContent?.includes(label))?.click();
      fixture.detectChanges();
    };

    click('Forgot password?');
    type('#recovery-email', 'nobody@example.test');
    click('Get reset code');
    expect(compiled.querySelector('[role="alert"]')?.textContent).toContain('No active employee');

    type('#recovery-email', 'morgan.patel@example.test');
    click('Get reset code');
    const code = compiled.querySelector('[role="status"] code')?.textContent?.trim() ?? '';
    expect(code).toMatch(/^[A-Z0-9]{4}-[A-Z0-9]{4}$/);

    type('#recovery-code', 'WRONG-CODE');
    const newPassword = compiled.querySelector<HTMLInputElement>('#recovery-password');
    expect(newPassword?.type).toBe('password');
    click('Show');
    expect(newPassword?.type).toBe('text');
    click('Hide');
    expect(newPassword?.type).toBe('password');
    type('#recovery-password', 'NewPassword2026');
    type('#recovery-confirmation', 'NewPassword2026');
    click('Set password');
    expect(compiled.querySelector('[role="alert"]')?.textContent).toContain('invalid or has expired');

    type('#recovery-code', code.toLowerCase());
    type('#recovery-confirmation', 'different');
    click('Set password');
    expect(compiled.querySelector('[role="alert"]')?.textContent).toContain('do not match');

    type('#recovery-confirmation', 'NewPassword2026');
    click('Set password');
    expect(compiled.querySelector('[role="status"]')?.textContent).toContain('Password updated');

    type('#login-email', 'morgan.patel@example.test');
    type('#login-password', DEMO_LOGIN_PASSWORD);
    click('Sign in');
    expect(compiled.querySelector('[role="alert"]')?.textContent).toContain('incorrect');
    type('#login-password', 'NewPassword2026');
    click('Sign in');
    await fixture.whenStable();
    expect(router.url).toBe('/');

    sessionStorage.removeItem(AUTH_SESSION_KEY);
    await router.navigateByUrl('/login');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    click('Enter your provided log-in key here');
    type('#recovery-email', 'morgan.patel@example.test');
    click('Get log-in key');
    expect(compiled.querySelector('[role="alert"]')?.textContent).toContain('already has a password');
  });

  it('guards workspace routes and enforces a logged-in employee role', async () => {
    sessionStorage.removeItem(AUTH_SESSION_KEY);
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/workspace/packages');
    fixture.detectChanges();
    await fixture.whenStable();

    expect(router.url).toContain('/login?returnUrl=%2Fworkspace%2Fpackages');
    expect(document.title).toBe('Employee sign in | CREST');
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('#login-title')?.textContent).toContain('Employee sign in');

    const email = compiled.querySelector<HTMLInputElement>('#login-email');
    const password = compiled.querySelector<HTMLInputElement>('#login-password');
    if (!email || !password) {
      throw new Error('Login controls are missing.');
    }
    email.value = 'morgan.patel@example.test';
    email.dispatchEvent(new Event('input', { bubbles: true }));
    password.value = 'incorrect-password';
    password.dispatchEvent(new Event('input', { bubbles: true }));
    compiled.querySelector<HTMLButtonElement>('button[type="submit"]')?.click();
    fixture.detectChanges();
    expect(compiled.querySelector('[role="alert"]')?.textContent)
      .toContain('Email or password is incorrect');

    password.value = DEMO_LOGIN_PASSWORD;
    password.dispatchEvent(new Event('input', { bubbles: true }));
    compiled.querySelector<HTMLButtonElement>('button[type="submit"]')?.click();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(router.url).toBe('/workspace/packages');
    expect(document.title).toBe('Packages | CREST');
    expect(compiled.querySelector('h1')?.textContent).toContain('Packages');
    expect(compiled.querySelector('button')?.textContent).not.toContain('Add Package');
    expect(compiled.querySelector('#record-package-001 button')).toBeNull();
    expect(
      compiled.querySelector('#record-package-001 td:nth-child(3) app-reference-link'),
    ).toBeNull();
    expect(compiled.querySelector('#main-navigation a[href="/workspace/packages"]')).not.toBeNull();
    expect(compiled.querySelector('#main-navigation a[href="/workspace/employees"]')).toBeNull();

    await router.navigateByUrl('/workspace/employees');
    fixture.detectChanges();
    expect(compiled.querySelector('[role="alert"]')?.textContent)
      .toContain('You do not have Read permission for Employees.');
    expect(compiled.querySelector('table')).toBeNull();

    Array.from(compiled.querySelectorAll('button')).find(
      (button) => button.textContent?.includes('Sign out'),
    )?.click();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(router.url).toBe('/login');
    expect(compiled.querySelector('#login-title')).not.toBeNull();
  });

  it('validates permission grants and assigns searchable access to roles', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/workspace/permissions');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(
      Array.from(compiled.querySelectorAll('thead th')).map((header) =>
        header.querySelector('button span')?.textContent?.trim(),
      ).filter(Boolean),
    ).toEqual(['Workspace', 'Action', 'Status', 'Created at', 'Updated at']);
    const timestamps = compiled.querySelectorAll('#record-permission-001 time');
    expect(timestamps).toHaveLength(2);
    expect(timestamps[0].getAttribute('datetime')).toBe('2024-01-01T00:00:00.000Z');
    expect(timestamps[0].textContent?.trim()).not.toBe('');

    const rowsPerPage = compiled.querySelector<HTMLSelectElement>(
      'select[aria-label="Rows per page"]',
    );
    if (!rowsPerPage) {
      throw new Error('Permission table pagination control is missing.');
    }
    rowsPerPage.value = 'all';
    rowsPerPage.dispatchEvent(new Event('change', { bubbles: true }));
    fixture.detectChanges();

    Array.from(compiled.querySelectorAll('button')).find(
      (button) => button.textContent?.includes('Add Permission'),
    )?.click();
    fixture.detectChanges();
    const permissionWorkspace = compiled.querySelector<HTMLSelectElement>('#field-entityKind');
    const permissionAction = compiled.querySelector<HTMLSelectElement>('#field-action');
    if (!permissionWorkspace || !permissionAction) {
      throw new Error('Permission editor fields are missing.');
    }
    permissionWorkspace.value = 'packages';
    permissionWorkspace.dispatchEvent(new Event('change', { bubbles: true }));
    permissionAction.value = 'Create';
    permissionAction.dispatchEvent(new Event('change', { bubbles: true }));
    compiled.querySelector<HTMLButtonElement>('button[type="submit"]')?.click();
    fixture.detectChanges();
    expect(compiled.querySelector('[role="alert"]')?.textContent)
      .toContain('A Create permission for Packages already exists.');
    expect(compiled.querySelector('#record-permission-057')).toBeNull();
    compiled.querySelector<HTMLButtonElement>(
      'app-record-editor button[type="button"]',
    )?.click();
    fixture.detectChanges();
    compiled.querySelector('app-record-editor dialog')?.dispatchEvent(new Event('animationend'));
    fixture.detectChanges();

    await router.navigateByUrl('/workspace/roles');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const permissionLink = compiled.querySelector<HTMLAnchorElement>(
      '#record-role-001 a[href="/workspace/permissions/permission-001"]',
    );
    expect(permissionLink?.textContent?.trim()).toBe('Create Employees');
    permissionLink?.dispatchEvent(new MouseEvent('mouseenter', { bubbles: true }));
    fixture.detectChanges();
    const permissionPreviewId = permissionLink?.getAttribute('aria-controls');
    const permissionPreview = permissionPreviewId
      ? compiled.querySelector<HTMLElement>(`#${permissionPreviewId}`)
      : null;
    expect(permissionPreview?.textContent).toContain('Workspace');
    expect(permissionPreview?.textContent).not.toContain('permission-001');
    expect(permissionPreview?.textContent).toContain('Create');

    Array.from(compiled.querySelectorAll('button')).find(
      (button) => button.textContent?.includes('Add Role'),
    )?.click();
    fixture.detectChanges();
    const roleName = compiled.querySelector<HTMLInputElement>('#field-roleName');
    const permissionSearch = compiled.querySelector<HTMLInputElement>(
      '#field-permissions-search',
    );
    if (!roleName || !permissionSearch) {
      throw new Error('Role editor fields are missing.');
    }
    roleName.value = 'Audit Reviewer';
    roleName.dispatchEvent(new Event('input', { bubbles: true }));
    permissionSearch.value = 'Create Packages';
    permissionSearch.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();
    const customPermissionCheckbox = compiled.querySelector<HTMLInputElement>(
      '[aria-label="Permissions options"] input[type="checkbox"]',
    );
    expect(customPermissionCheckbox?.parentElement?.textContent).toContain(
      'Create Packages',
    );
    customPermissionCheckbox?.click();
    compiled.querySelector<HTMLButtonElement>('button[type="submit"]')?.click();
    fixture.detectChanges();
    expect(compiled.querySelector('[role="alert"]')?.textContent)
      .toContain('Read permission is required for Packages');

    permissionSearch.value = 'Read Packages';
    permissionSearch.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();
    const readPackagesCheckbox = compiled.querySelector<HTMLInputElement>(
      '[aria-label="Permissions options"] input[type="checkbox"]',
    );
    expect(readPackagesCheckbox?.parentElement?.textContent).toContain('Read Packages');
    readPackagesCheckbox?.click();
    compiled.querySelector<HTMLButtonElement>('button[type="submit"]')?.click();
    fixture.detectChanges();
    compiled.querySelector('app-record-editor dialog')?.dispatchEvent(new Event('animationend'));
    fixture.detectChanges();

    const createdRole = compiled.querySelector('#record-role-007');
    expect(createdRole?.textContent).toContain('Audit Reviewer');
    expect(
      createdRole?.querySelector('a[href="/workspace/permissions/permission-049"]')
        ?.textContent?.trim(),
    ).toBe('Create Packages');
  });

  it('groups role preview permissions under one label and preserves nested links', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await TestBed.inject(Router).navigateByUrl('/workspace/employees');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    const roleLink = compiled.querySelector<HTMLAnchorElement>(
      '#record-employee-001 a[href="/workspace/roles/role-001"]',
    );
    expect(roleLink).not.toBeNull();
    roleLink?.dispatchEvent(new MouseEvent('mouseenter', { bubbles: true }));
    fixture.detectChanges();

    const previewId = roleLink?.getAttribute('aria-controls');
    const preview = previewId ? compiled.querySelector<HTMLElement>(`#${previewId}`) : null;
    const details = preview?.querySelector(':scope > dl');
    const formattedTimestamp = new Intl.DateTimeFormat(undefined, {
      dateStyle: 'medium', timeStyle: 'medium',
    }).format(new Date('2024-01-01T00:00:00.000Z'));
    for (const label of ['Created at', 'Updated at']) {
      const row = Array.from(details?.children ?? []).find(
        (child) => child.querySelector(':scope > dt')?.textContent?.trim() === label,
      );
      expect(row?.querySelector(':scope > dd')?.textContent?.trim()).toBe(formattedTimestamp);
    }
    const permissionGroups = Array.from(details?.children ?? []).filter(
      (row) => row.querySelector(':scope > dt')?.textContent?.trim() === 'Permissions',
    );
    expect(permissionGroups).toHaveLength(1);
    const permissionGroup = permissionGroups[0];
    expect(permissionGroup.querySelectorAll(':scope > dd')).toHaveLength(entityKinds.length * 4);
    const firstPermission = permissionGroup.querySelector<HTMLAnchorElement>(
      ':scope > dd > app-reference-link > div > a[href="/workspace/permissions/permission-001"]',
    );
    expect(firstPermission?.textContent?.trim()).toBe('Create Employees');
    expect(permissionGroup.querySelector(
      ':scope > dd > app-reference-link > div > a[href="/workspace/permissions/permission-002"]',
    )?.textContent?.trim()).toBe('Read Employees');
    expect(details?.querySelector(':scope > div > dt')?.textContent).not.toBe('ID');

    firstPermission?.dispatchEvent(new MouseEvent('mouseenter', { bubbles: true }));
    fixture.detectChanges();
    const nestedId = firstPermission?.getAttribute('aria-controls');
    const nestedPreview = nestedId ? compiled.querySelector<HTMLElement>(`#${nestedId}`) : null;
    expect(nestedPreview?.textContent).toContain('Workspace');
    expect(nestedPreview?.textContent).not.toContain('permission-001');
    const nestedDetails = nestedPreview?.querySelector(':scope > dl');
    for (const label of ['Created at', 'Updated at']) {
      const row = Array.from(nestedDetails?.children ?? []).find(
        (child) => child.querySelector(':scope > dt')?.textContent?.trim() === label,
      );
      expect(row?.querySelector(':scope > dd')?.textContent?.trim()).toBe(formattedTimestamp);
    }

    const descriptionId = roleLink?.getAttribute('aria-describedby');
    const description = descriptionId ? compiled.querySelector(`#${descriptionId}`)?.textContent : '';
    expect(description).toContain('Permissions: Create Employees, Read Employees');
    expect(description).toContain(`Created at: ${formattedTimestamp}`);
  });

  it('navigates from a transport driver link to that driver record', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/workspace/transports');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    const driverLink = compiled.querySelector(
      '#record-transport-002 a',
    ) as HTMLAnchorElement | null;
    expect(driverLink?.getAttribute('href')).toBe('/workspace/drivers/driver-002');

    driverLink?.click();
    await fixture.whenStable();
    fixture.detectChanges();

    const driverRow = compiled.querySelector('#record-driver-002');
    expect(router.url).toBe('/workspace/drivers/driver-002');
    expect(driverRow?.getAttribute('aria-current')).toBe('true');
  });

  it('combines text filter conditions and filters by date range', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/workspace/packages');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    compiled.querySelector<HTMLDetailsElement>('details summary')?.click();
    const set = (selector: string, value: string): void => {
      const control = compiled.querySelector<HTMLInputElement>(selector);
      if (!control) throw new Error(`Missing ${selector}`);
      control.value = value;
      control.dispatchEvent(new Event('input', { bubbles: true }));
      fixture.detectChanges();
    };
    const operatorLabels = Array.from(
      compiled.querySelectorAll('#filter-operator-packageLabel option'),
    ).map((option) => option.textContent?.trim());
    expect(operatorLabels).toEqual(['Contains', 'Equals', 'Starts with', 'Ends with']);

    set('#filter-value-packageLabel', '0060');
    compiled.querySelector<HTMLButtonElement>('button[aria-label="Add OR condition to Package label"]')?.click();
    fixture.detectChanges();
    set('#filter-value-packageLabel-1', '0061');
    expect(Array.from(compiled.querySelectorAll('tbody tr[id^="record-"]')).map((row) => row.id))
      .toEqual(['record-package-019', 'record-package-020']);

    compiled.querySelector<HTMLButtonElement>('button[aria-label="Remove Package label condition 2"]')?.click();
    fixture.detectChanges();
    expect(compiled.querySelectorAll('tbody tr[id^="record-"]')).toHaveLength(1);

    set('input[aria-label="Created at from"]', '2999-01-01');
    expect(compiled.querySelectorAll('tbody tr[id^="record-"]')).toHaveLength(0);
    set('input[aria-label="Created at from"]', '');
    expect(compiled.querySelectorAll('tbody tr[id^="record-"]')).toHaveLength(1);
  });

  it('filters and sorts records through the table controls', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/workspace/packages');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    compiled.querySelector<HTMLDetailsElement>('details summary')?.click();
    fixture.detectChanges();
    const packageFilter = compiled.querySelector(
      '#filter-value-packageLabel',
    ) as HTMLInputElement;
    packageFilter.value = '0060';
    packageFilter.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();

    expect(compiled.querySelectorAll('tbody tr')).toHaveLength(1);
    expect(compiled.querySelector('tbody tr')?.id).toBe('record-package-019');

    packageFilter.value = '';
    packageFilter.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();
    const itemFilter = compiled.querySelector(
      '#filter-options-search-itemId',
    ) as HTMLInputElement;
    itemFilter.value = 'Pre-roll - 1 g';
    itemFilter.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();
    const itemOption = Array.from(compiled.querySelectorAll<HTMLLabelElement>(
      '[aria-label="Item filter options"] label',
    )).find((label) => label.textContent?.includes('Pre-roll - 1 g'))
      ?.querySelector<HTMLInputElement>('input[type="checkbox"]');
    itemOption?.click();
    fixture.detectChanges();
    const itemRows = compiled.querySelectorAll('tbody tr[id^="record-"]');
    expect(itemRows.length).toBeGreaterThan(0);
    expect(
      Array.from(itemRows).every((row) =>
        row.querySelector('td:nth-child(3)')?.textContent?.includes('Pre-roll - 1 g'),
      ),
    ).toBe(true);

    compiled.querySelector<HTMLButtonElement>(
      'button[aria-label^="Clear Item filter"]',
    )?.click();
    fixture.detectChanges();

    const quantityMin = compiled.querySelector<HTMLInputElement>(
      'input[aria-label="Quantity minimum"]',
    );
    const quantityMax = compiled.querySelector<HTMLInputElement>(
      'input[aria-label="Quantity maximum"]',
    );
    if (quantityMin && quantityMax) {
      quantityMin.value = '200';
      quantityMin.dispatchEvent(new Event('input', { bubbles: true }));
      fixture.detectChanges();
      quantityMax.value = '250';
      quantityMax.dispatchEvent(new Event('input', { bubbles: true }));
      fixture.detectChanges();

      const quantityRows = compiled.querySelectorAll('tbody tr[id^="record-"]');
      expect(quantityRows.length).toBeGreaterThan(0);
      expect(
        Array.from(quantityRows).every((row) => {
          const quantity = Number(row.querySelector('td:nth-child(5)')?.textContent?.trim());
          return quantity >= 200 && quantity <= 250;
        }),
      ).toBe(true);

      quantityMin.value = '300';
      quantityMin.dispatchEvent(new Event('input', { bubbles: true }));
      fixture.detectChanges();
      expect(compiled.textContent).toContain('Minimum must not exceed maximum.');

      quantityMin.value = '';
      quantityMin.dispatchEvent(new Event('input', { bubbles: true }));
      fixture.detectChanges();
      quantityMax.value = '';
      quantityMax.dispatchEvent(new Event('input', { bubbles: true }));
      fixture.detectChanges();
    }

    compiled.querySelector('button[aria-label="Sort by Quantity, ascending"]')?.dispatchEvent(
      new Event('click', { bubbles: true }),
    );
    fixture.detectChanges();

    expect(compiled.querySelector('tbody tr')?.id).toBe('record-package-003');

    compiled.querySelector<HTMLButtonElement>(
      'button[aria-label="Sort by Quantity, descending"]',
    )?.click();
    fixture.detectChanges();
    expect(
      Number(compiled.querySelector('tbody tr td:nth-child(5)')?.textContent?.trim()),
    ).toBeGreaterThanOrEqual(320);
    expect(
      compiled.querySelector('th[aria-sort="descending"] button')?.getAttribute('aria-label'),
    ).toBe('Remove sorting by Quantity');

    compiled.querySelector<HTMLButtonElement>(
      'button[aria-label="Remove sorting by Quantity"]',
    )?.click();
    fixture.detectChanges();
    expect(compiled.querySelector('tbody tr')?.id).toBe('record-package-001');
    expect(compiled.querySelector('th:nth-child(2)[aria-sort="none"] button')?.getAttribute('aria-label'))
      .toBe('Sort by Package label, ascending');
  });

  it('shows and validates hybrid strain percentages', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/workspace/strains');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    const addButton = Array.from(compiled.querySelectorAll('button')).find(
      (button) => button.textContent?.includes('Add Strain'),
    );
    addButton?.click();
    fixture.detectChanges();

    const species = compiled.querySelector<HTMLSelectElement>('#field-species');
    expect(species?.tagName).toBe('SELECT');
    expect(Array.from(species?.options ?? []).map((option) => option.value)).toEqual([
      '',
      'Sativa',
      'Indica',
      'Hybrid',
    ]);
    if (!species) {
      return;
    }

    species.value = 'Hybrid';
    species.dispatchEvent(new Event('change', { bubbles: true }));
    fixture.detectChanges();

    const sativa = compiled.querySelector<HTMLInputElement>('#field-sativaPercentage');
    const indica = compiled.querySelector<HTMLInputElement>('#field-indicaPercentage');
    expect(sativa?.required).toBe(true);
    expect(indica?.required).toBe(true);
    expect(sativa?.min).toBe('0');
    expect(sativa?.max).toBe('100');

    const strainName = compiled.querySelector<HTMLInputElement>('#field-strainName');
    if (strainName) {
      strainName.value = 'Demo Hybrid';
      strainName.dispatchEvent(new Event('input', { bubbles: true }));
    }
    compiled.querySelector<HTMLButtonElement>('button[type="submit"]')?.click();
    fixture.detectChanges();
    expect(compiled.textContent).toContain('Sativa % is required.');
    expect(compiled.textContent).toContain('Indica % is required.');

    if (!sativa || !indica) {
      return;
    }
    sativa.value = '70';
    sativa.dispatchEvent(new Event('input', { bubbles: true }));
    indica.value = '40';
    indica.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();
    expect(compiled.textContent).toContain('Sativa and Indica percentages must add up to 100%.');

    sativa.value = '-1';
    sativa.dispatchEvent(new Event('input', { bubbles: true }));
    indica.value = '101';
    indica.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();
    expect(compiled.textContent).toContain('Each percentage must be between 0 and 100.');

    sativa.value = '100';
    sativa.dispatchEvent(new Event('input', { bubbles: true }));
    indica.value = '0';
    indica.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();
    expect(compiled.textContent).toContain(
      'Sativa is 100%; select Sativa in the Species dropdown instead of Hybrid.',
    );

    sativa.value = '0';
    sativa.dispatchEvent(new Event('input', { bubbles: true }));
    indica.value = '100';
    indica.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();
    expect(compiled.textContent).toContain(
      'Indica is 100%; select Indica in the Species dropdown instead of Hybrid.',
    );

    sativa.value = '60';
    sativa.dispatchEvent(new Event('input', { bubbles: true }));
    indica.value = '40';
    indica.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();
    expect(compiled.textContent).not.toContain('Each percentage must be between 0 and 100.');
    expect(compiled.textContent).not.toContain('Sativa and Indica percentages must add up to 100%.');

    species.value = 'Sativa';
    species.dispatchEvent(new Event('change', { bubbles: true }));
    fixture.detectChanges();
    expect(compiled.querySelector('#field-sativaPercentage')).toBeNull();
    expect(compiled.querySelector('#field-indicaPercentage')).toBeNull();
  });

  it('links Tag assignments to their Package or Plant records', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/workspace/tags');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(
      compiled.querySelector('#record-tag-001 a[href="/workspace/packages/package-001"]'),
    ).not.toBeNull();
    expect(
      compiled.querySelector('#record-tag-002 a[href="/workspace/plants/plant-001"]'),
    ).not.toBeNull();
  });

  it('filters the Tag record selector and requires a record for the selected type', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/workspace/tags');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    const addButton = Array.from(compiled.querySelectorAll('button')).find(
      (button) => button.textContent?.includes('Add Tag'),
    );
    addButton?.click();
    fixture.detectChanges();

    const assignedTo = compiled.querySelector<HTMLSelectElement>('#field-assignedEntity');
    const assignedRecord = compiled.querySelector<HTMLSelectElement>('#field-assignedId');
    expect(assignedTo).not.toBeNull();
    expect(assignedRecord).not.toBeNull();

    if (!assignedTo || !assignedRecord) {
      return;
    }

    assignedTo.value = 'Plant';
    assignedTo.dispatchEvent(new Event('change', { bubbles: true }));
    fixture.detectChanges();

    expect(compiled.querySelector('label[for="field-assignedId"]')?.textContent).toContain('Plant ID');
    expect(Array.from(assignedRecord.options).some((option) => option.value === 'plant-001')).toBe(false);
    expect(Array.from(assignedRecord.options).some((option) => option.value === 'plant-002')).toBe(true);
    expect(Array.from(assignedRecord.options).some((option) => option.value === 'package-001')).toBe(false);

    assignedRecord.value = 'plant-002';
    assignedRecord.dispatchEvent(new Event('change', { bubbles: true }));
    assignedTo.value = 'Package';
    assignedTo.dispatchEvent(new Event('change', { bubbles: true }));
    fixture.detectChanges();

    expect(assignedRecord.value).toBe('');
    expect(compiled.querySelector('label[for="field-assignedId"]')?.textContent).toContain('Package ID');
    expect(Array.from(assignedRecord.options).some((option) => option.value === 'package-001')).toBe(false);
    expect(Array.from(assignedRecord.options).some((option) => option.value === 'package-002')).toBe(true);

    const tagId = compiled.querySelector<HTMLInputElement>('#field-tagId');
    expect(tagId?.readOnly).toBe(true);
    expect(compiled.textContent).toContain('A demo tag number is generated');
    compiled.querySelector<HTMLButtonElement>('button[type="submit"]')?.click();
    fixture.detectChanges();

    expect(compiled.textContent).toContain('Package ID is required.');
  });

  it('creates a tag with an automatically assigned demo number', async () => {
    const repository = TestBed.inject(MASTER_DATA_REPOSITORY);
    const previous = repository.list('tags').at(-1);
    if (!previous) throw new Error('Seeded tags are missing.');
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await TestBed.inject(Router).navigateByUrl('/workspace/tags');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    const pageSize = compiled.querySelector<HTMLSelectElement>('select[aria-label="Rows per page"]');
    if (!pageSize) throw new Error('Rows per page control is missing.');
    pageSize.value = 'all';
    pageSize.dispatchEvent(new Event('change', { bubbles: true }));
    fixture.detectChanges();
    Array.from(compiled.querySelectorAll('button'))
      .find((button) => button.textContent?.includes('Add Tag'))?.click();
    fixture.detectChanges();
    const tagId = compiled.querySelector<HTMLInputElement>('#field-tagId');
    expect(tagId?.readOnly).toBe(true);
    expect(tagId?.value).toBe('');
    compiled.querySelector<HTMLButtonElement>('app-record-editor button[type="submit"]')?.click();
    fixture.detectChanges();
    const dialog = compiled.querySelector<HTMLDialogElement>('app-record-editor dialog');
    if (!dialog) throw new Error('Tag editor is missing.');
    dialog.dispatchEvent(new Event('animationend'));
    fixture.detectChanges();

    const created = repository.list('tags').at(-1);
    expect(BigInt(String(created?.fields['tagId'])))
      .toBe(BigInt(String(previous.fields['tagId'])) + 1n);
    expect(compiled.textContent).toContain(String(created?.fields['tagId']));
  });

  it('shows referencing transports and blocks deletion of a referenced vehicle', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/workspace/vehicles');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(
      Array.from(compiled.querySelectorAll('thead th')).map((header) =>
        header.querySelector('button span')?.textContent?.trim(),
      ).filter(Boolean),
    ).toEqual(['Make', 'Model', 'Description', 'License plate', 'VIN', 'Status', 'Created at', 'Updated at']);
    const vehicleCells = Array.from(
      compiled.querySelectorAll('#record-vehicle-001 td'),
    ).map((cell) => cell.textContent?.trim());
    expect(vehicleCells?.slice(1, 7)).toEqual([
      'Ford',
      'Transit 250',
      'Cargo van',
      'NJ T82-KLM',
      'DEMO-VIN-0001',
      'Active',
    ]);

    compiled.querySelector<HTMLButtonElement>(
      'button[aria-label="Delete Ford Transit 250"]',
    )?.click();
    fixture.detectChanges();

    const confirmation = compiled.querySelector('[aria-label="Confirm record deletion"]');
    expect(confirmation?.textContent).toContain('referenced by');
    expect(confirmation?.textContent).toContain('TR-2026-001');
    expect(confirmation?.textContent).toContain('TR-2026-002');
    expect(
      confirmation?.querySelector<HTMLButtonElement>('button[disabled]')?.textContent,
    ).toContain('Resolve references first');
    const referencedTransport = confirmation?.querySelector<HTMLAnchorElement>(
      'a[aria-haspopup="dialog"][href="/workspace/transports/transport-001"]',
    );
    expect(referencedTransport).not.toBeNull();
    referencedTransport?.dispatchEvent(new MouseEvent('mouseenter', { bubbles: true }));
    fixture.detectChanges();
    const transportPreview = confirmation?.querySelector<HTMLElement>('[role="dialog"]');
    expect(transportPreview?.textContent).toContain('Referenced record');
    expect(transportPreview?.textContent).toContain('TR-2026-001');
    const driverReference = transportPreview?.querySelector<HTMLAnchorElement>(
      'a[aria-haspopup="dialog"][href="/workspace/drivers/driver-001"]',
    );
    const vehicleReference = transportPreview?.querySelector<HTMLAnchorElement>(
      'a[aria-haspopup="dialog"][href="/workspace/vehicles/vehicle-001"]',
    );
    expect(driverReference?.textContent?.trim()).toBe('Jordan Lee');
    expect(vehicleReference?.textContent?.trim()).toBe('Ford Transit 250 (NJ T82-KLM)');

    driverReference?.dispatchEvent(new MouseEvent('mouseenter', { bubbles: true }));
    fixture.detectChanges();
    const driverPreviewId = driverReference?.getAttribute('aria-controls');
    const driverPreview = driverPreviewId
      ? compiled.querySelector<HTMLElement>(`#${driverPreviewId}`)
      : null;
    expect(driverPreview?.textContent).toContain('Driver license number');
    expect(driverPreview?.textContent).toContain('NJ-D-204815');

    vehicleReference?.dispatchEvent(new MouseEvent('mouseenter', { bubbles: true }));
    fixture.detectChanges();
    const vehiclePreviewId = vehicleReference?.getAttribute('aria-controls');
    const vehiclePreview = vehiclePreviewId
      ? compiled.querySelector<HTMLElement>(`#${vehiclePreviewId}`)
      : null;
    expect(vehiclePreview?.classList.contains('hidden')).toBe(false);
    expect(vehiclePreview?.textContent).toContain('NJ T82-KLM');
    expect(compiled.querySelectorAll('tbody tr')).toHaveLength(10);
  });

  it('shows the vehicle license plate in the Add Transport selector', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/workspace/transports');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(
      compiled.querySelector('#record-transport-001 a[href="/workspace/vehicles/vehicle-001"]')?.textContent?.trim(),
    ).toBe('Ford Transit 250 (NJ T82-KLM)');
    expect(
      compiled.querySelector('#record-transport-001 a[href="/workspace/addresses/address-001"]')?.textContent?.trim(),
    ).toBe('Garden State Cultivation');

    const addButton = Array.from(compiled.querySelectorAll('button')).find(
      (button) => button.textContent?.includes('Add Transport'),
    );
    addButton?.click();
    fixture.detectChanges();

    const vehicleOption = compiled.querySelector<HTMLOptionElement>(
      '#field-vehicleId option[value="vehicle-001"]',
    );
    expect(vehicleOption?.textContent?.trim()).toBe('Ford Transit 250 (NJ T82-KLM)');
    const address = compiled.querySelector<HTMLSelectElement>('#field-addressId');
    expect(address?.required).toBe(true);
    expect(address?.querySelector('option[value="address-001"]')?.textContent?.trim())
      .toBe('Garden State Cultivation');

    const number = compiled.querySelector<HTMLInputElement>('#field-transportNumber');
    const driver = compiled.querySelector<HTMLSelectElement>('#field-driverId');
    const vehicle = compiled.querySelector<HTMLSelectElement>('#field-vehicleId');
    if (!number || !driver || !vehicle || !address) throw new Error('Transport editor fields are missing.');
    number.value = 'TR-ADDRESS-TEST';
    number.dispatchEvent(new Event('input', { bubbles: true }));
    for (const [select, value] of [[driver, 'driver-001'], [vehicle, 'vehicle-001'], [address, 'address-002']] as const) {
      select.value = value;
      select.dispatchEvent(new Event('change', { bubbles: true }));
    }
    fixture.detectChanges();
    compiled.querySelector<HTMLButtonElement>('app-record-editor button[type="submit"]')?.click();
    fixture.detectChanges();
    const dialog = compiled.querySelector<HTMLDialogElement>('app-record-editor dialog');
    if (!dialog) throw new Error('Transport editor is missing.');
    dialog.dispatchEvent(new Event('animationend'));
    fixture.detectChanges();
    const created = TestBed.inject(MASTER_DATA_REPOSITORY).list('transports')
      .find((record) => record.fields['transportNumber'] === 'TR-ADDRESS-TEST');
    expect(created?.fields['addressId']).toBe('address-002');
  });

  it('links Items to categories and blocks deleting a referenced category', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/workspace/items');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    const categoryLink = compiled.querySelector<HTMLAnchorElement>(
      '#record-item-001 a[href="/workspace/categories/category-001"]',
    );
    expect(categoryLink?.textContent?.trim()).toBe('Usable cannabis');
    expect(categoryLink?.getAttribute('aria-describedby')).toBe(
      'reference-preview-item-001-categoryId',
    );
    categoryLink?.dispatchEvent(new MouseEvent('mouseenter', { bubbles: true }));
    fixture.detectChanges();
    const categoryPopover = compiled.querySelector<HTMLElement>('[role="dialog"]');
    expect(categoryLink?.hasAttribute('title')).toBe(false);
    expect(categoryPopover?.getAttribute('popover')).toBe('manual');
    expect(categoryPopover?.className).toContain('position-area:block-end_span-inline-start');
    expect(categoryPopover?.className).toContain('transition-discrete');
    expect(categoryPopover?.className).toContain('rounded-xl');
    expect(categoryPopover?.textContent).toContain('Referenced record');
    expect(categoryPopover?.textContent).toContain('Description');
    expect(categoryPopover?.textContent).toContain('Finished and packaged cannabis products.');
    const viewRecordLink = categoryPopover?.querySelector<HTMLAnchorElement>(
      'a[href="/workspace/categories/category-001"]',
    );
    expect(viewRecordLink?.textContent?.trim()).toBe('View record');

    categoryLink?.parentElement?.dispatchEvent(new MouseEvent('mouseleave'));
    categoryPopover?.dispatchEvent(new MouseEvent('mouseenter'));
    await new Promise((resolve) => setTimeout(resolve, 150));
    fixture.detectChanges();
    expect(categoryPopover?.classList.contains('hidden')).toBe(false);

    categoryLink?.focus();
    fixture.detectChanges();
    categoryLink?.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
    );
    fixture.detectChanges();
    expect(categoryPopover?.classList.contains('hidden')).toBe(true);

    const addItemButton = Array.from(compiled.querySelectorAll('button')).find(
      (button) => button.textContent?.includes('Add Item'),
    );
    addItemButton?.click();
    fixture.detectChanges();
    expect(
      compiled.querySelector('#field-categoryId option[value="category-001"]')?.textContent?.trim(),
    ).toBe('Usable cannabis');

    await router.navigateByUrl('/workspace/categories');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    compiled.querySelector<HTMLButtonElement>(
      'button[aria-label="Delete Usable cannabis"]',
    )?.click();
    fixture.detectChanges();

    const confirmation = compiled.querySelector('[aria-label="Confirm record deletion"]');
    expect(confirmation?.textContent).toContain('Item');
    expect(
      confirmation?.querySelector('a[href="/workspace/items/item-001"]'),
    ).not.toBeNull();
    expect(
      confirmation?.querySelector<HTMLButtonElement>('button[disabled]')?.textContent,
    ).toContain('Resolve references first');
  });

  it('opens the mobile navigation drawer and closes it with Escape', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    const menuButton = compiled.querySelector(
      'button[aria-controls="main-navigation"]',
    ) as HTMLButtonElement;
    const sidebar = compiled.querySelector('#main-navigation');

    expect(menuButton.getAttribute('aria-expanded')).toBe('false');
    menuButton.click();
    fixture.detectChanges();

    expect(menuButton.getAttribute('aria-expanded')).toBe('true');
    expect(sidebar?.className).toContain('max-[760px]:translate-x-0');
    expect(sidebar?.className).toContain('transition-[translate,opacity,visibility,width]');
    expect(compiled.querySelector('button.fixed.inset-0')).not.toBeNull();

    menuButton.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    fixture.detectChanges();

    expect(menuButton.getAttribute('aria-expanded')).toBe('false');
    expect(sidebar?.className).toContain('max-[760px]:-translate-x-full');
  });

  it('toggles the transportation submenu and removes closed links from focus order', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const button = fixture.nativeElement.querySelector(
      '[aria-controls="transportation-submenu"]',
    ) as HTMLButtonElement;
    const submenu = fixture.nativeElement.querySelector(
      '#transportation-submenu',
    ) as HTMLDivElement;

    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(submenu.hasAttribute('inert')).toBe(true);

    button.click();
    fixture.detectChanges();

    expect(button.getAttribute('aria-expanded')).toBe('true');
    expect(submenu.hasAttribute('inert')).toBe(false);

    button.click();
    fixture.detectChanges();

    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(submenu.getAttribute('aria-hidden')).toBe('true');
    expect(submenu.hasAttribute('inert')).toBe(true);
    expect(submenu.classList.contains('grid-rows-[0fr]')).toBe(true);
  });
});
