/** Textos amigáveis para valores internos do sistema (enums da API). */

const SERIES: Record<string, string> = {
  BERCARIO: 'Berçário', MATERNAL_I: 'Maternal I', MATERNAL_II: 'Maternal II',
  JARDIM_I: 'Jardim I', JARDIM_II: 'Jardim II',
  PRIMEIRO_ANO: '1º ano (Fundamental)', SEGUNDO_ANO: '2º ano (Fundamental)',
  TERCEIRO_ANO: '3º ano (Fundamental)', QUARTO_ANO: '4º ano (Fundamental)',
  QUINTO_ANO: '5º ano (Fundamental)', SEXTO_ANO: '6º ano (Fundamental)',
  SETIMO_ANO: '7º ano (Fundamental)', OITAVO_ANO: '8º ano (Fundamental)',
  NONO_ANO: '9º ano (Fundamental)',
  PRIMEIRO_ANO_MEDIO: '1º ano (Médio)', SEGUNDO_ANO_MEDIO: '2º ano (Médio)',
  TERCEIRO_ANO_MEDIO: '3º ano (Médio)',
};

export function labelSerie(serie: string | null | undefined): string {
  if (!serie) return '';
  return SERIES[serie] ?? serie;
}
