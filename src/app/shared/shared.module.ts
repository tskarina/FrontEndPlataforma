import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { ConfirmDialogComponent } from './confirm-dialog/confirm-dialog.component';
import { AvatarComponent } from './avatar/avatar.component';

@NgModule({
  declarations: [ConfirmDialogComponent, AvatarComponent],
  imports: [CommonModule, MatDialogModule, MatButtonModule],
  exports: [ConfirmDialogComponent, AvatarComponent],
})
export class SharedModule {}
