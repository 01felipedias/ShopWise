import { ComponentFixture, TestBed } from '@angular/core/testing';
import { LoginSupermercadoPage } from './login-supermercado.page';

describe('LoginSupermercadoPage', () => {
  let component: LoginSupermercadoPage;
  let fixture: ComponentFixture<LoginSupermercadoPage>;

  beforeEach(() => {
    fixture = TestBed.createComponent(LoginSupermercadoPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
