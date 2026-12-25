import { dataLocal, formatarDataBr } from '../../../shared/utils/datas';
import { labelSerie } from '../../../shared/utils/rotulos';
import { Component, Inject, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { forkJoin } from 'rxjs';
import { MAT_BOTTOM_SHEET_DATA, MatBottomSheetRef } from '@angular/material/bottom-sheet';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { AlunoService } from '../../../core/services/aluno.service';
import { ObservacaoService } from '../../../core/services/observacao.service';
import { IntervencaoService } from '../../../core/services/intervencao.service';
import { AuthService } from '../../../core/services/auth.service';
import { Acompanhamento, AlunoResponse, HistoricoAluno, MatriculaAlunoResponse } from '../../../core/models/aluno.model';
import { ObservacaoResponse } from '../../../core/models/observacao.model';
import { IntervencaoResponse } from '../../../core/models/intervencao.model';
import { TurmaResponse } from '../../../core/models/turma.model';
import { AlunoTrocarTurmaDialogComponent } from '../aluno-trocar-turma-dialog/aluno-trocar-turma-dialog.component';
import { AlunoDialogComponent } from '../aluno-dialog/aluno-dialog.component';
import { salvarArquivo, slugArquivo } from '../../../shared/utils/download';

interface TimelineItem {
  tipo: 'obs' | 'int';
  data: string;
  obs?: ObservacaoResponse;
  int?: IntervencaoResponse;
}

export interface AlunoDetalheData {
  aluno: AlunoResponse;
  turmas: TurmaResponse[];
  isSecretaria: boolean;
  idInstituicao: number;
}

@Component({
  selector: 'app-aluno-detalhe',
  standalone: false,
  templateUrl: './aluno-detalhe.component.html',
  styleUrl: './aluno-detalhe.component.scss',
})
export class AlunoDetalheComponent implements OnInit {

  aluno: AlunoResponse;
  turmas: TurmaResponse[];
  isSecretaria: boolean;
  idInstituicao: number;
  atualizando = false;
  baixandoPdf = false;
  historico: HistoricoAluno | null = null;
  historicoTurmas: MatriculaAlunoResponse[] = [];
  carregandoTurmas = false;
  timeline: TimelineItem[] = [];
  carregandoTimeline = false;

  acompanhamento?: Acompanhamento;

  constructor(
    @Inject(MAT_BOTTOM_SHEET_DATA) data: AlunoDetalheData,
    private sheetRef: MatBottomSheetRef<AlunoDetalheComponent>,
    private alunoService: AlunoService,
    private obsService: ObservacaoService,
    private intervencaoService: IntervencaoService,
    private authService: AuthService,
    private router: Router,
    private dialog: MatDialog,
    private snack: MatSnackBar,
  ) {
    this.aluno = data.aluno;
    this.turmas = data.turmas;
    this.isSecretaria = data.isSecretaria;
    this.idInstituicao = data.idInstituicao;
  }

  ngOnInit(): void {
    if (!this.isSecretaria) {
      this.alunoService.acompanhamento(this.aluno.id).subscribe({
        next: a => { this.acompanhamento = a; },
      });
    }
    this.alunoService.historico(this.aluno.id).subscribe({
      next: h => { this.historico = h; },
    });
    this.carregandoTurmas = true;
    this.alunoService.historicoTurmas(this.aluno.id).subscribe({
      next: lista => { this.historicoTurmas = lista; this.carregandoTurmas = false; },
      error: () => { this.carregandoTurmas = false; }
    });
    if (this.isProfessor) {
      this.carregarTimeline();
    }
  }

  carregarTimeline(): void {
    this.carregandoTimeline = true;
    forkJoin({
      obs: this.obsService.listar(this.idInstituicao),
      int: this.intervencaoService.listar(this.idInstituicao),
    }).subscribe({
      next: ({ obs, int }) => {
        const obsDoAluno = obs.filter(o => o.sujeitos.some(s => s.idAluno === this.aluno.id));
        const obsIds = new Set(obsDoAluno.map(o => o.id));
        const intDoAluno = int.filter(i => obsIds.has(i.idObservacao));

        this.timeline = [
          ...obsDoAluno.map(o => ({ tipo: 'obs' as const, data: o.dataObservacao, obs: o })),
          ...intDoAluno.map(i => ({ tipo: 'int' as const, data: i.dataIntervencao, int: i })),
        ]
          .sort((a, b) => dataLocal(b.data)!.getTime() - dataLocal(a.data)!.getTime())
          .slice(0, 20);

        this.carregandoTimeline = false;
      },
      error: () => { this.carregandoTimeline = false; }
    });
  }

  /** Laranja ou vermelho em algum anel e nenhuma intervenção aberta. */
  get pedeAcao(): boolean {
    const a = this.acompanhamento;
    if (!a || a.comportamento.emAcompanhamento || this.aluno.statusAluno !== 'ATIVO') return false;
    return [a.comportamento, ...a.aprendizagem.disciplinas]
      .some(x => x.situacao === 'LARANJA' || x.situacao === 'VERMELHO');
  }

  abrirIntervencao(): void {
    this.sheetRef.dismiss();
    this.router.navigate(['/intervencoes'], {
      queryParams: { observacao: this.acompanhamento!.comportamento.idObservacaoPrincipal, aluno: this.aluno.id }
    });
  }

  get isOrientador(): boolean {
    return this.authService.getUsuarioLogado()?.role === 'ORIENTADOR';
  }

  get isProfessor(): boolean {
    return this.authService.getUsuarioLogado()?.role === 'PROFESSOR';
  }

  novaObservacao(): void {
    this.sheetRef.dismiss();
    this.router.navigate(['/observacoes'], {
      queryParams: { novaObservacao: 'true', idAluno: this.aluno.id }
    });
  }

  verObservacoes(): void {
    this.sheetRef.dismiss();
    this.router.navigate(['/observacoes'], {
      queryParams: { filtroAluno: this.aluno.id, nomeAluno: this.aluno.nomeAluno }
    });
  }

  get nomeTurmaAtual(): string {
    if (this.aluno.idTurma) {
      return this.turmas.find(t => t.id === this.aluno.idTurma)?.nomeTurma ?? '—';
    }
    return this.historicoTurmas.find(m => m.statusMatricula === 'ATIVA')?.nomeTurma ?? '—';
  }

  calcularIdade(dataNascimento?: string): string {
    if (!dataNascimento) return '—';
    const anos = Math.floor(
      (Date.now() - new Date(dataNascimento).getTime()) / (365.25 * 24 * 60 * 60 * 1000)
    );
    return `${anos} anos`;
  }

  formatarData(dataIso: string): string {
    return formatarDataBr(dataIso);
  }

  transferir(): void {
    if (!confirm(`Marcar "${this.aluno.nomeAluno}" como transferido?`)) return;
    this.atualizando = true;
    this.alunoService.transferir(this.aluno.id).subscribe({
      next: (atualizado) => {
        this.aluno = atualizado;
        this.snack.open('Aluno transferido.', '', { duration: 3000 });
        this.atualizando = false;
        this.sheetRef.dismiss({ atualizado: true });
      },
      error: () => {
        this.snack.open('Erro ao transferir.', 'Fechar', { duration: 4000 });
        this.atualizando = false;
      }
    });
  }

  desativar(): void {
    if (!confirm(`Desativar "${this.aluno.nomeAluno}"?`)) return;
    this.atualizando = true;
    this.alunoService.desativar(this.aluno.id).subscribe({
      next: (atualizado) => {
        this.aluno = atualizado;
        this.snack.open('Aluno desativado.', '', { duration: 3000 });
        this.atualizando = false;
        this.sheetRef.dismiss({ atualizado: true });
      },
      error: () => {
        this.snack.open('Erro ao desativar.', 'Fechar', { duration: 4000 });
        this.atualizando = false;
      }
    });
  }

  trocarTurma(): void {
    const ref = this.dialog.open(AlunoTrocarTurmaDialogComponent, {
      width: '380px',
      data: { aluno: this.aluno, turmas: this.turmas, idInstituicao: this.idInstituicao }
    });
    ref.afterClosed().subscribe(trocou => {
      if (trocou) this.sheetRef.dismiss({ atualizado: true });
    });
  }

  editar(): void {
    const ref = this.dialog.open(AlunoDialogComponent, {
      width: '480px',
      data: { idInstituicao: this.idInstituicao, aluno: this.aluno }
    });
    ref.afterClosed().subscribe(ok => {
      if (ok) this.sheetRef.dismiss({ atualizado: true });
    });
  }

  reativar(): void {
    if (!confirm(`Reativar "${this.aluno.nomeAluno}"?`)) return;
    this.atualizando = true;
    this.alunoService.reativar(this.aluno.id).subscribe({
      next: (atualizado) => {
        this.aluno = atualizado;
        this.snack.open('Aluno reativado.', '', { duration: 3000 });
        this.atualizando = false;
        this.sheetRef.dismiss({ atualizado: true });
      },
      error: () => {
        this.snack.open('Erro ao reativar.', 'Fechar', { duration: 4000 });
        this.atualizando = false;
      }
    });
  }

  imprimirFicha(): void {
    const turma = this.nomeTurmaAtual;
    const dataNasc = this.aluno.dataNascimentoAluno
      ? this.formatarData(this.aluno.dataNascimentoAluno) + ' · ' + this.calcularIdade(this.aluno.dataNascimentoAluno)
      : '—';
    const responsavel = this.aluno.nomeResponsavel ?? '—';
    const telefone = this.aluno.telefoneResponsavel ?? '—';
    const html = `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="UTF-8">
<title>Ficha do Aluno — ${this.aluno.nomeAluno}</title>
<style>
  body{font-family:Arial,sans-serif;margin:40px;color:#111;font-size:14px}
  h1{font-size:20px;margin-bottom:4px}
  .sub{color:#555;font-size:12px;margin-bottom:24px}
  table{width:100%;border-collapse:collapse;margin-top:16px}
  td{padding:8px 12px;border-bottom:1px solid #ddd;vertical-align:top}
  td:first-child{font-weight:600;width:160px;color:#444}
  .badge{display:inline-block;padding:2px 10px;border-radius:12px;font-size:12px;font-weight:700;
    background:${this.aluno.statusAluno==='ATIVO'?'#dcfce7':'#fee2e2'};
    color:${this.aluno.statusAluno==='ATIVO'?'#166534':'#991b1b'}}
  .footer{margin-top:32px;font-size:11px;color:#999;border-top:1px solid #eee;padding-top:8px}
  @media print{body{margin:20px}}
</style></head><body>
<h1>Ficha do Aluno</h1>
<div class="sub">Gerado em ${new Date().toLocaleDateString('pt-BR', {day:'2-digit',month:'long',year:'numeric'})}</div>
<table>
  <tr><td>Nome</td><td>${this.aluno.nomeAluno}</td></tr>
  <tr><td>Matrícula</td><td>${this.aluno.matriculaAluno}</td></tr>
  <tr><td>Status</td><td><span class="badge">${this.aluno.statusAluno}</span></td></tr>
  <tr><td>Turma</td><td>${turma}</td></tr>
  <tr><td>Data de nascimento</td><td>${dataNasc}</td></tr>
  <tr><td>Cadastrado em</td><td>${this.formatarData(this.aluno.criadoEm)}</td></tr>
  <tr><td>Responsável</td><td>${responsavel}</td></tr>
  <tr><td>Telefone</td><td>${telefone}</td></tr>
  ${this.historico ? `<tr><td>Observações</td><td>${this.historico.totalObservacoes}</td></tr>
  <tr><td>Intervenções</td><td>${this.historico.totalIntervencoes}</td></tr>` : ''}
</table>
<div class="footer">Plataforma Pedagógica — documento gerado automaticamente</div>
<script>window.onload=()=>{window.print();}</script>
</body></html>`;
    const w = window.open('', '_blank', 'width=700,height=900');
    if (w) { w.document.write(html); w.document.close(); }
  }

  labelSerie(serie: string): string {
    return labelSerie(serie);
  }

  baixarHistoricoPdf(): void {
    this.baixandoPdf = true;
    this.alunoService.baixarHistoricoPdf(this.aluno.id).subscribe({
      next: (blob) => {
        salvarArquivo(blob, `historico-${slugArquivo(this.aluno.nomeAluno)}.pdf`);
        this.baixandoPdf = false;
      },
      error: () => {
        this.baixandoPdf = false;
        this.snack.open('Não foi possível gerar o PDF do histórico.', 'Fechar', { duration: 4000 });
      }
    });
  }

  fechar(): void {
    this.sheetRef.dismiss();
  }
}
