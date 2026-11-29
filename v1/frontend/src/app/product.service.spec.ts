import { TestBed } from '@angular/core/testing';
import { ProductService } from './product.service';
import { ShopService } from './shop.service';

describe('ProductService', () => {
  let service: ProductService;
  let shops: ShopService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({});
    service = TestBed.inject(ProductService);
    shops = TestBed.inject(ShopService);
  });

  it('should be created with the demo catalog', () => {
    expect(service).toBeTruthy();
    expect(service.getAll().length).toBe(15);
  });

  it('never reuses the id of a deleted product', () => {
    const created = service.add({ name: 'A', description: '', category: 'Accessoires', price: 10, image: 'x', sizes: ['Unique'], shopId: 1 });
    service.delete(created.id);
    const next = service.add({ name: 'B', description: '', category: 'Accessoires', price: 10, image: 'x', sizes: ['Unique'], shopId: 1 });
    expect(next.id).toBeGreaterThan(created.id);
  });

  it('hides the products of a deactivated shop from customers but not from the admin list', () => {
    const before = service.getAll().length;
    shops.setActive(1, false);
    expect(service.getAll().length).toBeLessThan(before);
    expect(service.all().length).toBe(15);
    expect(service.getById(1)).toBeUndefined();
  });

  it('defaults to a single size when none is given', () => {
    const p = service.add({ name: 'C', description: '', category: 'Accessoires', price: 5, image: 'x', sizes: [], shopId: 1 });
    expect(p.sizes).toEqual(['Unique']);
  });
});
