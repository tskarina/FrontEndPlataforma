/** Paletas de cores. As variáveis de cada uma ficam em styles.scss (html[data-paleta]). */
export const PALETAS = [
  { chave: 'salvia', nome: 'Verde sálvia', principal: '#0F6E56', fundo: '#F6F7F4' },
  { chave: 'azul', nome: 'Azul', principal: '#1F5FA8', fundo: '#F4F7FB' },
  { chave: 'lilas', nome: 'Lilás', principal: '#6D4BB0', fundo: '#F8F6FB' },
  { chave: 'areia', nome: 'Areia', principal: '#7A5236', fundo: '#FAF7F2' },
] as const;

export type Paleta = typeof PALETAS[number]['chave'];

const CHAVE = 'paleta';
const PADRAO: Paleta = 'salvia';

/** A escolha fica neste aparelho, como o tema claro/noturno. */
export function paletaSalva(): Paleta {
  const salva = localStorage.getItem(CHAVE);
  return PALETAS.find(p => p.chave === salva)?.chave ?? PADRAO;
}

export function aplicarPaleta(paleta: Paleta): void {
  localStorage.setItem(CHAVE, paleta);
  if (paleta === PADRAO) document.documentElement.removeAttribute('data-paleta');
  else document.documentElement.setAttribute('data-paleta', paleta);
}
