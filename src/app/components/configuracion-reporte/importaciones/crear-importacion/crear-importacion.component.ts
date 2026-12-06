import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import Swal from 'sweetalert2';
import { HeaderComponent } from '../../../../common/header/header.component';
import { ImportacionesPlantillasService } from '../../../../services/importaciones-plantillas.service';
import { PlantillasTablaService } from '../../../../services/plantillas-tabla.service';
import { mensajeError } from '../../../../services/crud-base.service';

/**
 * Plantilla de importación: dice en qué hoja y celda de un libro de Excel del
 * banco está cada tabla del informe.
 * - Bloque: la tabla completa empieza en la celda (encabezados en esa fila,
 *   conceptos en esa columna), igual que en la tabla del sistema.
 * - Celda: un solo dato; se escoge la fila y la columna de la tabla.
 */
@Component({
  selector: 'app-crear-importacion',
  templateUrl: './crear-importacion.component.html',
  styleUrls: ['../../../reporte/reporte-comun.scss'],
  standalone: true,
  imports: [CommonModule, FormsModule, HeaderComponent]
})
export class CrearImportacionComponent implements OnInit {

  titulo = 'Crear plantilla de importación';
  accion = '';
  regresar = '/configuracion-reporte/importaciones';
  model: any = { id: null, codigo: '', nombre: '', descripcion: '', activo: true };
  mapeos: any[] = [];
  plantillas: any[] = [];
  private porId = new Map<string, any>();

  constructor(
    private servicio: ImportacionesPlantillasService,
    private plantillasService: PlantillasTablaService,
    private route: ActivatedRoute,
    private router: Router
  ) { }

  ngOnInit(): void {
    this.plantillasService.obtenerEstructura().subscribe((r: any) => {
      this.plantillas = r.body;
      this.porId = new Map(this.plantillas.map((p: any) => [p.id, p]));
    });
    this.route.params.subscribe(params => {
      this.accion = params['accion'];
      if (this.accion !== 'crear') {
        this.titulo = 'Editar plantilla de importación';
        this.servicio.obtenerPorId(params['id']).subscribe({
          next: (response: any) => {
            const r = response.body;
            this.mapeos = (r.mapeos || []).map((m: any) => ({ ...m, id_fila: m.id_fila || '', id_columna: m.id_columna || '' }));
            delete r.mapeos;
            this.model = { ...this.model, ...r, activo: r.activo == 1 };
          },
          error: () => Swal.fire('Error', 'No se pudo cargar la plantilla', 'error')
        });
      }
    });
  }

  plantilla(id: string): any {
    return this.porId.get(id);
  }

  /** Qué ejes pide el tipo celda según la forma de la tabla. */
  pideFila(m: any): boolean {
    const p = this.plantilla(m.id_plantilla);
    return m.tipo === 'celda' && !!p && p.eje_anios !== 'filas';
  }

  pideColumna(m: any): boolean {
    const p = this.plantilla(m.id_plantilla);
    return m.tipo === 'celda' && !!p && p.eje_anios !== 'columnas';
  }

  agregar(): void {
    const anterior = this.mapeos[this.mapeos.length - 1];
    this.mapeos.push({ tipo: 'bloque', hoja: anterior?.hoja || '', celda: '', id_plantilla: '', id_fila: '', id_columna: '', desfase_anio: 0, observacion: '' });
  }

  quitar(i: number): void {
    this.mapeos.splice(i, 1);
  }

  alCambiarTabla(m: any): void {
    m.id_fila = '';
    m.id_columna = '';
  }

  guardar() {
    if (!this.model.codigo?.trim() || !this.model.nombre?.trim()) {
      Swal.fire('Advertencia', 'Código y nombre son obligatorios', 'warning');
      return;
    }
    const datos = { ...this.model, mapeos: this.mapeos };
    const peticion = this.accion === 'crear' ? this.servicio.crear(datos) : this.servicio.actualizar(datos);
    peticion.subscribe({
      next: () => {
        Swal.fire('Listo', 'La plantilla de importación quedó guardada.', 'success');
        this.volver();
      },
      error: (error: any) => Swal.fire('Error', mensajeError(error, 'No se pudo guardar.'), 'error')
    });
  }

  descargarEjemplo(): void {
    this.servicio.libroEjemplo(this.model.id).subscribe({
      next: (blob: Blob) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `Ejemplo ${this.model.codigo}.xlsx`;
        a.click();
        URL.revokeObjectURL(url);
      },
      error: (e: any) => Swal.fire('Error', mensajeError(e, 'No se pudo generar el libro de ejemplo'), 'error')
    });
  }

  volver() {
    this.router.navigate([this.regresar]);
  }
}
