export interface LoginRequest {
  email: string;
  senha: string;
  idInstituicao: number;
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
