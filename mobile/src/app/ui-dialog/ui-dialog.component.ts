import { CommonModule } from '@angular/common';
import { Component, HostListener, OnDestroy } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Subscription } from 'rxjs';
import { UiDialogService, UiDialogState } from './ui-dialog.service';

@Component({
  selector: 'app-ui-dialog',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './ui-dialog.component.html',
  styleUrls: ['./ui-dialog.component.scss'],
})
export class UiDialogComponent implements OnDestroy {
  readonly state$ = this.dialogs.state$;
  inputValue = '';
  private readonly subscription: Subscription;

  constructor(private dialogs: UiDialogService) {
    this.subscription = this.state$.subscribe(state => {
      this.inputValue = state?.input?.value || '';
    });
  }

  confirmar(state: UiDialogState, value: string | boolean | null) {
    this.dialogs.dismiss(value === '__input__' ? this.inputValue : value);
  }

  fechar() {
    this.dialogs.dismiss(null);
  }

  @HostListener('document:keydown.escape')
  aoPressionarEscape() {
    this.fechar();
  }

  ngOnDestroy() {
    this.subscription.unsubscribe();
  }
}
