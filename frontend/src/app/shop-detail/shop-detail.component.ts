import { Component, computed } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';
import { ShopService } from '../shop.service';
import { ProductService } from '../product.service';

@Component({ selector: 'app-shop-detail', templateUrl: './shop-detail.component.html', styleUrls: ['./shop-detail.component.css'] })
export class ShopDetailComponent {
  /** Réagit au changement d'URL (/shops/1 → /shops/2) sans recréer la page. */
  private readonly id = toSignal(this.route.paramMap.pipe(map(p => Number(p.get('id')))), { initialValue: NaN });

  readonly loaded = this.shops.loaded;
  readonly shop = computed(() => {
    const shop = this.shops.getById(this.id());
    return shop && shop.actif ? shop : undefined;
  });
  readonly products = computed(() => this.products_.getByShop(this.id()));

  constructor(private route: ActivatedRoute, private shops: ShopService, private products_: ProductService) {}
}
