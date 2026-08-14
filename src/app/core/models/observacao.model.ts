export interface ObservacaoResponse {
  id: number;
  idInstituicao: number;
  idUsuario: number;
  idTurma: number;
  idDisciplina?: number;
  escopo: 'INDIVIDUAL' | 'TURMA';
  categoria: 'COMPORTAMENTO' | 'APRENDIZAGEM' | 'SAUDE';
  dataObservacao: string;
  descricao: string;
  criadoEm: string;
  atualizadoEm: string;
  sujeitos: SujeitoResponse[];
}

export interface SujeitoResponse {
  idAluno: number;
  nomeAluno: string;
  papel: 'PROTAGONISTA' | 'ENVOLVIDO';
}

export interface AtualizarObservacaoRequest {
  categoria: string;
  descricao: string;
}

export interface CriarObservacaoRequest {
  idInstituicao: number;
  idUsuario: number;
  idTurma: number;
  idDisciplina?: number;
  escopo: string;
  categoria: string;
  dataObservacao: string;
  descricao: string;
  sujeitos: { idAluno: number; papel: string }[];
}
