export interface NotificacaoResponse {
  id: number;
  idUsuario: number;
  idIntervencao?: number;
  mensagem: string;
  lida: boolean;
  criadoEm: string;
}
