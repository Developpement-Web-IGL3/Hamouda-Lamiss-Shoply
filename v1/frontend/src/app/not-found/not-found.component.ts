import { Component } from '@angular/core';

@Component({
  selector: 'app-not-found',
  template: `
    <section class="page container">
      <div class="empty">
        <p class="eyebrow">Erreur 404</p>
        <h1>Page introuvable</h1>
        <p>La page que vous cherchez n'existe pas ou a été déplacée.</p>
        <a routerLink="/home-page" class="btn">Retour à l'accueil</a>
      </div>
    </section>
  `
})
export class NotFoundComponent {}
