import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import Swal from 'sweetalert2';
import { HeaderComponent } from '../../../../common/header/header.component';
import { PeriodosReporteService } from '../../../../services/periodos-reporte.service';
import { mensajeError } from '../../../../services/crud-base.service';
import { FechaInputComponent } from '../../../../common/fecha-input/fecha-input.component';

@Component({
  selector: 'app-crear-periodo',
  templateUrl: './crear-periodo.component.html',
  standalone: true,
  imports: [CommonModule, FormsModule, HeaderComponent, FechaInputComponent]
})
export class CrearPeriodoComponent implements OnInit {

  titulo = 'Crear periodo';
  accion = '';
  regresar = '/configuracion-reporte/periodos';
  editable = true;

  model: any = { id: null, anio: null, nombre: '', fecha_limite_captura: null, estado: 'abierto', es_historico: false };

  constructor(
    private servicio: PeriodosReporteService,
    private route: ActivatedRoute,
    private router: Router
  ) { }

  ngOnInit(): void {

    this.route.params.subscribe(params => {
      this.accion = params['accion'];
      if (this.accion !== 'crear') {
        this.titulo = 'Editar periodo';
        this.servicio.obtenerPorId(params['id']).subscribe({
          next: (response: any) => (this.model = { ...this.model, ...response.body }),
          error: () => Swal.fire('Error', 'No se pudo cargar el registro', 'error')
        });
      }
    });
  }

  guardar() {
    if (!this.model.anio || !this.model.nombre?.trim()) {
      Swal.fire('Advertencia', 'Año y nombre son obligatorios', 'warning');
      return;
    }
    const peticion = this.accion === 'crear' ? this.servicio.crear(this.model) : this.servicio.actualizar(this.model);
    peticion.subscribe({
      next: () => {
        Swal.fire('Listo', 'La información quedó guardada.', 'success');
        this.volver();
      },
      error: (error: any) => Swal.fire('Error', mensajeError(error, 'No se pudo guardar.'), 'error')
    });
  }

  estados = [
    { valor: 'abierto', texto: 'Abierto' },
    { valor: 'cerrado', texto: 'Cerrado' }
  ];

  volver() {
    this.router.navigate([this.regresar]);
  }
}
