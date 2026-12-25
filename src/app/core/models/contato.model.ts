export type MeioContato = 'PRESENCIAL' | 'TELEFONE' | 'MENSAGEM';

export const MEIOS: Record<MeioContato, string> = {
  PRESENCIAL: 'Presencial',
  TELEFONE: 'Telefone',
  MENSAGEM: 'Mensagem',
};

export interface ContatoFamilia {
  id: number;
  idAluno: number;
  idUsuario: number;
  nomeUsuario?: string;
  idIntervencao?: number;
  data: string;
  meio: MeioContato;
  comQuem: string;
  combinado: string;
  dataRetorno?: string;
  retornoFeitoEm?: string;
}

export interface CriarContatoRequest {
  data: string;
  meio: MeioContato;
  comQuem: string;
  combinado: string;
  dataRetorno?: string;
  idIntervencao?: number;
  /** Contato cujo retorno esta conversa cumpre. */
  idRetornoDe?: number;
}
