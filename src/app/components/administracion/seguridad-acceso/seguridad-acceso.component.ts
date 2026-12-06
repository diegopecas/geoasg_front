import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import Swal from 'sweetalert2';
import { HeaderComponent } from '../../../common/header/header.component';
import { SeguridadAccesoService } from '../../../services/seguridad-acceso.service';
import { mensajeError } from '../../../services/crud-base.service';

/** Segundo factor obligatorio, avisos de vencimiento y correo de notificaciones. */
@Component({
  selector: 'app-seguridad-acceso',
  templateUrl: './seguridad-acceso.component.html',
  styleUrls: ['../../reporte/reporte-comun.scss'],
  standalone: true,
  imports: [CommonModule, FormsModule, HeaderComponent]
})
export class SeguridadAccesoComponent implements OnInit {

  titulo = 'Seguridad de acceso';
  regresar = '/administracion/datos-maestros';
  model: any = null;
  llaveNueva = '';

  constructor(private servicio: SeguridadAccesoService) { }

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.servicio.obtener().subscribe((r: any) => {
      const d = r.body;
      this.model = { ...d, mfa_obligatorio: d.mfa_obligatorio == 1, notificaciones_correo_activo: d.notificaciones_correo_activo == 1 };
      this.llaveNueva = '';
    });
  }

  async guardar(): Promise<void> {
    if (this.model.mfa_obligatorio && this.model.usuarios_con_mfa < this.model.usuarios_activos) {
      const { isConfirmed } = await Swal.fire({
        title: 'Segundo factor obligatorio',
        text: 'Quienes aún no lo tienen deberán configurarlo con su celular la próxima vez que entren.',
        icon: 'info', showCancelButton: true, confirmButtonText: 'Continuar', cancelButtonText: 'Cancelar',
        confirmButtonColor: 'var(--color-principal, #667eea)'
      });
      if (!isConfirmed) return;
    }
    this.servicio.guardar({ ...this.model, correo_api_key: this.llaveNueva }).subscribe({
      next: () => {
        Swal.fire('Listo', 'La configuración quedó guardada.', 'success');
        this.cargar();
      },
      error: (e: any) => Swal.fire('Error', mensajeError(e, 'No se pudo guardar'), 'error')
    });
  }

  probarCorreo(): void {
    this.servicio.probarCorreo().subscribe({
      next: () => Swal.fire('Enviado', 'Revisa tu correo.', 'success'),
      error: (e: any) => Swal.fire('No salió', mensajeError(e, 'No se pudo enviar el correo'), 'error')
    });
  }
}
