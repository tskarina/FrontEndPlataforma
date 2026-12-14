/** Formas abstratas que a pessoa pode usar no perfil (arquivos em public/avatars). */
export const FORMAS: string[] = Array.from({ length: 12 }, (_, i) => `abstrato-${String(i + 1).padStart(2, '0')}`);

/** Cores do círculo das iniciais. Guardadas como "cor:<chave>". */
export const CORES: { chave: string; nome: string; fundo: string; texto: string }[] = [
  { chave: 'verde',     nome: 'Verde',     fundo: '#0F6E56', texto: '#E1F5EE' },
  { chave: 'azul',      nome: 'Azul',      fundo: '#185FA5', texto: '#E6F1FB' },
  { chave: 'terracota', nome: 'Terracota', fundo: '#993C1D', texto: '#FAECE7' },
  { chave: 'violeta',   nome: 'Violeta',   fundo: '#534AB7', texto: '#EEEDFE' },
  { chave: 'ambar',     nome: 'Âmbar',     fundo: '#854F0B', texto: '#FAEEDA' },
  { chave: 'rosa',      nome: 'Rosa',      fundo: '#993556', texto: '#FBEAF0' },
  { chave: 'oliva',     nome: 'Oliva',     fundo: '#3B6D11', texto: '#EAF3DE' },
  { chave: 'grafite',   nome: 'Grafite',   fundo: '#444441', texto: '#F1EFE8' },
];

export function corDoAvatar(avatar: string | null | undefined) {
  if (!avatar?.startsWith('cor:')) return null;
  return CORES.find(c => c.chave === avatar.substring(4)) ?? null;
}

export function urlForma(chave: string): string {
  return `/avatars/${chave}.svg`;
}

export function iniciaisDe(nome: string | null | undefined): string {
  const partes = (nome ?? '').trim().split(/\s+/).filter(Boolean);
  if (partes.length === 0) return '?';
  const ultima = partes.length > 1 ? partes[partes.length - 1].charAt(0) : '';
  return (partes[0].charAt(0) + ultima).toUpperCase();
}
