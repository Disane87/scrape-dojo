import { inject } from '@angular/core';
import {
  ActivatedRouteSnapshot,
  CanDeactivateFn,
  Route,
  Router,
} from '@angular/router';
import { authGuard, guestGuard, setupGuard } from './auth';
import type { WorkflowPage } from './pages/workflow/workflow.page';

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

const loadShell = () => import('./layout/shell').then((m) => m.ShellComponent);
const loadWorkflow = () =>
  import('./pages/workflow/workflow.page').then((m) => m.WorkflowPage);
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
const loadNewWorkflow = () =>
  import('./components/new-workflow/new-workflow').then(
    (m) => m.NewWorkflowComponent,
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
    loadComponent: loadShell,
    canActivate: [authGuard],
    children: [
      {
        path: '',
        pathMatch: 'full',
        loadComponent: () =>
          import('./pages/workflows/workflows.page').then(
            (m) => m.WorkflowsPage,
          ),
      },
      {
        path: 'runs',
        loadComponent: () =>
          import('./pages/runs/runs.page').then((m) => m.RunsPage),
      },
      { path: 'secrets', loadComponent: loadSecretsManager },
      {
        path: 'variables',
        loadComponent: () =>
          import('./pages/variables/variables.page').then(
            (m) => m.VariablesPage,
          ),
      },
      {
        path: 'connect',
        loadComponent: () =>
          import('./pages/connect/connect.page').then((m) => m.ConnectPage),
      },
      {
        path: 'logs',
        loadComponent: () =>
          import('./pages/logs/logs.page').then((m) => m.LogsPage),
      },
      {
        path: 'jobs/:jobId',
        redirectTo: 'jobs/:jobId/editor',
        pathMatch: 'full',
      },
      // Old names of the tabs
      { path: 'jobs/:jobId/history', redirectTo: 'jobs/:jobId/runs' },
      { path: 'jobs/:jobId/output', redirectTo: 'jobs/:jobId/runs' },
      { path: 'jobs/:jobId/visual', redirectTo: 'jobs/:jobId/editor' },
      { path: 'jobs/:jobId/definition', redirectTo: 'jobs/:jobId/code' },
      {
        path: 'jobs/:jobId/:tab',
        loadComponent: loadWorkflow,
        canDeactivate: [
          // Lazy, sonst käme die ganze Seite ins Startpaket
          (...args: Parameters<CanDeactivateFn<WorkflowPage>>) =>
            import('./pages/workflow/workflow.page').then((m) =>
              m.keepsChanges(...args),
            ),
        ],
      },
    ],
  },

  // Old addresses
  { path: 'settings/secrets', redirectTo: 'secrets' },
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
    path: 'new',
    outlet: 'modal',
    loadComponent: loadNewWorkflow,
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
