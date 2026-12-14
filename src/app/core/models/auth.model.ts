export interface LoginRequest {
  email: string;
  senha: string;
  /** Só quando o mesmo e-mail tem conta em mais de uma escola. */
  idInstituicao?: number;
}

export interface EscolaDoLogin {
  idInstituicao: number;
  nomeInstituicao: string;
}

export interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  tipo: string;
  expiraEm: number;
}

export interface RefreshRequest {
  refreshToken: string;
}

export interface UsuarioLogado {
  email: string;
  idUsuario: number;
  idInstituicao: number;
  role: string;
}
