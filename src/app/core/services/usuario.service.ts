import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface UsuarioResponse {
  id: number;
  idInstituicao: number;
  nomeUsuario: string;
  emailUsuario: string;
  cargoEscolar: string;
  usuarioAtivo: boolean;
}

export interface AlterarSenhaRequest {
  senhaAtual: string;
  novaSenha: string;
}

@Injectable({ providedIn: 'root' })
export class UsuarioService {
  private readonly api = `${environment.apiUrl}/usuarios`;

  constructor(private http: HttpClient) {}

  me(): Observable<UsuarioResponse> {
    return this.http.get<UsuarioResponse>(`${this.api}/me`);
  }

  alterarSenha(dados: AlterarSenhaRequest): Observable<void> {
    return this.http.patch<void>(`${this.api}/minha-senha`, dados);
  }
}
