import { ResultadoIntervencao } from './intervencao.model';

export interface AlunoResponse {
  id: number;
  idInstituicao: number;
  nomeAluno: string;
  matriculaAluno: string;
  dataNascimentoAluno?: string;
  statusAluno: string;
  idTurma?: number;
  nomeResponsavel?: string;
  telefoneResponsavel?: string;
  criadoEm: string;
}

export interface HistoricoAluno {
  idAluno: number;
  totalObservacoes: number;
  totalIntervencoes: number;
  observacoes: ObservacaoHistorico[];
}

export interface ObservacaoHistorico {
  id: number;
  categoria: 'COMPORTAMENTO' | 'APRENDIZAGEM' | 'SAUDE';
  dataObservacao: string;
  descricao: string;
  intervencoes: IntervencaoHistorico[];
}

export interface IntervencaoHistorico {
  id: number;
  descricao: string;
  status: 'ABERTA' | 'EM_ANDAMENTO' | 'CONCLUIDA';
  dataIntervencao: string;
  prazo?: string;
  resultado?: ResultadoIntervencao;
  /** Como o aluno estava quando ela foi aberta. Para o professor, só o comportamento. */
  situacaoInicial?: Situacao;
}

export interface MatriculaAlunoResponse {
  idTurma: number;
  nomeTurma: string;
  serie: string;
  dataMatricula: string;
  dataEncerramento?: string;
  statusMatricula: 'ATIVA' | 'ENCERRADA';
}

export interface CriarAlunoRequest {
  idInstituicao: number;
  nomeAluno: string;
  matriculaAluno: string;
  idTurma: number;
  dataNascimentoAluno?: string;
  nomeResponsavel?: string;
  telefoneResponsavel?: string;
}

export type Situacao = 'SEM_DADOS' | 'VERDE' | 'AMARELO' | 'LARANJA' | 'VERMELHO';

export interface AcompanhamentoComportamento {
  situacao: Situacao;
  positivas: number;
  atencao: number;
  preocupantes: number;
  urgentes: number;
  semClassificacao: number;
  /** Quantas pessoas fizeram os registros que pedem atenção. */
  autores: number;
  dias: number;
  emAcompanhamento: boolean;
  idObservacaoPrincipal?: number;
  /** Da mais antiga à mais nova. */
  registros: RegistroAtitudinal[];
}

export interface RegistroAtitudinal {
  id: number;
  data: string;
  /** Ausente nas observações de antes da classificação. */
  nivel?: 'POSITIVA' | 'ATENCAO' | 'PREOCUPANTE' | 'URGENTE';
  descricao: string;
  autor?: string;
}

export interface DisciplinaAcompanhada {
  idDisciplina: number;
  nome: string;
  bimestre: number | null;
  valor: number | null;
  anterior: number | null;
  emQueda: boolean;
  situacao: Situacao;
  /** Do 1º ao 4º bimestre, só os que têm nota. */
  notas: { bimestre: number; valor: number }[];
}

export interface AcompanhamentoAprendizagem {
  seAplica: boolean;
  disciplinas: DisciplinaAcompanhada[];
}

export interface AcompanhamentoFrequencia {
  situacao: Situacao;
  dias: number;
  faltas: number;
  justificadas: number;
  percentual?: number;
  /** Dias de chamada a partir dos quais há cor. */
  minimoDias: number;
}

export interface AlunoMapa {
  idAluno: number;
  nomeAluno: string;
  situacao: Situacao;
  acompanhamento: Acompanhamento;
}

export interface Acompanhamento {
  aprendizagem: AcompanhamentoAprendizagem;
  frequencia: AcompanhamentoFrequencia;
  idAluno: number;
  comportamento: AcompanhamentoComportamento;
}
