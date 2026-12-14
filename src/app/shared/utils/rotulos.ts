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

/** Cargos da escola, na ordem em que aparecem nas telas. */
export const CARGOS: { valor: string; label: string; professor: boolean }[] = [
  { valor: 'PROFESSOR_SALA',         label: 'Professor(a) de sala',      professor: true },
  { valor: 'PROFESSOR_ESPECIALISTA', label: 'Professor(a) especialista', professor: true },
  { valor: 'PROFESSOR_AUXILIAR',     label: 'Professor(a) auxiliar',     professor: true },
  { valor: 'COORDENADOR',            label: 'Coordenação',               professor: false },
  { valor: 'ORIENTADOR',             label: 'Orientação',                professor: false },
  { valor: 'SECRETARIA',             label: 'Secretaria',                professor: false },
  { valor: 'DIRETOR',                label: 'Direção',                   professor: false },
];

export function labelCargo(cargo: string | null | undefined): string {
  return CARGOS.find(c => c.valor === cargo)?.label ?? cargo ?? '';
}
