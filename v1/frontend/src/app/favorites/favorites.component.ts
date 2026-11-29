import { Component } from '@angular/core';
import { FavoriteService } from '../favorite.service';

@Component({ selector: 'app-favorites', templateUrl: './favorites.component.html', styleUrls: ['./favorites.component.css'] })
export class FavoritesComponent {
  constructor(public favorites: FavoriteService) {}
}
