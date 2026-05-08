import { APP_INITIALIZER, ApplicationConfig, isDevMode, provideZoneChangeDetection } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { initializeApp, provideFirebaseApp } from '@angular/fire/app';
import { getFirestore, provideFirestore } from '@angular/fire/firestore';
import { getAuth, provideAuth } from '@angular/fire/auth';
import { provideHttpClient } from '@angular/common/http';
import { provideEnvironmentNgxMask } from 'ngx-mask';
import { routes } from './app.routes';
import { connectFunctionsEmulator, getFunctions, provideFunctions } from '@angular/fire/functions';
import { getStorage, provideStorage } from '@angular/fire/storage';
import { getAnalytics, provideAnalytics } from '@angular/fire/analytics';
import { AuthService } from '@app/core';

export const firebaseConfig = {
  apiKey: 'AIzaSyD9flWip1oZyLO3STjrPbLoC3dwJRUa9Bc',
  authDomain: 'ai-builder-2026-startup-state.firebaseapp.com',
  projectId: 'ai-builder-2026-startup-state',
  storageBucket: 'ai-builder-2026-startup-state.firebasestorage.app',
  messagingSenderId: '657194872454',
  appId: '1:657194872454:web:6dbec1c88a0a29ec4ceb07',
  measurementId: 'G-TYH6NBQS14'
};

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(routes),
    provideAnimationsAsync(),
    provideFirebaseApp(() => initializeApp(firebaseConfig)),
    provideFirestore(() => getFirestore()),
    provideAuth(() => getAuth()),
    provideStorage(() => getStorage()),
    provideHttpClient(),
    provideEnvironmentNgxMask(),
    provideAnalytics(() => getAnalytics()),
    provideFunctions(() => {
      const functions = getFunctions();

      if (isDevMode()) {
        connectFunctionsEmulator(functions, 'localhost', 5001);
        console.log('✅ Connected to Functions emulator');
      }

      return functions;
    }),
    {
      provide: APP_INITIALIZER,
      useFactory: (authService: AuthService) => () => authService.initializeAnonymousAuth(),
      deps: [AuthService],
      multi: true
    }
  ]
};
