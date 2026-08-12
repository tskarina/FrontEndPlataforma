import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { UsuarioResponse, AlterarSenhaRequest } from '../models/usuario.model';

@Injectable({ providedIn: 'root' })
export class UsuarioService {

  private readonly api = `${environment.apiUrl}/usuarios`;

  constructor(private http: HttpClient) {}

  meuPerfil(): Observable<UsuarioResponse> {
    return this.http.get<UsuarioResponse>(`${this.api}/me`);
  }

  alterarSenha(request: AlterarSenhaRequest): Observable<void> {
    return this.http.patch<void>(`${this.api}/minha-senha`, request);
  }
}
