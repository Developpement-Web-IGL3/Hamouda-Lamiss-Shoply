import { Component } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../auth.service';

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css']
})
export class LoginComponent {
  email = '';
  password = '';
  message = '';
  success = false;
  busy = false;

  constructor(private authService: AuthService, private router: Router, private route: ActivatedRoute) {
    // Déjà connecté : inutile de rester sur la page.
    if (this.authService.isLoggedIn()) this.router.navigateByUrl(this.target());
  }

  async save(): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    const result = await this.authService.login(this.email, this.password);
    this.busy = false;
    this.message = result.message;
    this.success = result.success;
    if (result.success) this.router.navigateByUrl(this.target());
  }

  /** Page demandée avant la connexion (uniquement un chemin interne, jamais une URL externe). */
  private target(): string {
    const url = this.route.snapshot.queryParamMap.get('returnUrl');
    return url && url.startsWith('/') && !url.startsWith('//') ? url : '/home-page';
  }
}
