export interface UsuarioResponse {
  id: number;
  idInstituicao: number;
  nomeUsuario: string;
  emailUsuario: string;
  cargoEscolar: string;
  usuarioAtivo: boolean;
}

export interface CriarUsuarioRequest {
  idInstituicao: number;
  nomeUsuario: string;
  emailUsuario: string;
  senhaUsuario: string;
  cargoEscolar: string;
}

export interface AlterarSenhaRequest {
  senhaAtual: string;
  novaSenha: string;
}
