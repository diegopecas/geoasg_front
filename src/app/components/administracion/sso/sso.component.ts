import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import Swal from 'sweetalert2';
import { HeaderComponent } from '../../../common/header/header.component';
import { IntegracionesService } from '../../../services/integraciones.service';
import { mensajeError } from '../../../services/crud-base.service';

/** Inicio con Microsoft Entra ID: datos de la aplicación registrada por el banco. */
@Component({
  selector: 'app-sso',
  templateUrl: './sso.component.html',
  styleUrls: ['../../reporte/reporte-comun.scss'],
  standalone: true,
  imports: [CommonModule, FormsModule, HeaderComponent]
})
export class SsoComponent implements OnInit {

  titulo = 'Inicio con Microsoft';
  regresar = '/administracion/datos-maestros';
  model: any = null;
  secretoNuevo = '';

  constructor(private servicio: IntegracionesService) { }

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.servicio.obtener('entra_id').subscribe({
      next: (r: any) => {
        this.model = { ...r.body, activo: r.body.activo == 1 };
        this.secretoNuevo = '';
      },
      error: (e: any) => Swal.fire('Error', mensajeError(e, 'No se pudo cargar'), 'error')
    });
  }

  copiar(texto: string): void {
    navigator.clipboard?.writeText(texto).then(() => Swal.fire({ toast: true, position: 'top-end', timer: 1500, showConfirmButton: false, icon: 'success', title: 'Copiado' }));
  }

  guardar(): void {
    this.servicio.guardar('entra_id', { ...this.model, secreto: this.secretoNuevo }).subscribe({
      next: () => {
        Swal.fire('Listo', 'La configuración quedó guardada.', 'success');
        this.cargar();
      },
      error: (e: any) => Swal.fire('Error', mensajeError(e, 'No se pudo guardar'), 'error')
    });
  }
}
