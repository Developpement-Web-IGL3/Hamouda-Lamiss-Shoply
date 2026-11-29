import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { ShopService } from './shop.service';
import { SHOPS } from './testing/fixtures';

describe('ShopService', () => {
  let service: ShopService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [HttpClientTestingModule] });
    service = TestBed.inject(ShopService);
    http = TestBed.inject(HttpTestingController);
    http.expectOne('/api/shops').flush(SHOPS);
  });

  afterEach(() => http.verify());

  it('loads the shops and derives the active ones', () => {
    expect(service.all().length).toBe(2);
    expect(service.getById(2)?.nom).toBe('Urban Style');
    service.setActive(2, false).subscribe();
    http.expectOne('/api/shops/2').flush({ ...SHOPS[1], actif: false });
    expect(service.active().map(s => s.id)).toEqual([1]);
    expect(service.all().length).toBe(2);
  });

  it('creates, updates and deletes through the REST API', () => {
    const { id, ...data } = SHOPS[0];
    service.add({ ...data, nom: 'Nouvelle' }).subscribe();
    const post = http.expectOne('/api/shops');
    expect(post.request.method).toBe('POST');
    post.flush({ ...SHOPS[0], id: 9, nom: 'Nouvelle' });
    expect(service.getById(9)?.nom).toBe('Nouvelle');

    service.update({ ...SHOPS[0], id: 9, nom: 'Renommée' }).subscribe();
    http.expectOne('/api/shops/9').flush({ ...SHOPS[0], id: 9, nom: 'Renommée' });
    expect(service.getById(9)?.nom).toBe('Renommée');

    service.delete(9).subscribe();
    http.expectOne('/api/shops/9').flush(null, { status: 204, statusText: 'No Content' });
    expect(service.getById(9)).toBeUndefined();
  });
});
