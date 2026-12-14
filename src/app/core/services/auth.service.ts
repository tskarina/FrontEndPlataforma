import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { LoginRequest, LoginResponse, UsuarioLogado, EscolaDoLogin } from '../models/auth.model';

const ACCESS_TOKEN_KEY  = 'access_token';
/** Último código de escola usado — o login já vem com ele preenchido. */
export const CODIGO_ESCOLA_KEY = 'codigo_escola';

export interface CadastroEscolaRequest {
  nomeInstituicao: string;
  cnpj: string;
  nomeResponsavel: string;
  emailResponsavel: string;
  senha: string;
}

export interface CadastroEscolaResponse {
  idInstituicao: number;
  nomeInstituicao: string;
  acesso: LoginResponse;
}
const REFRESH_TOKEN_KEY = 'refresh_token';

@Injectable({ providedIn: 'root' })
export class AuthService {

  private readonly api = `${environment.apiUrl}/auth`;

  constructor(private http: HttpClient) {}

  login(request: LoginRequest): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${this.api}/login`, request).pipe(
      tap(response => this.salvarSessao(response))
    );
  }

  /** Escolas em que este e-mail e senha entram (quando o login pede para escolher). */
  escolasDoLogin(email: string, senha: string): Observable<EscolaDoLogin[]> {
    return this.http.post<EscolaDoLogin[]>(`${this.api}/escolas`, { email, senha });
  }

  /** Cadastra escola + conta de direção e já deixa a pessoa logada. */
  cadastrarEscola(request: CadastroEscolaRequest): Observable<CadastroEscolaResponse> {
    return this.http.post<CadastroEscolaResponse>(`${environment.apiUrl}/instituicoes/cadastro`, request).pipe(
      tap(response => {
        this.salvarSessao(response.acesso);
        localStorage.setItem(CODIGO_ESCOLA_KEY, String(response.idInstituicao));
      })
    );
  }

  logout(): Observable<void> {
    const refreshToken = this.getRefreshToken();
    this.limparSessao();
    return this.http.post<void>(`${this.api}/logout`, { refreshToken });
  }

  refresh(): Observable<LoginResponse> {
    const refreshToken = this.getRefreshToken();
    return this.http.post<LoginResponse>(`${this.api}/refresh`, { refreshToken }).pipe(
      tap(response => this.salvarSessao(response))
    );
  }

  isAuthenticated(): boolean {
    const token = this.getToken();
    if (!token) return false;
    const payload = this.decodeJwt(token);
    if (!payload) return false;
    return (payload['exp'] as number) * 1000 > Date.now();
  }

  getToken(): string | null {
    return localStorage.getItem(ACCESS_TOKEN_KEY);
  }

  getRefreshToken(): string | null {
    return localStorage.getItem(REFRESH_TOKEN_KEY);
  }

  getUsuarioLogado(): UsuarioLogado | null {
    const token = this.getToken();
    if (!token) return null;
    const payload = this.decodeJwt(token);
    if (!payload) return null;
    return {
      email:          (payload['upn'] ?? payload['sub']) as string,
      idUsuario:      payload['idUsuario'] as number,
      idInstituicao:  payload['idInstituicao'] as number,
      role:           ((payload['groups'] as string[])?.[0]) ?? ''
    };
  }

  salvarSessao(response: LoginResponse): void {
    localStorage.setItem(ACCESS_TOKEN_KEY, response.accessToken);
    localStorage.setItem(REFRESH_TOKEN_KEY, response.refreshToken);
  }

  limparSessao(): void {
    localStorage.removeItem(ACCESS_TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
  }

  private decodeJwt(token: string): Record<string, unknown> | null {
    try {
      const payload = token.split('.')[1];
      return JSON.parse(atob(payload));
    } catch {
      return null;
    }
  }
}
