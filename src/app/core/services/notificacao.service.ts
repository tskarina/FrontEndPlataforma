import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { NotificacaoResponse } from '../models/notificacao.model';

@Injectable({ providedIn: 'root' })
export class NotificacaoService {
  private readonly api = `${environment.apiUrl}/notificacoes`;

  constructor(private http: HttpClient) {}

  listar(idUsuario: number, apenasNaoLidas = false): Observable<NotificacaoResponse[]> {
    const params = new HttpParams()
      .set('idUsuario', idUsuario)
      .set('apenasNaoLidas', apenasNaoLidas);
    return this.http.get<NotificacaoResponse[]>(this.api, { params });
  }

  marcarComoLida(id: number): Observable<NotificacaoResponse> {
    return this.http.patch<NotificacaoResponse>(`${this.api}/${id}/lida`, {});
  }
}
