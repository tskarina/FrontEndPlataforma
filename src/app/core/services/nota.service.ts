import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface DisciplinaNota {
  id: number;
  nome: string;
  podeEditar: boolean;
}

export interface NotaAluno {
  idAluno: number;
  nomeAluno: string;
  valor: number | null;
}

@Injectable({ providedIn: 'root' })
export class NotaService {
  private readonly api = `${environment.apiUrl}/turmas`;

  constructor(private http: HttpClient) {}

  disciplinas(idTurma: number): Observable<DisciplinaNota[]> {
    return this.http.get<DisciplinaNota[]>(`${this.api}/${idTurma}/notas/disciplinas`);
  }

  listar(idTurma: number, idDisciplina: number, bimestre: number): Observable<NotaAluno[]> {
    return this.http.get<NotaAluno[]>(`${this.api}/${idTurma}/notas`, { params: { idDisciplina, bimestre } });
  }

  lancar(idTurma: number, idDisciplina: number, bimestre: number,
         notas: { idAluno: number; valor: number | null }[]): Observable<NotaAluno[]> {
    return this.http.put<NotaAluno[]>(`${this.api}/${idTurma}/notas`, { idDisciplina, bimestre, notas });
  }
}
