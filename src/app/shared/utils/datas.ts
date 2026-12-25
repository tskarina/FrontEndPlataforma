/**
 * Datas sem horário vindas da API ("2026-08-12") são lidas pelo JavaScript como
 * meia-noite UTC — no Brasil isso vira o dia anterior. Estas funções leem a data
 * no fuso local.
 */
export function dataLocal(iso: string | null | undefined): Date | null {
  if (!iso) return null;
  const soData = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (soData) {
    return new Date(Number(soData[1]), Number(soData[2]) - 1, Number(soData[3]));
  }
  return new Date(iso);
}

/** "2026-08-12" → "12/08/2026" */
export function formatarDataBr(iso: string | null | undefined): string {
  const data = dataLocal(iso);
  return data ? data.toLocaleDateString('pt-BR') : '—';
}

/** Idade em anos completos a partir da data de nascimento. */
export function idadeEmAnos(nascimento: string | null | undefined): number | null {
  const data = dataLocal(nascimento);
  if (!data) return null;
  const hoje = new Date();
  let idade = hoje.getFullYear() - data.getFullYear();
  const aindaNaoFezAniversario =
    hoje.getMonth() < data.getMonth() ||
    (hoje.getMonth() === data.getMonth() && hoje.getDate() < data.getDate());
  if (aindaNaoFezAniversario) idade--;
  return idade;
}

/** Date → "2026-12-13" no fuso local (toISOString usaria UTC e, à noite, daria o dia seguinte). */
export function isoLocal(data: Date): string {
  const mes = String(data.getMonth() + 1).padStart(2, '0');
  const dia = String(data.getDate()).padStart(2, '0');
  return `${data.getFullYear()}-${mes}-${dia}`;
}

/** Data de hoje no fuso local, no formato da API. */
export function hojeIso(): string {
  return isoLocal(new Date());
}

export function daquiADias(dias: number): string {
  const data = new Date();
  data.setDate(data.getDate() + dias);
  return isoLocal(data);
}
