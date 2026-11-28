import { Component, computed } from '@angular/core';
import { ProductService } from '../product.service';
import { ShopService } from '../shop.service';

@Component({
  selector: 'app-home-page',
  templateUrl: './home-page.component.html',
  styleUrls: ['./home-page.component.css']
})
export class HomePageComponent {
  readonly featured = computed(() => this.productService.getFeatured());
  readonly featuredShops = computed(() => this.shopService.active().slice(0, 3));
  readonly categories = computed(() => {
    const catalog = this.productService.catalog();
    return this.productService.categories().map(name => ({ name, count: catalog.filter(p => p.category === name).length }));
  });

  constructor(private productService: ProductService, private shopService: ShopService) {}
}
