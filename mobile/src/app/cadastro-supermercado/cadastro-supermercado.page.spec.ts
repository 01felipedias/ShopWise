import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CadastroSupermercadoPage } from './cadastro-supermercado.page';

describe('CadastroSupermercadoPage', () => {
  let component: CadastroSupermercadoPage;
  let fixture: ComponentFixture<CadastroSupermercadoPage>;

  beforeEach(() => {
    fixture = TestBed.createComponent(CadastroSupermercadoPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
