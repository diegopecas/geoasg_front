import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import Swal from 'sweetalert2';
import { HeaderComponent } from '../../../../common/header/header.component';
import { IndicadoresClaveService } from '../../../../services/indicadores-clave.service';
import { PlantillasTablaService } from '../../../../services/plantillas-tabla.service';
import { mensajeError } from '../../../../services/crud-base.service';

/**
 * Indicador del tablero: de qué tabla, fila y columna sale el dato.
 * En las tablas con los años en columnas solo se escoge la fila, y en las de
 * años en filas solo la columna. Si se deja vacía, se suman todas.
 */
@Component({
  selector: 'app-crear-indicador-clave',
  templateUrl: './crear-indicador-clave.component.html',
  standalone: true,
  imports: [CommonModule, FormsModule, HeaderComponent]
})
export class CrearIndicadorClaveComponent implements OnInit {

  titulo = 'Crear indicador clave';
  accion = '';
  regresar = '/configuracion-reporte/indicadores-clave';
  plantillas: any[] = [];
  sentidos = [
    { codigo: 'sube_mejor', nombre: 'Mejor si sube' },
    { codigo: 'baja_mejor', nombre: 'Mejor si baja' },
    { codigo: 'neutro', nombre: 'Sin sentido (solo informativo)' }
  ];
  model: any = { id: null, codigo: '', nombre: '', descripcion: '', id_plantilla: '', id_fila: '', id_columna: '', unidad: '', decimales: 1, sentido: 'neutro', meta: null, anio_meta: null, orden: 0, activo: true };

  constructor(
    private servicio: IndicadoresClaveService,
    private plantillasService: PlantillasTablaService,
    private route: ActivatedRoute,
    private router: Router
  ) { }

  ngOnInit(): void {
    this.plantillasService.obtenerEstructura().subscribe((r: any) => (this.plantillas = r.body));
    this.route.params.subscribe(params => {
      this.accion = params['accion'];
      if (this.accion !== 'crear') {
        this.titulo = 'Editar indicador clave';
        this.servicio.obtenerPorId(params['id']).subscribe({
          next: (response: any) => {
            const r = response.body;
            this.model = { ...this.model, ...r, id_fila: r.id_fila || '', id_columna: r.id_columna || '', activo: r.activo == 1 };
          },
          error: () => Swal.fire('Error', 'No se pudo cargar el indicador', 'error')
        });
      }
    });
  }

  get plantilla(): any {
    return this.plantillas.find(p => p.id === this.model.id_plantilla);
  }

  get pideFila(): boolean {
    return !!this.plantilla && this.plantilla.eje_anios !== 'filas';
  }

  get pideColumna(): boolean {
    return !!this.plantilla && this.plantilla.eje_anios !== 'columnas';
  }

  alCambiarTabla(): void {
    this.model.id_fila = '';
    this.model.id_columna = '';
    if (!this.model.unidad && this.plantilla?.unidad) this.model.unidad = this.plantilla.unidad;
  }

  guardar() {
    if (!this.model.codigo?.trim() || !this.model.nombre?.trim() || !this.model.id_plantilla) {
      Swal.fire('Advertencia', 'Código, nombre y tabla son obligatorios', 'warning');
      return;
    }
    const peticion = this.accion === 'crear' ? this.servicio.crear(this.model) : this.servicio.actualizar(this.model);
    peticion.subscribe({
      next: () => {
        Swal.fire('Listo', 'El indicador quedó guardado.', 'success');
        this.volver();
      },
      error: (error: any) => Swal.fire('Error', mensajeError(error, 'No se pudo guardar.'), 'error')
    });
  }

  volver() {
    this.router.navigate([this.regresar]);
  }
}
