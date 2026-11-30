import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ProdutosSupermercadoPage } from './produtos-supermercado.page';

describe('ProdutosSupermercadoPage', () => {
  let component: ProdutosSupermercadoPage;
  let fixture: ComponentFixture<ProdutosSupermercadoPage>;

  beforeEach(() => {
    fixture = TestBed.createComponent(ProdutosSupermercadoPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
