import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { App } from './app';
import { AuthService } from './auth/auth.service';
import { entityDefinitions, entityKinds } from './domain/master-data';
import { setupAppTest } from './testing/app-test-setup';

describe('App routes', () => {
  setupAppTest();

  it('updates the document title for each workspace and record route', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const router = TestBed.inject(Router);

    await router.navigateByUrl('/');
    expect(document.title).toBe('Overview | CREST');

    for (const entity of entityKinds) {
      await router.navigateByUrl(`/workspace/${entity}`);
      expect(document.title).toBe(`${entityDefinitions[entity].label} | CREST`);

      await router.navigateByUrl(`/workspace/${entity}/record-0001`);
      expect(document.title).toBe(`${entityDefinitions[entity].label} | CREST`);
    }

    await router.navigateByUrl('/workspace/employees');
    await router.navigateByUrl('/workspace/roles');
    expect(document.title).toBe('Roles | CREST');
    await router.navigateByUrl('/workspace/employees/record-0001');
    await router.navigateByUrl('/workspace/roles/record-0001');
    expect(document.title).toBe('Roles | CREST');

    await router.navigateByUrl('/workspace/not-an-entity');
    expect(document.title).toBe('Master data | CREST');

    TestBed.inject(AuthService).logout();
    await router.navigateByUrl('/login');
    expect(document.title).toBe('Employee sign in | CREST');
  });
});
