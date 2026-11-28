import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../auth.service';

@Component({
  selector: 'app-regsiter',
  templateUrl: './regsiter.component.html',
  styleUrls: ['./regsiter.component.css']
})
export class RegsiterComponent {
  nom = '';
  prenom = '';
  age: number | null = null;
  email = '';
  password = '';
  confirmepassword = '';
  telephone = '';
  accepter = false;
  message = '';
  success = false;
  busy = false;

  constructor(private authService: AuthService, private router: Router) {}

  async save(): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    const result = await this.authService.register({
      nom: this.nom.trim(),
      prenom: this.prenom.trim(),
      age: this.age,
      email: this.email.trim().toLowerCase(),
      password: this.password,
      telephone: this.telephone ? Number(this.telephone) : null
    });
    this.busy = false;
    this.message = result.message;
    this.success = result.success;
    if (result.success) this.router.navigate(['/home-page']);
  }
}
