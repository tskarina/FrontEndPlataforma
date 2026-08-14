export type TipoIntervencao = 'IMEDIATA' | 'PLANEJADA';
export type StatusIntervencao = 'ABERTA' | 'EM_ANDAMENTO' | 'CONCLUIDA';

export interface IntervencaoResponse {
  id: number;
  idInstituicao: number;
  idObservacao: number;
  idUsuario: number;
  descricao: string;
  tipo: TipoIntervencao;
  status: StatusIntervencao;
  dataIntervencao: string;
  dataConclusao?: string;
  criadoEm: string;
  atualizadoEm: string;
}

export interface CriarIntervencaoRequest {
  idInstituicao: number;
  idObservacao: number;
  idUsuario: number;
  descricao: string;
  tipo: TipoIntervencao;
  dataIntervencao: string;
}

export interface AtualizarStatusIntervencaoRequest {
  status: StatusIntervencao;
  dataConclusao?: string;
}
