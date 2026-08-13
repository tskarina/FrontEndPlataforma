export interface AlunoResponse {
  id: number;
  idInstituicao: number;
  nomeAluno: string;
  matriculaAluno: string;
  dataNascimentoAluno?: string;
  statusAluno: string;
  idTurma?: number;
}

export interface CriarAlunoRequest {
  idInstituicao: number;
  nomeAluno: string;
  matriculaAluno: string;
  dataNascimentoAluno?: string;
}
