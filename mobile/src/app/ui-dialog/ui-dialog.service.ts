import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

export interface UiDialogAction {
  text: string;
  value: string | boolean | null;
  style?: 'neutral' | 'primary' | 'danger';
}

export interface UiDialogState {
  title: string;
  message: string;
  kind: 'confirm' | 'prompt' | 'success' | 'notice' | 'choose';
  input?: { label: string; value: string; type?: 'text' | 'number' };
  actions: UiDialogAction[];
}

@Injectable({ providedIn: 'root' })
export class UiDialogService {
  private readonly stateSubject = new BehaviorSubject<UiDialogState | null>(null);
  readonly state$ = this.stateSubject.asObservable();
  private resolveCurrent?: (value: unknown) => void;

  confirm(title: string, message: string, confirmText = 'Confirmar', cancelText = 'Cancelar', danger = false): Promise<boolean> {
    return this.open<boolean>({
      title, message, kind: 'confirm',
      actions: [
        { text: cancelText, value: false, style: 'neutral' },
        { text: confirmText, value: true, style: danger ? 'danger' : 'primary' },
      ],
    });
  }

  prompt(title: string, message: string, label: string, value = '', type: 'text' | 'number' = 'text', confirmText = 'Salvar'): Promise<string | null> {
    return this.open<string | null>({
      title, message, kind: 'prompt', input: { label, value, type },
      actions: [
        { text: 'Cancelar', value: null, style: 'neutral' },
        { text: confirmText, value: '__input__', style: 'primary' },
      ],
    });
  }

  notice(title: string, message: string, buttonText = 'Entendi'): Promise<void> {
    return this.open<void>({ title, message, kind: 'notice', actions: [{ text: buttonText, value: true, style: 'primary' }] });
  }

  success(title: string, message: string, buttonText = 'Continuar'): Promise<void> {
    return this.open<void>({ title, message, kind: 'success', actions: [{ text: buttonText, value: true, style: 'primary' }] });
  }

  choose(title: string, message: string, actions: UiDialogAction[]): Promise<string | null> {
    return this.open<string | null>({ title, message, kind: 'choose', actions });
  }

  dismiss(value: unknown): void {
    const resolve = this.resolveCurrent;
    this.resolveCurrent = undefined;
    this.stateSubject.next(null);
    resolve?.(value);
  }

  private open<T>(state: UiDialogState): Promise<T> {
    if (this.resolveCurrent) this.dismiss(null);
    return new Promise<T>(resolve => {
      this.resolveCurrent = resolve as (value: unknown) => void;
      this.stateSubject.next(state);
    });
  }
}
