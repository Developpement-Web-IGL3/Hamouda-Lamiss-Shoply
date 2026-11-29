import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { FavoriteService } from './favorite.service';
import { ProductService } from './product.service';
import { flushCatalog } from './testing/fixtures';

describe('FavoriteService', () => {
  let fav: FavoriteService;
  let products: ProductService;
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ imports: [HttpClientTestingModule] });
    fav = TestBed.inject(FavoriteService);
    products = TestBed.inject(ProductService);
    http = TestBed.inject(HttpTestingController);
    flushCatalog(http);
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
    products.delete(1).subscribe();
    http.expectOne('/api/products/1').flush(null, { status: 204, statusText: 'No Content' });
    expect(fav.count()).toBe(0);
    expect(fav.products().length).toBe(0);
  });
});
