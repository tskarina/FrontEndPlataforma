export interface ComentarioResponse {
  id: number;
  idInstituicao: number;
  idObservacao?: number;
  idIntervencao?: number;
  idUsuario: number;
  texto: string;
  criadoEm: string;
}

export interface CriarComentarioRequest {
  idInstituicao: number;
  idUsuario: number;
  idObservacao?: number;
  idIntervencao?: number;
  texto: string;
}
