import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthService, CODIGO_ESCOLA_KEY } from './auth.service';
import { LoginResponse } from '../models/auth.model';

export type SituacaoMembro = 'ATIVO' | 'DESATIVADO' | 'CONVITE_ENVIADO' | 'CONVITE_EXPIRADO';

export interface MembroEquipe {
  id: number;
  tipo: 'USUARIO' | 'CONVITE';
  nome: string;
  email: string;
  cargoEscolar: string;
  situacao: SituacaoMembro;
  desde: string;
  expiraEm: string | null;
  podeGerenciar: boolean;
}

export interface ConviteCriado {
  id: number;
  nome: string;
  email: string;
  cargoEscolar: string;
  expiraEm: string;
  token: string;
}

export interface ConvitePublico {
  nome: string;
  email: string;
  cargoEscolar: string;
  idInstituicao: number;
  nomeInstituicao: string;
}

export interface ConviteAceito {
  idInstituicao: number;
  nomeInstituicao: string;
  acesso: LoginResponse;
}

@Injectable({ providedIn: 'root' })
export class EquipeService {

  private readonly api = environment.apiUrl;

  constructor(private http: HttpClient, private authService: AuthService) {}

  listar(): Observable<MembroEquipe[]> {
    return this.http.get<MembroEquipe[]>(`${this.api}/equipe`);
  }

  convidar(dados: { nome: string; email: string; cargoEscolar: string }): Observable<ConviteCriado> {
    return this.http.post<ConviteCriado>(`${this.api}/convites`, dados);
  }

  /** Gera um link novo; o anterior para de funcionar. */
  renovar(idConvite: number): Observable<ConviteCriado> {
    return this.http.post<ConviteCriado>(`${this.api}/convites/${idConvite}/renovar`, {});
  }

  cancelar(idConvite: number): Observable<void> {
    return this.http.delete<void>(`${this.api}/convites/${idConvite}`);
  }

  /** A pessoa deixa de entrar; o que ela registrou continua. */
  desativar(idUsuario: number): Observable<void> {
    return this.http.patch<void>(`${this.api}/equipe/${idUsuario}/desativar`, {});
  }

  reativar(idUsuario: number): Observable<void> {
    return this.http.patch<void>(`${this.api}/equipe/${idUsuario}/reativar`, {});
  }

  consultarConvite(token: string): Observable<ConvitePublico> {
    return this.http.get<ConvitePublico>(`${this.api}/convites/aceitar/${encodeURIComponent(token)}`);
  }

  /** Cria a conta a partir do convite e já deixa a pessoa logada. */
  aceitarConvite(token: string, senha: string): Observable<ConviteAceito> {
    return this.http.post<ConviteAceito>(`${this.api}/convites/aceitar`, { token, senha }).pipe(
      tap(r => {
        this.authService.salvarSessao(r.acesso);
        localStorage.setItem(CODIGO_ESCOLA_KEY, String(r.idInstituicao));
      })
    );
  }

  /** Link que a pessoa convidada abre. */
  linkDoConvite(token: string): string {
    return `${window.location.origin}/convite/${token}`;
  }
}
