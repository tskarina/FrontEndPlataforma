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
  /** Quando a pessoa pediu nova senha pela tela de login. */
  pediuNovaSenhaEm?: string | null;
  /** null (iniciais), "cor:<nome>", "abstrato-NN" ou "foto:<versão>". */
  avatar?: string | null;
  /** Se quem vê pode gerar link de nova senha (inclui a secretaria para a direção sem outra pessoa ativa). */
  podeGerarLinkSenha?: boolean;
}

export interface LinkNovaSenha {
  nome: string;
  email: string;
  expiraEm: string;
  token: string;
}

export interface NovaSenhaPublico {
  nome: string;
  email: string;
  nomeInstituicao: string;
}

export interface ConviteCriado {
  id: number;
  nome: string;
  email: string;
  cargoEscolar: string;
  expiraEm: string;
  token: string;
}

export interface Atribuicao {
  id: number;
  idUsuario: number;
  idTurma: number;
  idDisciplina: number;
  status: string;
}

export interface Disciplina {
  id: number;
  nomeDisciplina: string;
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

  // ── Turmas de cada professor (atribuições) ──────────────────

  listarAtribuicoes(idInstituicao: number): Observable<Atribuicao[]> {
    return this.http.get<Atribuicao[]>(`${this.api}/atribuicoes`, { params: { idInstituicao } });
  }

  atribuir(dados: { idInstituicao: number; idUsuario: number; idTurma: number; idDisciplina: number }): Observable<Atribuicao> {
    return this.http.post<Atribuicao>(`${this.api}/atribuicoes`, dados);
  }

  encerrarAtribuicao(idAtribuicao: number): Observable<Atribuicao> {
    return this.http.patch<Atribuicao>(`${this.api}/atribuicoes/${idAtribuicao}/encerrar`, {});
  }

  listarDisciplinas(idInstituicao: number): Observable<Disciplina[]> {
    return this.http.get<Disciplina[]>(`${this.api}/disciplinas`, { params: { idInstituicao } });
  }

  criarDisciplina(idInstituicao: number, nomeDisciplina: string): Observable<Disciplina> {
    return this.http.post<Disciplina>(`${this.api}/disciplinas`, { idInstituicao, nomeDisciplina });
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

  // ── Nova senha ──────────────────────────────────────────────

  /** Gera o link de nova senha (secretaria para todos menos direção e secretaria, direção para todos). */
  gerarLinkSenha(idUsuario: number): Observable<LinkNovaSenha> {
    return this.http.post<LinkNovaSenha>(`${this.api}/equipe/${idUsuario}/link-senha`, {});
  }

  /** "Esqueci minha senha": avisa a escola. */
  pedirNovaSenha(email: string): Observable<void> {
    return this.http.post<void>(`${this.api}/auth/esqueci-senha`, { email });
  }

  consultarNovaSenha(token: string): Observable<NovaSenhaPublico> {
    return this.http.get<NovaSenhaPublico>(`${this.api}/auth/nova-senha/${encodeURIComponent(token)}`);
  }

  definirNovaSenha(token: string, senha: string): Observable<{ idInstituicao: number; acesso: LoginResponse }> {
    return this.http.post<{ idInstituicao: number; acesso: LoginResponse }>(`${this.api}/auth/nova-senha`, { token, senha })
      .pipe(tap(r => this.authService.salvarSessao(r.acesso)));
  }

  linkNovaSenha(token: string): string {
    return `${window.location.origin}/nova-senha/${token}`;
  }

  /** Link que a pessoa convidada abre. */
  linkDoConvite(token: string): string {
    return `${window.location.origin}/convite/${token}`;
  }
}
