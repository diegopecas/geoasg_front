import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import Swal from 'sweetalert2';
import { HeaderComponent } from '../../../../common/header/header.component';
import { EstandaresService } from '../../../../services/estandares.service';
import { mensajeError } from '../../../../services/crud-base.service';

@Component({
  selector: 'app-crear-estandar',
  templateUrl: './crear-estandar.component.html',
  standalone: true,
  imports: [CommonModule, FormsModule, HeaderComponent]
})
export class CrearEstandarComponent implements OnInit {

  titulo = 'Crear estándar';
  accion = '';
  regresar = '/configuracion-reporte/estandares';
  editable = true;

  model: any = { id: null, codigo: '', nombre: '' };

  constructor(
    private servicio: EstandaresService,
    private route: ActivatedRoute,
    private router: Router
  ) { }

  ngOnInit(): void {

    this.route.params.subscribe(params => {
      this.accion = params['accion'];
      if (this.accion !== 'crear') {
        this.titulo = 'Editar estándar';
        this.servicio.obtenerPorId(params['id']).subscribe({
          next: (response: any) => (this.model = { ...this.model, ...response.body }),
          error: () => Swal.fire('Error', 'No se pudo cargar el registro', 'error')
        });
      }
    });
  }

  guardar() {
    if (!this.model.codigo?.trim() || !this.model.nombre?.trim()) {
      Swal.fire('Advertencia', 'Código y nombre son obligatorios', 'warning');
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

  volver() {
    this.router.navigate([this.regresar]);
  }
}
