import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Shop } from '../shop.model';
import { environment } from '../../environments/environment';

/** Client REST pour les opérations CRUD sur /api/shops. */
@Injectable({ providedIn: 'root' })
export class ShopApiService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/shops`;

  getAll(): Observable<Shop[]> { return this.http.get<Shop[]>(this.url); }
  getById(id: number): Observable<Shop> { return this.http.get<Shop>(`${this.url}/${id}`); }
  create(shop: Omit<Shop, 'id'>): Observable<Shop> { return this.http.post<Shop>(this.url, shop); }
  update(id: number, shop: Partial<Shop>): Observable<Shop> { return this.http.put<Shop>(`${this.url}/${id}`, shop); }
  delete(id: number): Observable<void> { return this.http.delete<void>(`${this.url}/${id}`); }
}
