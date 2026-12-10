import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, withInMemoryScrolling } from '@angular/router';
import { LocalStorageMasterDataStore } from './data/local-storage-master-data.store';
import { MASTER_DATA_REPOSITORY } from './data/master-data.store';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, withInMemoryScrolling()),
    { provide: MASTER_DATA_REPOSITORY, useClass: LocalStorageMasterDataStore },
  ]
};
