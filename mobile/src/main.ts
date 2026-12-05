import { bootstrapApplication } from '@angular/platform-browser';
import { Router } from '@angular/router';
import { validarSessoesRestauradas, monitorarSessaoApi } from './app/validar-sessao';

import {
  RouteReuseStrategy,
  provideRouter,
  withComponentInputBinding,
  withPreloading,
  PreloadAllModules,
} from '@angular/router';

import {
  provideHttpClient
} from '@angular/common/http';

import {
  IonicRouteStrategy,
  provideIonicAngular
} from '@ionic/angular';

import { restaurarTokensSessao } from './app/tokens-sessao';
import { sincronizarSacola } from './app/shopwise-mobile';
import { AppComponent } from './app/app.component';
import { routes } from './app/app.routes';


void restaurarTokensSessao().then(() => validarSessoesRestauradas()).then(() => sincronizarSacola()).then(() => bootstrapApplication(AppComponent, {

  providers: [

    {
      provide: RouteReuseStrategy,
      useClass: IonicRouteStrategy
    },

    provideIonicAngular(),

    provideHttpClient(),

    provideRouter(
      routes,
      withPreloading(PreloadAllModules),
      withComponentInputBinding()
    ),

  ],

})).then(app => {
  monitorarSessaoApi(rota => { void app.injector.get(Router).navigateByUrl(rota, { replaceUrl: true }); });
}).catch(() => console.error('ShopWise: falha ao iniciar o aplicativo.'));
