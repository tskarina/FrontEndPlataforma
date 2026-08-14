export interface TurmaResponse {
  id: number;
  idInstituicao: number;
  idAnoLetivo: number;
  serie: string;
  turno: string;
  nomeTurma: string;
  capacidadeMaxima?: number;
  criadoEm: string;
}

export interface CriarTurmaRequest {
  idInstituicao: number;
  idAnoLetivo: number;
  serie: string;
  turno: string;
  nomeTurma: string;
  capacidadeMaxima?: number;
}

export const SERIES_ESCOLARES: { valor: string; label: string }[] = [
  { valor: 'BERCARIO', label: 'Berçário' },
  { valor: 'MATERNAL_I', label: 'Maternal I' },
  { valor: 'MATERNAL_II', label: 'Maternal II' },
  { valor: 'JARDIM_I', label: 'Jardim I' },
  { valor: 'JARDIM_II', label: 'Jardim II' },
  { valor: 'PRIMEIRO_ANO', label: '1º Ano (EF)' },
  { valor: 'SEGUNDO_ANO', label: '2º Ano (EF)' },
  { valor: 'TERCEIRO_ANO', label: '3º Ano (EF)' },
  { valor: 'QUARTO_ANO', label: '4º Ano (EF)' },
  { valor: 'QUINTO_ANO', label: '5º Ano (EF)' },
  { valor: 'SEXTO_ANO', label: '6º Ano (EF)' },
  { valor: 'SETIMO_ANO', label: '7º Ano (EF)' },
  { valor: 'OITAVO_ANO', label: '8º Ano (EF)' },
  { valor: 'NONO_ANO', label: '9º Ano (EF)' },
  { valor: 'PRIMEIRO_ANO_MEDIO', label: '1º Ano (EM)' },
  { valor: 'SEGUNDO_ANO_MEDIO', label: '2º Ano (EM)' },
  { valor: 'TERCEIRO_ANO_MEDIO', label: '3º Ano (EM)' },
];

export const TURNOS_ESCOLARES: { valor: string; label: string }[] = [
  { valor: 'MANHA', label: 'Manhã' },
  { valor: 'TARDE', label: 'Tarde' },
  { valor: 'NOITE', label: 'Noite' },
  { valor: 'INTEGRAL', label: 'Integral' },
];
