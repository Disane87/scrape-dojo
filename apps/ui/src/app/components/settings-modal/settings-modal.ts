import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { TranslocoModule } from '@jsverse/transloco';
import { DeviceSettingsComponent } from '../../settings/pages/device-settings.component';
import { ProfileSettingsComponent } from '../../settings/pages/profile-settings.component';
import { SecuritySettingsComponent } from '../../settings/pages/security-settings.component';
import { ModalComponent, TabComponent, TabsComponent } from '../shared';

@Component({
  selector: 'app-settings-modal',
  standalone: true,
  imports: [
    DeviceSettingsComponent,
    ModalComponent,
    ProfileSettingsComponent,
    SecuritySettingsComponent,
    TabComponent,
    TabsComponent,
    TranslocoModule,
  ],
  template: `
    <app-modal
      size="lg"
      icon="Settings"
      [isOpen]="true"
      [title]="'settings.title' | transloco"
      [showFooter]="false"
      (closed)="close()"
    >
      <app-tabs
        [activeTab]="activeTab()"
        (activeTabChange)="activeTab.set($event)"
      >
        <app-tab
          id="profile"
          icon="User"
          [label]="'settings.profile.title' | transloco"
          ><app-profile-settings class="block pt-4"
        /></app-tab>
        <app-tab
          id="security"
          icon="ShieldCheck"
          [label]="'settings.security.title' | transloco"
          ><app-security-settings class="block pt-4"
        /></app-tab>
        <app-tab
          id="devices"
          icon="MonitorSmartphone"
          [label]="'settings.devices.title' | transloco"
          ><app-device-settings class="block pt-4"
        /></app-tab>
      </app-tabs>
    </app-modal>
  `,
})
export class SettingsModalComponent {
  private router = inject(Router);

  activeTab = signal(
    inject(ActivatedRoute).snapshot.queryParams['settings'] ?? 'profile',
  );

  close(): void {
    this.router.navigate([{ outlets: { modal: null } }], {
      queryParams: { settings: null },
      queryParamsHandling: 'merge',
    });
  }
}
