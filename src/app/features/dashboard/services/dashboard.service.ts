import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { DashboardResponse } from '../../../core/models/dashboard.model';

@Injectable({ providedIn: 'root' })
export class DashboardService {

  private api = `${environment.apiUrl}/dashboard`;

  constructor(private http: HttpClient) {}

  resumo(idInstituicao: number): Observable<DashboardResponse> {
    return this.http.get<DashboardResponse>(`${this.api}?idInstituicao=${idInstituicao}`);
  }
}
