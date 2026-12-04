import { Component as ComponenteTeste } from '@angular/core';
import { provideRouter as provideRouterTeste } from '@angular/router';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PainelSupermercadoPage } from './painel-supermercado.page';


@ComponenteTeste({
  standalone: true,
  template: ''
})
class LoginTesteComponent {}

describe('PainelSupermercadoPage', () => {
  let component: PainelSupermercadoPage;
  let fixture: ComponentFixture<PainelSupermercadoPage>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouterTeste([
        {
          path: 'login-supermercado',
          component: LoginTesteComponent
        }
      ])]
    });
    fixture = TestBed.createComponent(PainelSupermercadoPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
