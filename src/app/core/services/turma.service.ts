import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { TurmaResponse } from '../models/turma.model';

@Injectable({ providedIn: 'root' })
export class TurmaService {
  private readonly api = `${environment.apiUrl}/turmas`;

  constructor(private http: HttpClient) {}

  listar(idInstituicao: number): Observable<TurmaResponse[]> {
    return this.http.get<TurmaResponse[]>(`${this.api}?idInstituicao=${idInstituicao}`);
  }
}
