import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import Swal from 'sweetalert2';
import { HeaderComponent } from '../../../../common/header/header.component';
import { HuellaFactoresEmisionService } from '../../../../services/huella-factores-emision.service';
import { mensajeError } from '../../../../services/crud-base.service';

/** Factor de emisión: kg de CO2e por unidad de actividad. El alcance sale de la categoría. */
@Component({
  selector: 'app-crear-factor',
  templateUrl: './crear-factor.component.html',
  standalone: true,
  imports: [CommonModule, FormsModule, HeaderComponent]
})
export class CrearFactorComponent implements OnInit {

  titulo = 'Crear factor de emisión';
  accion = '';
  regresar = '/huella/factores';
  categorias: any[] = [];
  model: any = { id: null, codigo: '', nombre: '', categoria: '', unidad_actividad: '', factor: null, fuente: '', anio_vigencia: null, activo: true };

  constructor(private servicio: HuellaFactoresEmisionService, private route: ActivatedRoute, private router: Router) { }

  ngOnInit(): void {
    this.servicio.categorias().subscribe((r: any) => (this.categorias = r.body));
    this.route.params.subscribe(params => {
      this.accion = params['accion'];
      if (this.accion !== 'crear') {
        this.titulo = 'Editar factor de emisión';
        this.servicio.obtenerPorId(params['id']).subscribe({
          next: (response: any) => (this.model = { ...this.model, ...response.body, activo: response.body.activo == 1 }),
          error: () => Swal.fire('Error', 'No se pudo cargar el factor', 'error')
        });
      }
    });
  }

  get alcance(): string {
    const c = this.categorias.find(x => x.codigo === this.model.categoria);
    return c ? 'Alcance ' + c.alcance : '';
  }

  guardar() {
    if (!this.model.codigo?.trim() || !this.model.nombre?.trim() || !this.model.categoria || !this.model.unidad_actividad?.trim() || this.model.factor === null || this.model.factor === '') {
      Swal.fire('Advertencia', 'Código, nombre, categoría, unidad y factor son obligatorios', 'warning');
      return;
    }
    const datos = { ...this.model, factor: String(this.model.factor).replace(',', '.') };
    const peticion = this.accion === 'crear' ? this.servicio.crear(datos) : this.servicio.actualizar(datos);
    peticion.subscribe({
      next: () => {
        Swal.fire('Listo', 'El factor quedó guardado.', 'success');
        this.volver();
      },
      error: (error: any) => Swal.fire('Error', mensajeError(error, 'No se pudo guardar.'), 'error')
    });
  }

  volver() {
    this.router.navigate([this.regresar]);
  }
}
