import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import Swal from 'sweetalert2';
import { HeaderComponent } from '../../../common/header/header.component';
import { TablasComponent } from '../../../common/tablas/tablas.component';
import { ExportacionesService } from '../../../services/exportaciones.service';
import { mensajeError } from '../../../services/crud-base.service';

/** Exporta toda la información del banco en un zip (cifras, catálogo, huella, informes y soportes). */
@Component({
  selector: 'app-exportacion',
  templateUrl: './exportacion.component.html',
  styleUrls: ['../../reporte/reporte-comun.scss'],
  standalone: true,
  imports: [CommonModule, HeaderComponent, TablasComponent]
})
export class ExportacionComponent implements OnInit {

  titulo = 'Exportar información';
  regresar = '/administracion/datos-maestros';
  datos: any[] = [];
  generando = false;
  titulos = [
    { clave: 'fecha', alias: 'Fecha', alinear: 'centrado', tipo: 'datetime' },
    { clave: 'tamano_mb', alias: 'Tamaño (MB)', alinear: 'derecha' },
    { clave: 'usuario', alias: 'Generada por', alinear: 'izquierda' }
  ];
  acciones = [{ id: 'descargar', label: 'Descargar zip', iconoClase: 'fas fa-download' }];

  constructor(private servicio: ExportacionesService) { }

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.servicio.obtenerTodas().subscribe((r: any) => (this.datos = r.body));
  }

  generar(): void {
    this.generando = true;
    this.servicio.generar().subscribe({
      next: (r: any) => {
        this.generando = false;
        this.cargar();
        this.descargar({ id: r.id, fecha: new Date().toISOString() });
      },
      error: (e: any) => {
        this.generando = false;
        Swal.fire('Error', mensajeError(e, 'No se pudo generar la exportación'), 'error');
      }
    });
  }

  descargar(registro: any): void {
    this.servicio.descargar(registro.id).subscribe({
      next: (blob: Blob) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `GeoASG exportacion ${String(registro.fecha).substring(0, 10)}.zip`;
        a.click();
        URL.revokeObjectURL(url);
      },
      error: () => Swal.fire('Error', 'No se pudo descargar', 'error')
    });
  }

  clicAccion(evento: any): void {
    if (evento.accion === 'descargar') this.descargar(evento.registro);
  }
}
