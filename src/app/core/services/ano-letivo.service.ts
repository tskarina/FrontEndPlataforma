import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AnoLetivoResponse } from '../models/ano-letivo.model';

@Injectable({ providedIn: 'root' })
export class AnoLetivoService {
  private readonly api = `${environment.apiUrl}/anos-letivos`;

  constructor(private http: HttpClient) {}

  listar(idInstituicao: number): Observable<AnoLetivoResponse[]> {
    return this.http.get<AnoLetivoResponse[]>(`${this.api}?idInstituicao=${idInstituicao}`);
  }
}
