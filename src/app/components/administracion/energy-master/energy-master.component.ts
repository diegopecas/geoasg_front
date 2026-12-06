import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import Swal from 'sweetalert2';
import { HeaderComponent } from '../../../common/header/header.component';
import { IntegracionesService } from '../../../services/integraciones.service';
import { mensajeError } from '../../../services/crud-base.service';

/** Conexión con Energy Master: simulada mientras el banco entrega la API real. */
@Component({
  selector: 'app-energy-master',
  templateUrl: './energy-master.component.html',
  styleUrls: ['../../reporte/reporte-comun.scss'],
  standalone: true,
  imports: [CommonModule, FormsModule, HeaderComponent]
})
export class EnergyMasterComponent implements OnInit {

  titulo = 'Energy Master';
  regresar = '/administracion/datos-maestros';
  model: any = null;
  tokenNuevo = '';

  constructor(private servicio: IntegracionesService) { }

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.servicio.obtener('energy_master').subscribe({
      next: (r: any) => {
        this.model = { ...r.body, activo: r.body.activo == 1 };
        this.tokenNuevo = '';
      },
      error: (e: any) => Swal.fire('Error', mensajeError(e, 'No se pudo cargar'), 'error')
    });
  }

  guardar(): void {
    this.servicio.guardar('energy_master', { ...this.model, secreto: this.tokenNuevo }).subscribe({
      next: () => {
        Swal.fire('Listo', 'La configuración quedó guardada.', 'success');
        this.cargar();
      },
      error: (e: any) => Swal.fire('Error', mensajeError(e, 'No se pudo guardar'), 'error')
    });
  }
}
