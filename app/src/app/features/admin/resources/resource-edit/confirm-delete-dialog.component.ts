import { Component, inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';

interface IDialogData {
  title: string;
}

@Component({
  selector: 'ss-confirm-delete-dialog',
  standalone: true,
  imports: [MatDialogModule, MatButtonModule],
  template: `
    <h2 mat-dialog-title>Delete resource?</h2>
    <mat-dialog-content>
      <p class="dialog-body">Are you sure you want to delete <strong>{{ data.title }}</strong>? This cannot be undone.</p>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button [mat-dialog-close]="false">Cancel</button>
      <button mat-flat-button color="warn" [mat-dialog-close]="true">Delete</button>
    </mat-dialog-actions>
  `,
  styles: [`
    .dialog-body { font-size: 0.9rem; color: #374151; line-height: 1.6; }
  `]
})
export class ConfirmDeleteDialogComponent {
  public readonly dialogRef = inject(MatDialogRef<ConfirmDeleteDialogComponent>);
  public readonly data = inject<IDialogData>(MAT_DIALOG_DATA);
}
