import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators, AbstractControl, ValidationErrors } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { UsuarioService, UsuarioResponse } from '../../../core/services/usuario.service';

function senhasIguais(control: AbstractControl): ValidationErrors | null {
  const nova = control.get('novaSenha')?.value;
  const confirmar = control.get('confirmarSenha')?.value;
  return nova && confirmar && nova !== confirmar ? { senhasDivergentes: true } : null;
}

@Component({
  selector: 'app-perfil',
  standalone: false,
  templateUrl: './perfil.component.html',
  styleUrl: './perfil.component.scss'
})
export class PerfilComponent implements OnInit {
  usuario: UsuarioResponse | null = null;
  carregando = true;
  salvando = false;

  mostrarAtual = false;
  mostrarNova = false;
  mostrarConfirmar = false;

  formSenha: FormGroup;

  constructor(
    private fb: FormBuilder,
    private usuarioService: UsuarioService,
    private snack: MatSnackBar
  ) {
    this.formSenha = this.fb.group({
      senhaAtual: ['', Validators.required],
      novaSenha: ['', [Validators.required, Validators.minLength(8)]],
      confirmarSenha: ['', Validators.required]
    }, { validators: senhasIguais });
  }

  ngOnInit(): void {
    this.usuarioService.me().subscribe({
      next: (data) => { this.usuario = data; this.carregando = false; },
      error: () => { this.carregando = false; }
    });
  }

  labelCargo(cargo: string): string {
    const m: Record<string, string> = {
      PROFESSOR: 'Professor(a)',
      COORDENADOR: 'Coordenador(a)',
      ORIENTADOR: 'Orientador(a)',
      DIRETOR: 'Diretor(a)',
      SECRETARIA: 'Secretaria'
    };
    return m[cargo] ?? cargo;
  }

  alterarSenha(): void {
    if (this.formSenha.invalid) return;
    this.salvando = true;
    const { senhaAtual, novaSenha } = this.formSenha.value;
    this.usuarioService.alterarSenha({ senhaAtual, novaSenha }).subscribe({
      next: () => {
        this.snack.open('Senha alterada com sucesso!', '', { duration: 3000 });
        this.formSenha.reset();
        this.salvando = false;
      },
      error: () => {
        this.snack.open('Erro ao alterar senha. Verifique a senha atual.', 'Fechar', { duration: 5000 });
        this.salvando = false;
      }
    });
  }
}
