import { Component, ElementRef, HostListener, signal } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter } from 'rxjs';
import { OrderService } from '../order.service';
import { AuthService } from '../auth.service';
import { FavoriteService } from '../favorite.service';

@Component({
  selector: 'app-site-header',
  templateUrl: './site-header.component.html',
  styleUrls: ['./site-header.component.css']
})
export class SiteHeaderComponent {
  menuOpen = signal(false);
  userMenuOpen = signal(false);

  constructor(
    public orderService: OrderService,
    public authService: AuthService,
    public favorites: FavoriteService,
    private router: Router,
    private host: ElementRef<HTMLElement>
  ) {
    // Ferme les menus à chaque changement de page.
    this.router.events.pipe(filter(e => e instanceof NavigationEnd), takeUntilDestroyed())
      .subscribe(() => { this.menuOpen.set(false); this.userMenuOpen.set(false); });
  }

  initials(): string {
    const u = this.authService.currentUser();
    return u ? `${u.prenom.charAt(0)}${u.nom.charAt(0)}`.toUpperCase() : '';
  }

  logout(): void {
    this.authService.logout();
    this.router.navigate(['/home-page']);
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: Event): void {
    if (!this.host.nativeElement.contains(event.target as Node)) this.userMenuOpen.set(false);
  }

  @HostListener('document:keydown.escape')
  onEscape(): void { this.menuOpen.set(false); this.userMenuOpen.set(false); }
}
