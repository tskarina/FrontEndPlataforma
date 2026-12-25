import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { DashboardResponse } from '../../../core/models/dashboard.model';

@Injectable({ providedIn: 'root' })
export class DashboardService {

  private api = `${environment.apiUrl}/dashboard`;

  constructor(private http: HttpClient) {}

  /** "O que fazer hoje": pendências de quem está logado, conforme o cargo. */
  pendencias(): Observable<PendenciasResponse> {
    return this.http.get<PendenciasResponse>(`${this.api}/pendencias`);
  }

  resumo(idInstituicao: number): Observable<DashboardResponse> {
    return this.http.get<DashboardResponse>(`${this.api}?idInstituicao=${idInstituicao}`);
  }
}

export interface ExemploPendencia {
  id: number;
  nome: string;
  detalhe: string;
  rota: string;
  parametros: Record<string, string>;
}

export interface Pendencia {
  tipo: 'INTERVENCOES_PARADAS' | 'COMENTARIOS_DE_COLEGAS' | 'OBSERVACOES_DE_COLEGAS' | 'TURMAS_SEM_PROFESSOR'
      | 'ALUNOS_SEM_TURMA' | 'PEDIDOS_SENHA' | 'CONVITES_VENCENDO' | string;
  titulo: string;
  descricao: string;
  quantidade: number;
  prioridade: 'ALTA' | 'NORMAL';
  rota?: string;
  parametros: Record<string, string>;
  exemplos: ExemploPendencia[];
}

export interface PendenciasResponse {
  itens: Pendencia[];
}
