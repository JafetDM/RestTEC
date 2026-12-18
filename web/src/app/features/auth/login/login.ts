import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { finalize } from 'rxjs';
import { mensajeErrorLogin } from '../../../core/auth/auth-errors';
import { AuthService } from '../../../core/auth/auth.service';

/**
 * Pantalla de inicio de sesión web para empleados (DUENO, ADMIN, CHEF).
 * Solo maneja el formulario y los estados de la vista; la autenticación vive en AuthService.
 */
@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule],
  templateUrl: './login.html',
  styleUrl: './login.scss',
})
export class Login {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected readonly form = inject(FormBuilder).nonNullable.group({
    correo: ['', [Validators.required, Validators.email, Validators.maxLength(254)]],
    contrasena: ['', [Validators.required, Validators.maxLength(128)]],
  });

  protected readonly cargando = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly mostrarContrasena = signal(false);
  protected readonly intentoEnviar = signal(false);

  /** Un campo muestra su error si ya fue tocado o si se intentó enviar el formulario. */
  protected mostrarError(campo: 'correo' | 'contrasena'): boolean {
    const control = this.form.controls[campo];
    return control.invalid && (control.touched || this.intentoEnviar());
  }

  protected alternarContrasena(): void {
    this.mostrarContrasena.update((visible) => !visible);
  }

  /** Vuelve a la ruta que se pidió antes del login (solo rutas internas); si no, al inicio del rol. */
  private destinoTrasLogin(): string {
    const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
    const esInterna = !!returnUrl && returnUrl.startsWith('/') && !returnUrl.startsWith('//');
    return esInterna && !returnUrl.startsWith('/login') ? returnUrl : this.auth.rutaInicio();
  }

  protected enviar(): void {
    this.intentoEnviar.set(true);
    if (this.form.invalid || this.cargando()) {
      this.form.markAllAsTouched();
      return;
    }

    this.error.set(null);
    this.cargando.set(true);
    this.form.disable();

    this.auth
      .login(this.form.getRawValue())
      .pipe(
        finalize(() => {
          this.cargando.set(false);
          this.form.enable();
        }),
      )
      .subscribe({
        next: () => void this.router.navigateByUrl(this.destinoTrasLogin()),
        error: (err: unknown) => {
          this.error.set(mensajeErrorLogin(err));
          // Se limpia la contraseña sin marcarla como error: la alerta ya explica qué pasó.
          this.intentoEnviar.set(false);
          this.form.controls.contrasena.reset();
        },
      });
  }
}
