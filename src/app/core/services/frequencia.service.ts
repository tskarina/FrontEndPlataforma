import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface LinhaChamada {
  id?: number;
  idAluno: number;
  nomeAluno: string;
  presente: boolean;
  justificada: boolean;
  motivo?: string;
}

export interface Chamada {
  data: string;
  lancada: boolean;
  podeEditar: boolean;
  alunos: LinhaChamada[];
}

export interface Falta {
  id: number;
  data: string;
  justificada: boolean;
  motivo?: string;
}

export interface FrequenciaAluno {
  dias: number;
  faltas: number;
  justificadas: number;
  percentual?: number;
  ausencias: Falta[];
}

@Injectable({ providedIn: 'root' })
export class FrequenciaService {
  private readonly api = environment.apiUrl;

  constructor(private http: HttpClient) {}

  chamada(idTurma: number, data: string): Observable<Chamada> {
    return this.http.get<Chamada>(`${this.api}/turmas/${idTurma}/chamada`, { params: { data } });
  }

  /** `faltas`: ids de quem faltou; os demais ficam presentes. */
  lancar(idTurma: number, data: string, faltas: number[]): Observable<Chamada> {
    return this.http.put<Chamada>(`${this.api}/turmas/${idTurma}/chamada`, { data, faltas });
  }

  apagar(idTurma: number, data: string): Observable<void> {
    return this.http.delete<void>(`${this.api}/turmas/${idTurma}/chamada`, { params: { data } });
  }

  doAluno(idAluno: number): Observable<FrequenciaAluno> {
    return this.http.get<FrequenciaAluno>(`${this.api}/alunos/${idAluno}/frequencia`);
  }

  justificar(idAluno: number, idFalta: number, justificada: boolean, motivo?: string): Observable<Falta> {
    return this.http.patch<Falta>(`${this.api}/alunos/${idAluno}/frequencia/${idFalta}`, { justificada, motivo });
  }
}
