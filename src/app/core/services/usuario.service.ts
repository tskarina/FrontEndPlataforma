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
  /** null (iniciais), "cor:<nome>", "abstrato-NN" ou "foto:<versão>". */
  avatar?: string | null;
}

export interface TurmaDoPerfil {
  idTurma: number;
  nomeTurma: string;
  serie: string;
  disciplina: string;
}

/** Dados da tela "Meu perfil". Números que não valem para o cargo não vêm. */
export interface Perfil {
  id: number;
  nome: string;
  email: string;
  cargoEscolar: string;
  nomeInstituicao?: string;
  criadoEm?: string;
  turmas?: TurmaDoPerfil[];
  observacoesRegistradas?: number;
  intervencoesAbertas?: number;
  turmasDaEscola?: number;
  alunosAtivos?: number;
  pessoasNaEquipe?: number;
  pedidosNovaSenha?: number;
  convitesPendentes?: number;
  avatar?: string | null;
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

  perfil(): Observable<Perfil> {
    return this.http.get<Perfil>(`${this.api}/me/perfil`);
  }

  alterarNome(nome: string): Observable<void> {
    return this.http.patch<void>(`${this.api}/me/nome`, { nome });
  }

  /** Encerra as sessões em todos os aparelhos, inclusive este. */
  sairDeTodos(): Observable<void> {
    return this.http.post<void>(`${this.api}/me/sair-de-todos`, {});
  }

  escolherAvatar(avatar: string): Observable<{ avatar: string }> {
    return this.http.put<{ avatar: string }>(`${this.api}/me/avatar`, { avatar });
  }

  /** imagem: data URL (JPEG) já recortada em quadrado. */
  enviarFoto(imagem: string): Observable<{ avatar: string }> {
    return this.http.put<{ avatar: string }>(`${this.api}/me/foto`, { imagem });
  }

  usarIniciais(): Observable<void> {
    return this.http.delete<void>(`${this.api}/me/avatar`);
  }

  alterarSenha(dados: AlterarSenhaRequest): Observable<void> {
    return this.http.patch<void>(`${this.api}/minha-senha`, dados);
  }
}
