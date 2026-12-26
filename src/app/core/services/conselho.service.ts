import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Situacao } from '../models/aluno.model';
import { ResultadoIntervencao } from '../models/intervencao.model';

export interface AcaoConselho {
  data: string;
  descricao: string;
  status: 'ABERTA' | 'EM_ANDAMENTO' | 'CONCLUIDA';
  prazo?: string;
  resultado?: ResultadoIntervencao;
}

export interface LinhaConselho {
  idAluno: number;
  nomeAluno: string;
  situacao: Situacao;
  /** O que explica a situação, já em texto. */
  motivos: string[];
  feito: AcaoConselho[];
  encaminhamento?: string;
  encaminhadoPor?: string;
  encaminhadoEm?: string;
}

export interface Conselho {
  nomeTurma: string;
  serie: string;
  anoLetivo: string;
  bimestre: number;
  inicio: string;
  fim: string;
  emAndamento: boolean;
  alunos: LinhaConselho[];
}

@Injectable({ providedIn: 'root' })
export class ConselhoService {
  constructor(private http: HttpClient) {}

  /** Sem bimestre, a API abre o que está em andamento. */
  buscar(idTurma: number, bimestre?: number): Observable<Conselho> {
    return this.http.get<Conselho>(this.url(idTurma), { params: bimestre ? { bimestre } : {} });
  }

  pdf(idTurma: number, bimestre: number): Observable<Blob> {
    return this.http.get(`${this.url(idTurma)}/pdf`, { params: { bimestre }, responseType: 'blob' });
  }

  /** Texto vazio apaga. */
  encaminhar(idTurma: number, bimestre: number, idAluno: number, texto: string): Observable<Conselho> {
    return this.http.put<Conselho>(`${this.url(idTurma)}/${bimestre}/encaminhamentos/${idAluno}`, { texto });
  }

  mudarFim(idTurma: number, bimestre: number, fim: string): Observable<Conselho> {
    return this.http.put<Conselho>(`${this.url(idTurma)}/${bimestre}/fim`, { fim });
  }

  private url(idTurma: number): string {
    return `${environment.apiUrl}/turmas/${idTurma}/conselho`;
  }
}
