import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { HeaderComponent } from '../../../common/header/header.component';
import { TablasComponent } from '../../../common/tablas/tablas.component';
import { SelectorPeriodoComponent } from '../../../common/selector-periodo/selector-periodo.component';
import { CapturasService } from '../../../services/capturas.service';

/** Avance de cada área en el periodo y el detalle de cada tabla. */
@Component({
  selector: 'app-avance',
  templateUrl: './avance.component.html',
  styleUrls: ['../reporte-comun.scss', './avance.component.scss'],
  standalone: true,
  imports: [CommonModule, HeaderComponent, TablasComponent, SelectorPeriodoComponent]
})
export class AvanceComponent {

  titulo = 'Avance por área';
  periodo: any = null;
  areas: any[] = [];
  detalle: any[] = [];
  total = { total: 0, aprobada: 0, porcentaje: 0 };
  estados = [
    { clave: 'sin_iniciar', texto: 'Sin iniciar' },
    { clave: 'borrador', texto: 'Borrador' },
    { clave: 'devuelta', texto: 'Devuelta' },
    { clave: 'en_revision', texto: 'En revisión' },
    { clave: 'aprobada', texto: 'Aprobada' }
  ];
  columnasFiltro = ['Área', 'Estado', 'Narrativa'];
  titulos = [
    { clave: 'area', alias: 'Área', alinear: 'izquierda' },
    { clave: 'titulo', alias: 'Tabla', alinear: 'izquierda' },
    { clave: 'indicador', alias: 'Indicador', alinear: 'izquierda' },
    { clave: 'estado_texto', alias: 'Estado', alinear: 'centrado' },
    { clave: 'nivel', alias: 'En revisión de', alinear: 'izquierda' },
    { clave: 'narrativa', alias: 'Narrativa', alinear: 'centrado' },
  ];
  acciones = [{ id: 'abrir', label: 'Ver tabla', icono: '/assets/images/asg-mis-tablas.png' }];

  constructor(private capturasService: CapturasService, private router: Router) {}

  alCambiarPeriodo(periodo: any): void {
    this.periodo = periodo;
    this.capturasService.avance(periodo.id).subscribe((r: any) => {
      this.areas = r.body.areas;
      this.detalle = (r.body.detalle as any[]).map(d => ({ ...d, id: d.id_plantilla }));
      const total = this.areas.reduce((s, a) => s + a.total, 0);
      const aprobada = this.areas.reduce((s, a) => s + a.aprobada, 0);
      this.total = { total, aprobada, porcentaje: total ? Math.round(aprobada * 100 / total) : 0 };
    });
  }

  ancho(area: any, estado: string): number {
    return area.total ? (area[estado] * 100) / area.total : 0;
  }

  clicAccion(evento: any): void {
    if (evento.accion === 'abrir') {
      this.router.navigate(['/reporte/captura', evento.registro.id_plantilla, this.periodo.id]);
    }
  }
}
