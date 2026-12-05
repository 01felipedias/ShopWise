import { Component } from '@angular/core';
import { IonApp, IonRouterOutlet } from '@ionic/angular';
import { UiDialogComponent } from './ui-dialog/ui-dialog.component';

@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  imports: [IonApp, IonRouterOutlet, UiDialogComponent],
})
export class AppComponent {
  constructor() {}
}
