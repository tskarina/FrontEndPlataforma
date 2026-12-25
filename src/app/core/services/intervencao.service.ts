import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { IntervencaoResponse, CriarIntervencaoRequest, AtualizarStatusIntervencaoRequest } from '../models/intervencao.model';

@Injectable({ providedIn: 'root' })
export class IntervencaoService {
  private readonly api = `${environment.apiUrl}/intervencoes`;

  constructor(private http: HttpClient) {}

  listar(idInstituicao: number): Observable<IntervencaoResponse[]> {
    const params = new HttpParams().set('idInstituicao', idInstituicao);
    return this.http.get<IntervencaoResponse[]>(this.api, { params });
  }

  listarPorObservacao(idObservacao: number): Observable<IntervencaoResponse[]> {
    const params = new HttpParams().set('idObservacao', idObservacao);
    return this.http.get<IntervencaoResponse[]>(this.api, { params });
  }

  criar(dados: CriarIntervencaoRequest): Observable<IntervencaoResponse> {
    return this.http.post<IntervencaoResponse>(this.api, dados);
  }

  atualizarStatus(id: number, dados: AtualizarStatusIntervencaoRequest): Observable<IntervencaoResponse> {
    return this.http.patch<IntervencaoResponse>(`${this.api}/${id}/status`, dados);
  }

  atualizarPrazo(id: number, prazo: string): Observable<IntervencaoResponse> {
    return this.http.patch<IntervencaoResponse>(`${this.api}/${id}/prazo`, { prazo });
  }

  excluir(id: number): Observable<void> {
    return this.http.delete<void>(`${this.api}/${id}`);
  }
}
