import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { DashboardResponse } from '../models/dashboard.model';

@Injectable({ providedIn: 'root' })
export class DashboardService {

  private readonly api = `${environment.apiUrl}/dashboard`;

  constructor(private http: HttpClient) {}

  resumo(idInstituicao: number): Observable<DashboardResponse> {
    const params = new HttpParams().set('idInstituicao', idInstituicao);
    return this.http.get<DashboardResponse>(this.api, { params });
  }
}
