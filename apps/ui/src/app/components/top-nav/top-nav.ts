import { Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { TranslocoModule } from '@jsverse/transloco';
import { UserMenuComponent } from '../../auth/components/user-menu/user-menu.component';
import { ButtonComponent } from '../shared';

@Component({
  selector: 'app-top-nav',
  standalone: true,
  imports: [ButtonComponent, RouterLink, TranslocoModule, UserMenuComponent],
  templateUrl: './top-nav.html',
})
export class TopNavComponent {
  private router = inject(Router);

  protected readonly dialogs = [
    { route: 'secrets', icon: 'Lock', label: 'secrets.title' },
    { route: 'variables-modal', icon: 'Variable', label: 'variables.title' },
  ];

  protected open(route: string): void {
    this.router.navigate([{ outlets: { modal: [route] } }], {
      queryParamsHandling: 'preserve',
    });
  }
}
