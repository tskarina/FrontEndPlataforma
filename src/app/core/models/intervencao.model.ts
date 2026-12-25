export type TipoIntervencao = 'IMEDIATA' | 'PLANEJADA';
export type StatusIntervencao = 'ABERTA' | 'EM_ANDAMENTO' | 'CONCLUIDA';
export type ResultadoIntervencao = 'RESOLVEU' | 'EM_PARTE' | 'NAO_RESOLVEU';

export const RESULTADOS: Record<ResultadoIntervencao, string> = {
  RESOLVEU: 'Resolveu',
  EM_PARTE: 'Resolveu em parte',
  NAO_RESOLVEU: 'Não resolveu',
};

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
  prazo?: string;
  resultado?: ResultadoIntervencao;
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
  prazo?: string;
}

export interface AtualizarStatusIntervencaoRequest {
  status: StatusIntervencao;
  dataConclusao?: string;
  resultado?: ResultadoIntervencao;
}

/** No dia do prazo ainda não venceu. */
export function prazoVencido(i: { status: StatusIntervencao; prazo?: string }, hoje: string): boolean {
  return i.status !== 'CONCLUIDA' && !!i.prazo && i.prazo < hoje;
}
