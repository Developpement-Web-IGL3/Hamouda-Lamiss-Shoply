import { Component, computed, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Iproduct } from '../product.model';
import { ProductService } from '../product.service';
import { ShopService } from '../shop.service';

type SortKey = 'default' | 'price-asc' | 'price-desc' | 'name';

@Component({
  selector: 'app-catalog',
  templateUrl: './catalog.component.html',
  styleUrls: ['./catalog.component.css']
})
export class CatalogComponent {
  readonly query = signal('');
  readonly category = signal('');
  readonly shopId = signal<number | null>(null);
  readonly sort = signal<SortKey>('default');

  readonly shops = this.shopService.active;

  readonly categories = computed(() => {
    const catalog = this.productService.catalog();
    return this.productService.categories().map(name => ({ name, count: catalog.filter(p => p.category === name).length }));
  });

  readonly filtered = computed<Iproduct[]>(() => {
    const q = this.query().trim().toLowerCase();
    const cat = this.category();
    const shop = this.shopId();
    let list = this.productService.catalog().filter(p =>
      (!cat || p.category === cat) &&
      (shop === null || p.shopId === shop) &&
      (!q || `${p.name} ${p.description} ${p.category}`.toLowerCase().includes(q)));

    switch (this.sort()) {
      case 'price-asc': list = [...list].sort((a, b) => a.price - b.price); break;
      case 'price-desc': list = [...list].sort((a, b) => b.price - a.price); break;
      case 'name': list = [...list].sort((a, b) => a.name.localeCompare(b.name, 'fr')); break;
    }
    return list;
  });

  readonly hasFilters = computed(() => !!(this.query() || this.category() || this.shopId() !== null));

  constructor(private productService: ProductService, private shopService: ShopService, route: ActivatedRoute) {
    // Les liens de l'accueil / des boutiques pré-filtrent le catalogue via l'URL (?category=…&shop=…&q=…).
    route.queryParamMap.pipe(takeUntilDestroyed()).subscribe(params => {
      this.category.set(params.get('category') ?? '');
      this.query.set(params.get('q') ?? '');
      const shop = params.get('shop');
      this.shopId.set(shop !== null && shop !== '' && !isNaN(Number(shop)) ? Number(shop) : null);
    });
  }

  trackById(_: number, p: Iproduct): number { return p.id; }

  onShop(value: string): void { this.shopId.set(value === '' ? null : Number(value)); }

  reset(): void {
    this.query.set('');
    this.category.set('');
    this.shopId.set(null);
    this.sort.set('default');
  }
}
