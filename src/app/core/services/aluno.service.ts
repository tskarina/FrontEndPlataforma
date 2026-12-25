import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Acompanhamento, AlunoResponse, CriarAlunoRequest, HistoricoAluno, MatriculaAlunoResponse } from '../models/aluno.model';

@Injectable({ providedIn: 'root' })
export class AlunoService {
  private readonly api = `${environment.apiUrl}/alunos`;

  constructor(private http: HttpClient) {}

  listar(idInstituicao: number): Observable<AlunoResponse[]> {
    return this.http.get<AlunoResponse[]>(`${this.api}?idInstituicao=${idInstituicao}`);
  }

  buscar(id: number): Observable<AlunoResponse> {
    return this.http.get<AlunoResponse>(`${this.api}/${id}`);
  }

  criar(dados: CriarAlunoRequest): Observable<AlunoResponse> {
    return this.http.post<AlunoResponse>(this.api, dados);
  }

  desativar(id: number): Observable<AlunoResponse> {
    return this.http.patch<AlunoResponse>(`${this.api}/${id}/desativar`, {});
  }

  transferir(id: number): Observable<AlunoResponse> {
    return this.http.patch<AlunoResponse>(`${this.api}/${id}/transferir`, {});
  }

  mudarTurma(id: number, idTurma: number): Observable<AlunoResponse> {
    return this.http.patch<AlunoResponse>(`${this.api}/${id}/turma`, { idTurma });
  }

  atualizar(id: number, dados: { nomeAluno: string; matriculaAluno: string; dataNascimentoAluno?: string; nomeResponsavel?: string; telefoneResponsavel?: string }): Observable<AlunoResponse> {
    return this.http.put<AlunoResponse>(`${this.api}/${id}`, dados);
  }

  baixarHistoricoPdf(id: number): Observable<Blob> {
    return this.http.get(`${this.api}/${id}/historico/pdf`, { responseType: 'blob' });
  }

  reativar(id: number): Observable<AlunoResponse> {
    return this.http.patch<AlunoResponse>(`${this.api}/${id}/reativar`, {});
  }

  listarPorTurma(idTurma: number): Observable<AlunoResponse[]> {
    return this.http.get<AlunoResponse[]>(`${this.api}?idTurma=${idTurma}`);
  }

  acompanhamento(id: number): Observable<Acompanhamento> {
    return this.http.get<Acompanhamento>(`${this.api}/${id}/acompanhamento`);
  }

  historico(id: number): Observable<HistoricoAluno> {
    return this.http.get<HistoricoAluno>(`${this.api}/${id}/historico`);
  }

  historicoTurmas(id: number): Observable<MatriculaAlunoResponse[]> {
    return this.http.get<MatriculaAlunoResponse[]>(`${this.api}/${id}/turmas`);
  }
}
