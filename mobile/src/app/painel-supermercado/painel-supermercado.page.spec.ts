import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PainelSupermercadoPage } from './painel-supermercado.page';

describe('PainelSupermercadoPage', () => {
  let component: PainelSupermercadoPage;
  let fixture: ComponentFixture<PainelSupermercadoPage>;

  beforeEach(() => {
    fixture = TestBed.createComponent(PainelSupermercadoPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
