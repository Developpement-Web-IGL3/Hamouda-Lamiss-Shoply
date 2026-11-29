import { Component, computed } from '@angular/core';
import { AuthService } from '../auth.service';
import { FavoriteService } from '../favorite.service';
import { OrdersHistoryService } from '../orders-history.service';
import { ToastService } from '../toast.service';

@Component({ selector: 'app-profile', templateUrl: './profile.component.html', styleUrls: ['./profile.component.css'] })
export class ProfileComponent {
  readonly user = this.auth.currentUser;
  readonly orderCount = computed(() => this.history.ordersFor(this.user()).length);

  prenom = '';
  nom = '';
  age: number | null = null;
  telephone = '';

  oldPassword = '';
  newPassword = '';
  passwordMessage = '';
  passwordOk = false;

  constructor(public auth: AuthService, public favorites: FavoriteService, private history: OrdersHistoryService, private toast: ToastService) {
    this.history.load();
    const u = this.user();
    if (u) { this.prenom = u.prenom; this.nom = u.nom; this.age = u.age ?? null; this.telephone = u.telephone ? String(u.telephone) : ''; }
  }

  initials(): string {
    const u = this.user();
    return u ? `${u.prenom.charAt(0)}${u.nom.charAt(0)}`.toUpperCase() : '';
  }

  async saveProfile(): Promise<void> {
    const result = await this.auth.updateProfile({
      prenom: this.prenom.trim(), nom: this.nom.trim(), age: this.age,
      telephone: this.telephone ? Number(this.telephone) : null
    });
    this.toast.show(result.message, result.success ? 'success' : 'error');
  }

  async changePassword(): Promise<void> {
    const result = await this.auth.changePassword(this.oldPassword, this.newPassword);
    this.passwordMessage = result.message;
    this.passwordOk = result.success;
    if (result.success) { this.oldPassword = ''; this.newPassword = ''; this.toast.show(result.message); }
  }
}
