import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, withInMemoryScrolling } from '@angular/router';
import { provideIcons } from '@ng-icons/core';
import { appIcons } from './app.icons';
import { LocalStorageMasterDataStore } from './core/services/local-storage-master-data-store/local-storage-master-data.store';
import { MASTER_DATA_REPOSITORY } from './core/services/master-data-store/master-data.store';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(
      routes,
      withInMemoryScrolling({
        scrollPositionRestoration: 'top',
        anchorScrolling: 'enabled',
      }),
    ),
    provideIcons(appIcons),
    { provide: MASTER_DATA_REPOSITORY, useClass: LocalStorageMasterDataStore },
  ],
};
