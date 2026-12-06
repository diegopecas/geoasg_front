import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import Swal from 'sweetalert2';
import { HeaderComponent } from '../../common/header/header.component';
import { UsuariosService } from '../../services/usuarios.service';
import { mensajeError } from '../../services/crud-base.service';
import { AutenticacionService } from '../../services/autenticacion.service';
import * as QRCode from 'qrcode';

/** Mis datos (lectura), cambio de mi clave y segundo factor. */
@Component({
  selector: 'app-mi-perfil',
  templateUrl: './mi-perfil.component.html',
  styleUrls: ['../reporte/reporte-comun.scss'],
  standalone: true,
  imports: [CommonModule, FormsModule, HeaderComponent],
})
export class MiPerfilComponent implements OnInit {
  titulo = 'Mi Perfil';
  usuario: any = {};
  claveActual = '';
  claveNueva = '';
  claveConfirmacion = '';
  verClaves = false;

  // Segundo factor
  mfa: any = null;
  registro: any = null;
  qr = '';
  codigoMfa = '';

  constructor(private usuariosService: UsuariosService, private autenticacionService: AutenticacionService) {}

  ngOnInit(): void {
    try {
      this.usuario = JSON.parse(sessionStorage.getItem('usuario') || '{}');
    } catch {
      this.usuario = {};
    }
    this.cargarMfa();
  }

  cargarMfa(): void {
    this.autenticacionService.estadoMfa().subscribe((r: any) => (this.mfa = r.body));
  }

  iniciarMfa(): void {
    this.autenticacionService.iniciarMfa().subscribe({
      next: (r: any) => {
        this.registro = r;
        this.codigoMfa = '';
        QRCode.toDataURL(r.uri, { width: 220, margin: 1 }).then((url: string) => (this.qr = url));
      },
      error: (e: any) => Swal.fire('Error', mensajeError(e, 'No se pudo iniciar'), 'error')
    });
  }

  confirmarMfa(): void {
    this.autenticacionService.confirmarMfa(this.registro.mfa_token, (this.codigoMfa || '').replace(/\D/g, '')).subscribe({
      next: () => {
        Swal.fire('Listo', 'El segundo factor quedó activo. Desde ahora te pediremos el código al entrar.', 'success');
        this.registro = null;
        this.qr = '';
        this.cargarMfa();
      },
      error: (e: any) => Swal.fire('Error', mensajeError(e, 'Código incorrecto'), 'error')
    });
  }

  async desactivarMfa(): Promise<void> {
    const { value: clave } = await Swal.fire({
      title: 'Quitar el segundo factor',
      text: 'Escribe tu clave para confirmar',
      input: 'password',
      showCancelButton: true,
      confirmButtonText: 'Quitar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: 'var(--color-principal, #D98A46)'
    });
    if (!clave) return;
    this.autenticacionService.desactivarMfa(clave).subscribe({
      next: () => {
        Swal.fire('Listo', 'El segundo factor quedó desactivado.', 'success');
        this.cargarMfa();
      },
      error: (e: any) => Swal.fire('Error', mensajeError(e, 'No se pudo quitar'), 'error')
    });
  }

  get nombreCompleto(): string {
    const u = this.usuario;
    return [u.primer_nombre, u.segundo_nombre, u.primer_apellido, u.segundo_apellido].filter(x => x).join(' ');
  }

  cambiarClave(): void {
    if (!this.claveActual || !this.claveNueva) {
      Swal.fire('Advertencia', 'Escribe la clave actual y la nueva', 'warning');
      return;
    }
    if (this.claveNueva.length < 4) {
      Swal.fire('Advertencia', 'La clave nueva debe tener al menos 4 caracteres', 'warning');
      return;
    }
    if (this.claveNueva !== this.claveConfirmacion) {
      Swal.fire('Advertencia', 'La confirmación no coincide con la clave nueva', 'warning');
      return;
    }
    this.usuariosService.cambiarClave({ id: this.usuario.id, claveActual: this.claveActual, claveNueva: this.claveNueva }).subscribe({
      next: () => {
        Swal.fire('Listo', 'Tu clave quedó actualizada.', 'success');
        this.claveActual = this.claveNueva = this.claveConfirmacion = '';
      },
      error: (e: any) => Swal.fire('Error', mensajeError(e, 'No se pudo cambiar la clave'), 'error')
    });
  }
}
