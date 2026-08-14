import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ObservacaoResponse, CriarObservacaoRequest, AtualizarObservacaoRequest } from '../models/observacao.model';

@Injectable({ providedIn: 'root' })
export class ObservacaoService {
  private readonly api = `${environment.apiUrl}/observacoes`;

  constructor(private http: HttpClient) {}

  listar(idInstituicao: number, categoria?: string): Observable<ObservacaoResponse[]> {
    let params = new HttpParams().set('idInstituicao', idInstituicao);
    if (categoria) params = params.set('categoria', categoria);
    return this.http.get<ObservacaoResponse[]>(this.api, { params });
  }

  criar(dados: CriarObservacaoRequest): Observable<ObservacaoResponse> {
    return this.http.post<ObservacaoResponse>(this.api, dados);
  }

  atualizar(id: number, dados: AtualizarObservacaoRequest): Observable<ObservacaoResponse> {
    return this.http.patch<ObservacaoResponse>(`${this.api}/${id}`, dados);
  }

  excluir(id: number): Observable<void> {
    return this.http.delete<void>(`${this.api}/${id}`);
  }
}
