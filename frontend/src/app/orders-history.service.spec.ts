import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { OrdersHistoryService, ShoplyOrder } from './orders-history.service';
import { AuthService } from './auth.service';
import { CLIENT, loginAs } from './testing/fixtures';

describe('OrdersHistoryService', () => {
  let history: OrdersHistoryService;
  let http: HttpTestingController;

  const order = (id: string, email = CLIENT.email, total = 100, statut = 'Confirmée'): ShoplyOrder =>
    ({ id, date: new Date().toISOString(), articles: [], total, statut, client: 'Sami Ben', userEmail: email });

  const setup = (logged = true) => {
    localStorage.clear();
    if (logged) loginAs(CLIENT);
    TestBed.configureTestingModule({ imports: [HttpClientTestingModule] });
    history = TestBed.inject(OrdersHistoryService);
    http = TestBed.inject(HttpTestingController);
  };

  afterEach(() => http.verify());

  it('loads the orders of the signed-in user from the API', () => {
    setup();
    expect(history.orders()).toEqual([]);
    history.load();
    http.expectOne('/api/orders').flush([order('A'), order('B', 'autre@test.tn')]);
    expect(history.count()).toBe(2);
    expect(history.ordersFor(CLIENT).map(o => o.id)).toEqual(['A']);
    expect(history.ordersFor(null)).toEqual([]);
  });

  it('does not call the API when nobody is signed in', () => {
    setup(false);
    history.load();
    http.expectNone('/api/orders');
    expect(history.orders()).toEqual([]);
  });

  it('hides the orders after logout', () => {
    setup();
    history.load();
    http.expectOne('/api/orders').flush([order('A')]);
    TestBed.inject(AuthService).logout();
    expect(history.orders()).toEqual([]);
  });

  it('sends only product, size and quantity when ordering, then prepends the created order', () => {
    setup();
    history.load();
    http.expectOne('/api/orders').flush([order('A')]);
    const payload = {
      articles: [{ productId: 1, taille: 'M', qte: 2 }],
      livraison: { nom: 'Sami Ben', adresse: '1 rue X', ville: 'Tunis', telephone: '22123456' },
      mode: 'livraison' as const
    };
    history.add(payload).subscribe();
    const req = http.expectOne('/api/orders');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(payload);
    req.flush(order('NEW', CLIENT.email, 70));
    expect(history.orders().map(o => o.id)).toEqual(['NEW', 'A']);
  });

  it('updates the status through PATCH and excludes cancelled orders from revenue', () => {
    setup();
    history.load();
    http.expectOne('/api/orders').flush([order('A', CLIENT.email, 100), order('B', CLIENT.email, 50)]);
    history.updateStatus('B', 'Annulée').subscribe();
    const req = http.expectOne('/api/orders/B/status');
    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toEqual({ statut: 'Annulée' });
    req.flush(order('B', CLIENT.email, 50, 'Annulée'));
    expect(history.revenue()).toBe(100);
  });
});
