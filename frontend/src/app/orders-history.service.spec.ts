import { TestBed } from '@angular/core/testing';
import { OrdersHistoryService, ShoplyOrder } from './orders-history.service';

describe('OrdersHistoryService', () => {
  let history: OrdersHistoryService;
  const order = (id: string, email?: string, total = 100): ShoplyOrder =>
    ({ id, date: new Date().toISOString(), articles: [], total, statut: 'Confirmée', client: 'Sami Ben', userEmail: email });

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({});
    history = TestBed.inject(OrdersHistoryService);
  });

  it('only returns the orders of the given user', () => {
    history.add(order('A', 'a@test.tn'));
    history.add(order('B', 'b@test.tn'));
    expect(history.ordersFor({ email: 'a@test.tn', prenom: 'Sami', nom: 'Ben' }).map(o => o.id)).toEqual(['A']);
    expect(history.ordersFor(null)).toEqual([]);
  });

  it('matches legacy orders (no e-mail) by full name', () => {
    history.add(order('L'));
    expect(history.ordersFor({ email: 'x@test.tn', prenom: 'Sami', nom: 'Ben' }).length).toBe(1);
  });

  it('updates the status and excludes cancelled orders from revenue', () => {
    history.add(order('A', 'a@test.tn', 100));
    history.add(order('B', 'a@test.tn', 50));
    history.updateStatus('B', 'Annulée');
    expect(history.revenue()).toBe(100);
  });
});
