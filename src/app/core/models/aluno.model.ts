export interface AlunoResponse {
  id: number;
  idInstituicao: number;
  nomeAluno: string;
  matriculaAluno: string;
  dataNascimentoAluno?: string;
  statusAluno: string;
}

export interface CriarAlunoRequest {
  idInstituicao: number;
  nomeAluno: string;
  matriculaAluno: string;
  dataNascimentoAluno?: string;
}
