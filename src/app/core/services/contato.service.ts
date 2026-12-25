import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ContatoFamilia, CriarContatoRequest } from '../models/contato.model';

@Injectable({ providedIn: 'root' })
export class ContatoService {
  constructor(private http: HttpClient) {}

  listar(idAluno: number): Observable<ContatoFamilia[]> {
    return this.http.get<ContatoFamilia[]>(this.api(idAluno));
  }

  registrar(idAluno: number, dados: CriarContatoRequest): Observable<ContatoFamilia> {
    return this.http.post<ContatoFamilia>(this.api(idAluno), dados);
  }

  concluirRetorno(idAluno: number, id: number): Observable<ContatoFamilia> {
    return this.http.patch<ContatoFamilia>(`${this.api(idAluno)}/${id}/retorno-feito`, {});
  }

  excluir(idAluno: number, id: number): Observable<void> {
    return this.http.delete<void>(`${this.api(idAluno)}/${id}`);
  }

  private api(idAluno: number): string {
    return `${environment.apiUrl}/alunos/${idAluno}/contatos`;
  }
}
