import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ComentarioResponse, CriarComentarioRequest } from '../models/comentario.model';

@Injectable({ providedIn: 'root' })
export class ComentarioService {
  private readonly api = `${environment.apiUrl}/comentarios`;

  constructor(private http: HttpClient) {}

  listarPorObservacao(idObservacao: number): Observable<ComentarioResponse[]> {
    const params = new HttpParams().set('idObservacao', idObservacao);
    return this.http.get<ComentarioResponse[]>(this.api, { params });
  }

  listarPorIntervencao(idIntervencao: number): Observable<ComentarioResponse[]> {
    const params = new HttpParams().set('idIntervencao', idIntervencao);
    return this.http.get<ComentarioResponse[]>(this.api, { params });
  }

  criar(dados: CriarComentarioRequest): Observable<ComentarioResponse> {
    return this.http.post<ComentarioResponse>(this.api, dados);
  }
}
