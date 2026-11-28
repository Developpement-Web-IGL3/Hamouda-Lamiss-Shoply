import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Iproduct } from '../product.model';
import { environment } from '../../environments/environment';

/** Client REST pour les opérations CRUD sur /api/products. */
@Injectable({ providedIn: 'root' })
export class ProductApiService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/products`;

  getAll(): Observable<Iproduct[]> { return this.http.get<Iproduct[]>(this.url); }
  getById(id: number): Observable<Iproduct> { return this.http.get<Iproduct>(`${this.url}/${id}`); }
  create(product: Omit<Iproduct, 'id'>): Observable<Iproduct> { return this.http.post<Iproduct>(this.url, product); }
  update(id: number, product: Partial<Iproduct>): Observable<Iproduct> {
    return this.http.put<Iproduct>(`${this.url}/${id}`, product);
  }
  delete(id: number): Observable<void> { return this.http.delete<void>(`${this.url}/${id}`); }
}
