import { inject } from '@angular/core';
import { ActivatedRouteSnapshot, Route, Router } from '@angular/router';
import { authGuard, guestGuard, setupGuard } from './auth';

const loadLogin = () =>
  import('./auth/pages/login/login.component').then((m) => m.LoginComponent);
const loadRegister = () =>
  import('./auth/pages/register/register.component').then(
    (m) => m.RegisterComponent,
  );
const loadSetup = () =>
  import('./auth/pages/setup/setup.component').then((m) => m.SetupComponent);
const loadMfa = () =>
  import('./auth/pages/mfa/mfa.component').then((m) => m.MfaComponent);
const loadOidcCallback = () =>
  import('./auth/pages/oidc-callback/oidc-callback.component').then(
    (m) => m.OidcCallbackComponent,
  );

const loadDashboard = () =>
  import('./pages/dashboard/dashboard').then((m) => m.DashboardComponent);
const loadVariablesManager = () =>
  import('./components/variables-manager/variables-manager.component').then(
    (m) => m.VariablesManagerComponent,
  );
const loadSecretsManager = () =>
  import('./components/secrets-manager/secrets-manager').then(
    (m) => m.SecretsManagerComponent,
  );

// Modal components for auxiliary routes
const loadRunDialog = () =>
  import('./components/run-dialog/run-dialog').then(
    (m) => m.RunDialogComponent,
  );
const loadApiDocsModal = () =>
  import('./components/api-docs-modal/api-docs-modal').then(
    (m) => m.ApiDocsModalComponent,
  );
const loadSettingsModal = () =>
  import('./components/settings-modal/settings-modal').then(
    (m) => m.SettingsModalComponent,
  );
const loadScheduleModal = () =>
  import('./components/schedule-modal/schedule-modal').then(
    (m) => m.ScheduleModalComponent,
  );
const loadStatusModal = () =>
  import('./components/status-modal/status-modal').then(
    (m) => m.StatusModalComponent,
  );
const loadChangelogModal = () =>
  import('./components/changelog-modal/changelog-modal').then(
    (m) => m.ChangelogModalComponent,
  );

/** Guard statt redirectTo: nach redirectTo bliebe die Seite hinter dem Dialog leer */
const opens = (url: (route: ActivatedRouteSnapshot) => string) => ({
  canActivate: [
    (route: ActivatedRouteSnapshot) => inject(Router).parseUrl(url(route)),
  ],
  children: [],
});

export const appRoutes: Route[] = [
  // Auth Routes (public)
  {
    path: 'login',
    loadComponent: loadLogin,
    canActivate: [guestGuard],
  },
  {
    path: 'register',
    loadComponent: loadRegister,
    canActivate: [guestGuard],
  },
  {
    path: 'setup',
    loadComponent: loadSetup,
    canActivate: [setupGuard],
  },
  {
    path: 'mfa',
    loadComponent: loadMfa,
    canActivate: [guestGuard],
  },
  {
    // NOTE: Must not start with '/api' because the dev proxy forwards '/api' to the API.
    path: 'oidc/callback',
    loadComponent: loadOidcCallback,
    // Public route - no guard needed
  },

  // Protected Routes
  {
    path: '',
    loadComponent: loadDashboard,
    canActivate: [authGuard],
  },
  {
    path: 'jobs/:jobId',
    redirectTo: 'jobs/:jobId/history',
    pathMatch: 'full',
  },
  {
    path: 'jobs/:jobId/:tab',
    loadComponent: loadDashboard,
    canActivate: [authGuard],
  },

  // Old addresses of pages that are dialogs now
  { path: 'variables', ...opens(() => '/(modal:variables-modal)') },
  { path: 'settings/secrets', ...opens(() => '/(modal:secrets)') },
  {
    path: 'settings/:tab',
    ...opens(
      ({ params }) =>
        `/(modal:settings-modal)?settings=${encodeURIComponent(params['tab'])}`,
    ),
  },
  { path: 'settings', ...opens(() => '/(modal:settings-modal)') },

  // Modal Routes (Auxiliary/Named Outlet)
  {
    path: 'variables-modal',
    outlet: 'modal',
    loadComponent: loadVariablesManager,
    canActivate: [authGuard],
  },
  {
    path: 'secrets',
    outlet: 'modal',
    loadComponent: loadSecretsManager,
    canActivate: [authGuard],
  },
  {
    path: 'secrets/create/:secretName',
    outlet: 'modal',
    loadComponent: loadSecretsManager,
    canActivate: [authGuard],
  },
  {
    path: 'run/:workflowId',
    outlet: 'modal',
    loadComponent: loadRunDialog,
    canActivate: [authGuard],
  },
  {
    path: 'api-docs',
    outlet: 'modal',
    loadComponent: loadApiDocsModal,
    canActivate: [authGuard],
  },
  {
    path: 'settings-modal',
    outlet: 'modal',
    loadComponent: loadSettingsModal,
    canActivate: [authGuard],
  },
  {
    path: 'schedule/:scrapeId',
    outlet: 'modal',
    loadComponent: loadScheduleModal,
    canActivate: [authGuard],
  },
  {
    path: 'status',
    outlet: 'modal',
    loadComponent: loadStatusModal,
    canActivate: [authGuard],
  },
  {
    path: 'changelog',
    outlet: 'modal',
    loadComponent: loadChangelogModal,
    canActivate: [authGuard],
  },

  // Fallback
  { path: '**', redirectTo: '' },
];
