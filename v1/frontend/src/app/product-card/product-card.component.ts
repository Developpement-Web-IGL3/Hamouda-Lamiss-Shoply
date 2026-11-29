import { Component, Input } from '@angular/core';
import { Iproduct } from '../product.model';
import { FavoriteService } from '../favorite.service';
import { ShopService } from '../shop.service';

/** Carte produit unique, utilisée partout (accueil, catalogue, boutique, favoris, produits similaires). */
@Component({
  selector: 'app-product-card',
  templateUrl: './product-card.component.html',
  styleUrls: ['./product-card.component.css']
})
export class ProductCardComponent {
  @Input({ required: true }) product!: Iproduct;
  @Input() showShop = true;

  constructor(public favorites: FavoriteService, private shops: ShopService) {}

  get shopName(): string | undefined {
    return this.product.shopId != null ? this.shops.getById(this.product.shopId)?.nom : undefined;
  }
}
