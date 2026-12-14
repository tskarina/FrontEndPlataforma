import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, of } from 'rxjs';
import { catchError, map, shareReplay } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { UsuarioService } from './usuario.service';

export interface MeuAvatar {
  id: number;
  nome: string;
  avatar: string | null;
}

/**
 * Fotos de perfil (pedidas com o token, por isso viram "blob:" URLs) e o avatar
 * de quem está logado, para a barra lateral se atualizar quando a pessoa troca.
 */
@Injectable({ providedIn: 'root' })
export class FotoPerfilService {
  private readonly cache = new Map<string, Observable<string | null>>();
  private readonly meu$ = new BehaviorSubject<MeuAvatar | null>(null);
  readonly meuAvatar$ = this.meu$.asObservable();

  constructor(private http: HttpClient, private usuarioService: UsuarioService) {}

  /** URL para a foto de uma pessoa; a chave inclui a versão, então foto nova = pedido novo. */
  urlFoto(idUsuario: number, avatar: string): Observable<string | null> {
    const chave = `${idUsuario}:${avatar}`;
    let obs = this.cache.get(chave);
    if (!obs) {
      const versao = avatar.split(':')[1] ?? '0';
      obs = this.http.get(`${environment.apiUrl}/usuarios/${idUsuario}/foto?v=${versao}`, { responseType: 'blob' }).pipe(
        map(blob => URL.createObjectURL(blob)),
        catchError(() => of(null)),
        shareReplay(1)
      );
      this.cache.set(chave, obs);
    }
    return obs;
  }

  carregarMeu(): void {
    this.usuarioService.me().subscribe({
      next: u => this.meu$.next({ id: u.id, nome: u.nomeUsuario, avatar: u.avatar ?? null }),
      error: () => this.meu$.next(null)
    });
  }

  atualizarMeu(parcial: Partial<MeuAvatar>): void {
    const atual = this.meu$.value;
    if (atual) this.meu$.next({ ...atual, ...parcial });
  }

  limpar(): void {
    this.meu$.next(null);
  }
}
