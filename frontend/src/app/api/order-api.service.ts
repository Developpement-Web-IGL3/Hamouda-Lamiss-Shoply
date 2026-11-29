import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { NewOrder, ShoplyOrder } from '../orders-history.service';
import { environment } from '../../environments/environment';

/** Client REST pour /api/orders (jeton ajouté par l'intercepteur). */
@Injectable({ providedIn: 'root' })
export class OrderApiService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/orders`;

  getAll(): Observable<ShoplyOrder[]> { return this.http.get<ShoplyOrder[]>(this.url); }
  getById(id: string): Observable<ShoplyOrder> { return this.http.get<ShoplyOrder>(`${this.url}/${id}`); }
  create(order: NewOrder): Observable<ShoplyOrder> { return this.http.post<ShoplyOrder>(this.url, order); }
  updateStatus(id: string, statut: string): Observable<ShoplyOrder> {
    return this.http.patch<ShoplyOrder>(`${this.url}/${id}/status`, { statut });
  }
  delete(id: string): Observable<void> { return this.http.delete<void>(`${this.url}/${id}`); }
}
