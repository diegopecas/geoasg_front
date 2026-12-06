import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import Swal from 'sweetalert2';
import { HeaderComponent } from '../../common/header/header.component';
import { TablasComponent } from '../../common/tablas/tablas.component';
import { NotificacionesService } from '../../services/notificaciones.service';
import { mensajeError } from '../../services/crud-base.service';

/** Avisos del usuario. Marcar como leídas va en una sola llamada para todas las seleccionadas. */
@Component({
  selector: 'app-notificaciones',
  templateUrl: './notificaciones.component.html',
  styleUrls: ['../reporte/reporte-comun.scss'],
  standalone: true,
  imports: [CommonModule, HeaderComponent, TablasComponent]
})
export class NotificacionesComponent implements OnInit {

  titulo = 'Notificaciones';
  datos: any[] = [];
  seleccionadas: any[] = [];
  titulos = [
    { clave: 'fecha', alias: 'Fecha', alinear: 'centrado', tipo: 'datetime' },
    { clave: 'tipo_texto', alias: 'Tipo', alinear: 'centrado' },
    { clave: 'titulo', alias: 'Aviso', alinear: 'izquierda' },
    { clave: 'mensaje', alias: 'Detalle', alinear: 'izquierda' },
    { clave: 'leida_texto', alias: 'Leída', alinear: 'centrado' }
  ];
  acciones = [{ id: 'abrir', label: 'Ir a la pantalla', iconoClase: 'fas fa-arrow-right' }];

  constructor(private servicio: NotificacionesService, private router: Router) { }

  ngOnInit(): void {
    this.cargar();
  }

  get noLeidas(): number {
    return this.datos.filter(d => d.leida == 0).length;
  }

  cargar(): void {
    this.servicio.obtenerTodas().subscribe((r: any) => (this.datos = r.body));
  }

  marcar(todas: boolean): void {
    const ids = this.seleccionadas.map(s => s.id);
    if (!todas && ids.length === 0) {
      Swal.fire('Advertencia', 'Selecciona los avisos', 'warning');
      return;
    }
    this.servicio.marcarLeidas(ids, todas).subscribe({
      next: () => {
        this.seleccionadas = [];
        this.cargar();
      },
      error: (e: any) => Swal.fire('Error', mensajeError(e, 'No se pudieron marcar'), 'error')
    });
  }

  clicAccion(evento: any): void {
    if (evento.accion !== 'abrir') return;
    const n = evento.registro;
    const ir = () => n.ruta && this.router.navigate([n.ruta]);
    if (n.leida == 0) {
      this.servicio.marcarLeidas([n.id]).subscribe({ next: ir, error: ir });
    } else {
      ir();
    }
  }
}
