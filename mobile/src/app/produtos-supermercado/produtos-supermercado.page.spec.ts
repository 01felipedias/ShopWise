import { Component as ComponenteTeste } from '@angular/core';
import { provideRouter as provideRouterTeste } from '@angular/router';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ProdutosSupermercadoPage } from './produtos-supermercado.page';


@ComponenteTeste({
  standalone: true,
  template: ''
})
class LoginTesteComponent {}

describe('ProdutosSupermercadoPage', () => {
  let component: ProdutosSupermercadoPage;
  let fixture: ComponentFixture<ProdutosSupermercadoPage>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouterTeste([
        {
          path: 'login-supermercado',
          component: LoginTesteComponent
        }
      ])]
    });
    fixture = TestBed.createComponent(ProdutosSupermercadoPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
