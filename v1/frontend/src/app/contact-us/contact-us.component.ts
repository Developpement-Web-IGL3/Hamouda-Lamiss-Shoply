import { Component, signal } from '@angular/core';
import { NgForm } from '@angular/forms';
import { AuthService } from '../auth.service';

@Component({
  selector: 'app-contact-us',
  templateUrl: './contact-us.component.html',
  styleUrls: ['./contact-us.component.css']
})
export class ContactUsComponent {
  nom = '';
  email = '';
  sujet = '';
  message = '';
  readonly sent = signal(false);

  constructor(auth: AuthService) {
    const user = auth.currentUser();
    if (user) { this.nom = `${user.prenom} ${user.nom}`; this.email = user.email; }
  }

  /** Démonstration : le message n'est envoyé nulle part, mais l'utilisateur reçoit une confirmation claire. */
  save(form: NgForm): void {
    this.sent.set(true);
    this.sujet = '';
    this.message = '';
    form.resetForm({ nom: this.nom, email: this.email, sujet: '', message: '' });
  }
}
