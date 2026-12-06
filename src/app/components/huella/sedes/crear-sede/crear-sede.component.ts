import { AfterViewInit, Component, ElementRef, OnDestroy, OnInit, ViewChild, ViewEncapsulation } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import Swal from 'sweetalert2';
import * as L from 'leaflet';
import { HeaderComponent } from '../../../../common/header/header.component';
import { SedesService } from '../../../../services/sedes.service';
import { mensajeError } from '../../../../services/crud-base.service';
import { crearMapa, marcador } from '../../../../common/mapa/mapa.util';

/** Sede con su ubicación: se puede escribir la coordenada o hacer clic en el mapa. */
@Component({
  selector: 'app-crear-sede',
  templateUrl: './crear-sede.component.html',
  styleUrls: ['../../../reporte/reporte-comun.scss', '../../huella-mapa.scss'],
  encapsulation: ViewEncapsulation.None,
  standalone: true,
  imports: [CommonModule, FormsModule, HeaderComponent]
})
export class CrearSedeComponent implements OnInit, AfterViewInit, OnDestroy {

  @ViewChild('mapa') mapaRef!: ElementRef<HTMLDivElement>;

  titulo = 'Crear sede';
  accion = '';
  regresar = '/huella/sedes';
  tipos = [
    { codigo: 'oficina', nombre: 'Oficina' },
    { codigo: 'sede_administrativa', nombre: 'Sede administrativa' },
    { codigo: 'centro_datos', nombre: 'Centro de datos' },
    { codigo: 'otro', nombre: 'Otro' }
  ];

  model: any = { id: null, codigo: '', nombre: '', tipo: 'oficina', ciudad: '', departamento: '', direccion: '', latitud: null, longitud: null, geometria: '', codigo_externo: '', activo: true };

  private mapa?: L.Map;
  private punto?: L.CircleMarker;

  constructor(private servicio: SedesService, private route: ActivatedRoute, private router: Router) { }

  ngOnInit(): void {
    this.route.params.subscribe(params => {
      this.accion = params['accion'];
      if (this.accion !== 'crear') {
        this.titulo = 'Editar sede';
        this.servicio.obtenerPorId(params['id']).subscribe({
          next: (response: any) => {
            const r = response.body;
            this.model = { ...this.model, ...r, activo: r.activo == 1, geometria: r.geometria ? (typeof r.geometria === 'string' ? r.geometria : JSON.stringify(r.geometria)) : '' };
            this.pintarPunto(true);
          },
          error: () => Swal.fire('Error', 'No se pudo cargar la sede', 'error')
        });
      }
    });
  }

  ngAfterViewInit(): void {
    this.mapa = crearMapa(this.mapaRef.nativeElement);
    this.mapa.on('click', (e: L.LeafletMouseEvent) => {
      this.model.latitud = Number(e.latlng.lat.toFixed(6));
      this.model.longitud = Number(e.latlng.lng.toFixed(6));
      this.pintarPunto(false);
    });
    this.pintarPunto(true);
    setTimeout(() => this.mapa?.invalidateSize(), 200);
  }

  ngOnDestroy(): void {
    this.mapa?.remove();
  }

  /** Dibuja el punto cuando cambian las coordenadas escritas. */
  pintarPunto(centrar: boolean): void {
    if (!this.mapa) return;
    this.punto?.remove();
    const lat = Number(this.model.latitud);
    const lng = Number(this.model.longitud);
    if (this.model.latitud === null || this.model.latitud === '' || isNaN(lat) || isNaN(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return;
    this.punto = marcador(lat, lng).addTo(this.mapa);
    if (centrar) this.mapa.setView([lat, lng], 14);
  }

  guardar() {
    if (!this.model.codigo?.trim() || !this.model.nombre?.trim()) {
      Swal.fire('Advertencia', 'Código y nombre son obligatorios', 'warning');
      return;
    }
    const datos = { ...this.model, geometria: this.model.geometria?.trim() || null };
    const peticion = this.accion === 'crear' ? this.servicio.crear(datos) : this.servicio.actualizar(datos);
    peticion.subscribe({
      next: () => {
        Swal.fire('Listo', 'La sede quedó guardada.', 'success');
        this.volver();
      },
      error: (error: any) => Swal.fire('Error', mensajeError(error, 'No se pudo guardar.'), 'error')
    });
  }

  volver() {
    this.router.navigate([this.regresar]);
  }
}
