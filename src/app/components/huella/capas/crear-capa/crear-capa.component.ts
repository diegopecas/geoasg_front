import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import Swal from 'sweetalert2';
import { HeaderComponent } from '../../../../common/header/header.component';
import { GeovisorCapasService } from '../../../../services/geovisor-capas.service';
import { mensajeError } from '../../../../services/crud-base.service';

/**
 * Capa del geovisor. Los elementos llegan en un archivo GeoJSON (por ejemplo
 * exportado de QGIS); al subir uno nuevo reemplaza los elementos de la capa.
 */
@Component({
  selector: 'app-crear-capa',
  templateUrl: './crear-capa.component.html',
  standalone: true,
  imports: [CommonModule, FormsModule, HeaderComponent]
})
export class CrearCapaComponent implements OnInit {

  titulo = 'Crear capa';
  accion = '';
  regresar = '/huella/capas';
  model: any = { id: null, nombre: '', descripcion: '', color: '#2e7d32', orden: 0, activo: true };
  geojson: any = null;
  nombreArchivo = '';
  elementosActuales = 0;

  constructor(private servicio: GeovisorCapasService, private route: ActivatedRoute, private router: Router) { }

  ngOnInit(): void {
    this.route.params.subscribe(params => {
      this.accion = params['accion'];
      if (this.accion !== 'crear') {
        this.titulo = 'Editar capa';
        this.servicio.obtenerPorId(params['id']).subscribe({
          next: (response: any) => {
            const r = response.body;
            this.elementosActuales = r.geojson?.features?.length || 0;
            delete r.geojson;
            this.model = { ...this.model, ...r, activo: r.activo == 1 };
          },
          error: () => Swal.fire('Error', 'No se pudo cargar la capa', 'error')
        });
      }
    });
  }

  alEscogerArchivo(evento: Event): void {
    const input = evento.target as HTMLInputElement;
    const archivo = input.files?.[0];
    input.value = '';
    if (!archivo) return;
    if (archivo.size > 15 * 1024 * 1024) {
      Swal.fire('Archivo muy grande', 'El GeoJSON no puede pasar de 15 MB. Simplifica las geometrías en QGIS.', 'warning');
      return;
    }
    const lector = new FileReader();
    lector.onload = () => {
      try {
        const datos = JSON.parse(String(lector.result));
        if (datos?.type !== 'FeatureCollection' && datos?.type !== 'Feature') {
          throw new Error();
        }
        this.geojson = datos;
        this.nombreArchivo = archivo.name;
      } catch {
        Swal.fire('Archivo no válido', 'El archivo debe ser GeoJSON (FeatureCollection) con coordenadas en grados (EPSG:4326).', 'error');
      }
    };
    lector.readAsText(archivo);
  }

  get elementosNuevos(): number {
    return this.geojson?.type === 'Feature' ? 1 : (this.geojson?.features?.length || 0);
  }

  guardar() {
    if (!this.model.nombre?.trim()) {
      Swal.fire('Advertencia', 'El nombre es obligatorio', 'warning');
      return;
    }
    const datos = { ...this.model, ...(this.geojson ? { geojson: this.geojson } : {}) };
    const peticion = this.accion === 'crear' ? this.servicio.crear(datos) : this.servicio.actualizar(datos);
    peticion.subscribe({
      next: () => {
        Swal.fire('Listo', 'La capa quedó guardada.', 'success');
        this.volver();
      },
      error: (error: any) => Swal.fire('Error', mensajeError(error, 'No se pudo guardar.'), 'error')
    });
  }

  volver() {
    this.router.navigate([this.regresar]);
  }
}
