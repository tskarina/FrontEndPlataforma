import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { TurmaResponse, CriarTurmaRequest } from '../models/turma.model';

import { AlunoMapa } from '../models/aluno.model';

@Injectable({ providedIn: 'root' })
export class TurmaService {
  private readonly api = `${environment.apiUrl}/turmas`;

  acompanhamento(idTurma: number): Observable<AlunoMapa[]> {
    return this.http.get<AlunoMapa[]>(`${this.api}/${idTurma}/acompanhamento`);
  }

  constructor(private http: HttpClient) {}

  baixarRelatorioPdf(id: number): Observable<Blob> {
    return this.http.get(`${this.api}/${id}/relatorio/pdf`, { responseType: 'blob' });
  }

  listar(idInstituicao: number): Observable<TurmaResponse[]> {
    return this.http.get<TurmaResponse[]>(`${this.api}?idInstituicao=${idInstituicao}`);
  }

  criar(request: CriarTurmaRequest): Observable<TurmaResponse> {
    return this.http.post<TurmaResponse>(this.api, request);
  }
}
