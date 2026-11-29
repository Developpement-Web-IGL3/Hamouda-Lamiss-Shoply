import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { ProductService } from './product.service';
import { ShopService } from './shop.service';
import { PRODUCTS, SHOPS, flushCatalog } from './testing/fixtures';

describe('ProductService', () => {
  let service: ProductService;
  let shops: ShopService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [HttpClientTestingModule] });
    service = TestBed.inject(ProductService);
    shops = TestBed.inject(ShopService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('is empty until the API answers, then exposes the catalog', () => {
    expect(service.getAll().length).toBe(0);
    expect(service.loaded()).toBeFalse();
    flushCatalog(http);
    expect(service.loaded()).toBeTrue();
    expect(service.getAll().length).toBe(3);
    expect(service.categories()).toEqual(['Accessoires', 'Chaussures', 'Vêtements']);
  });

  it('marks itself as loaded even when the API fails', () => {
    http.expectOne('/api/shops').flush({}, { status: 500, statusText: 'Server Error' });
    http.expectOne('/api/products').flush({}, { status: 500, statusText: 'Server Error' });
    expect(service.loaded()).toBeTrue();
    expect(service.getAll()).toEqual([]);
  });

  it('adds a product only once the server has created it', () => {
    flushCatalog(http);
    let created: number | undefined;
    service.add({ name: 'Veste', description: '', category: 'Vêtements', price: 90, image: 'x', sizes: ['M'], shopId: 1 })
      .subscribe(p => created = p.id);
    expect(service.all().length).toBe(3);
    const req = http.expectOne('/api/products');
    expect(req.request.method).toBe('POST');
    req.flush({ id: 16, name: 'Veste', description: '', category: 'Vêtements', price: 90, image: 'x', sizes: ['M'], shopId: 1 });
    expect(created).toBe(16);
    expect(service.all().length).toBe(4);
  });

  it('keeps the list unchanged when the server refuses a change', () => {
    flushCatalog(http);
    let failed = false;
    service.delete(1).subscribe({ error: () => failed = true });
    http.expectOne('/api/products/1').flush({ message: 'Accès réservé aux administrateurs.' }, { status: 403, statusText: 'Forbidden' });
    expect(failed).toBeTrue();
    expect(service.all().length).toBe(3);
  });

  it('updates and deletes products in the local state after the API succeeds', () => {
    flushCatalog(http);
    service.update({ ...PRODUCTS[0], price: 50 }).subscribe();
    http.expectOne('/api/products/1').flush({ ...PRODUCTS[0], price: 50 });
    expect(service.getById(1)?.price).toBe(50);
    service.delete(1).subscribe();
    http.expectOne('/api/products/1').flush(null, { status: 204, statusText: 'No Content' });
    expect(service.getById(1)).toBeUndefined();
  });

  it('hides the products of a deactivated shop from customers but not from the admin list', () => {
    flushCatalog(http);
    shops.setActive(1, false).subscribe();
    const req = http.expectOne('/api/shops/1');
    expect(req.request.body).toEqual({ actif: false });
    req.flush({ ...SHOPS[0], actif: false });
    expect(service.getAll().map(p => p.id)).toEqual([2]);
    expect(service.all().length).toBe(3);
    expect(service.getById(1)).toBeUndefined();
  });

  it('suggests related products from the same category or shop first', () => {
    flushCatalog(http);
    expect(service.getRelated(PRODUCTS[0])[0].id).toBe(3);
  });
});
