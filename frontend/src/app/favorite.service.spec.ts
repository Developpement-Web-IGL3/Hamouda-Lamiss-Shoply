import { TestBed } from '@angular/core/testing';
import { FavoriteService } from './favorite.service';
import { ProductService } from './product.service';

describe('FavoriteService', () => {
  let fav: FavoriteService;
  let products: ProductService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({});
    fav = TestBed.inject(FavoriteService);
    products = TestBed.inject(ProductService);
  });

  it('toggles a favorite and exposes the count', () => {
    fav.toggle(1);
    expect(fav.isFavorite(1)).toBeTrue();
    expect(fav.count()).toBe(1);
    fav.toggle(1);
    expect(fav.count()).toBe(0);
  });

  it('drops favorites whose product was deleted', () => {
    fav.toggle(1);
    products.delete(1);
    expect(fav.count()).toBe(0);
    expect(fav.products().length).toBe(0);
  });
});
