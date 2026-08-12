import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AlunoResponse, CriarAlunoRequest } from '../models/aluno.model';

@Injectable({ providedIn: 'root' })
export class AlunoService {

  private readonly api = `${environment.apiUrl}/alunos`;

  constructor(private http: HttpClient) {}

  listar(idInstituicao: number): Observable<AlunoResponse[]> {
    const params = new HttpParams().set('idInstituicao', idInstituicao);
    return this.http.get<AlunoResponse[]>(this.api, { params });
  }

  buscarPorId(id: number): Observable<AlunoResponse> {
    return this.http.get<AlunoResponse>(`${this.api}/${id}`);
  }

  criar(request: CriarAlunoRequest): Observable<AlunoResponse> {
    return this.http.post<AlunoResponse>(this.api, request);
  }

  desativar(id: number): Observable<void> {
    return this.http.patch<void>(`${this.api}/${id}/desativar`, {});
  }
}
