import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { HeaderComponent } from '../../../common/header/header.component';
import { TablasComponent } from '../../../common/tablas/tablas.component';
import { SelectorPeriodoComponent } from '../../../common/selector-periodo/selector-periodo.component';
import { CapturasService } from '../../../services/capturas.service';

/**
 * Las tablas de las áreas del usuario en el periodo escogido, con su estado.
 * Desde aquí se abre cada tabla para diligenciarla.
 */
@Component({
  selector: 'app-mis-tablas',
  templateUrl: './mis-tablas.component.html',
  styleUrls: ['../reporte-comun.scss'],
  standalone: true,
  imports: [CommonModule, HeaderComponent, TablasComponent, SelectorPeriodoComponent]
})
export class MisTablasComponent {

  titulo = 'Mis tablas';
  periodo: any = null;
  datos: any[] = [];
  resumen: { estado: string; texto: string; total: number }[] = [];
  columnasFiltro = ['Área', 'Estado', 'Indicador'];
  titulos = [
    { clave: 'titulo', alias: 'Tabla', alinear: 'izquierda' },
    { clave: 'indicador', alias: 'Indicador', alinear: 'izquierda' },
    { clave: 'area', alias: 'Área', alinear: 'izquierda' },
    { clave: 'estado_texto', alias: 'Estado', alinear: 'centrado' },
    { clave: 'nivel', alias: 'En revisión de', alinear: 'izquierda' },
    { clave: 'ultima_actividad', alias: 'Última actividad', alinear: 'centrado' },
  ];
  acciones = [{ id: 'abrir', label: 'Abrir tabla', icono: '/assets/images/asg-mis-tablas.png' }];

  constructor(private capturasService: CapturasService, private router: Router) {}

  alCambiarPeriodo(periodo: any): void {
    this.periodo = periodo;
    this.capturasService.misTablas(periodo.id).subscribe((r: any) => {
      // La tabla del proyecto trabaja con dato.id: aquí es la plantilla
      this.datos = (r.body as any[]).map(d => ({ ...d, id: d.id_plantilla }));
      const orden = ['sin_iniciar', 'borrador', 'devuelta', 'en_revision', 'aprobada'];
      this.resumen = orden
        .map(e => ({ estado: e, texto: this.datos.find(d => d.estado === e)?.estado_texto || '', total: this.datos.filter(d => d.estado === e).length }))
        .filter(x => x.total > 0);
    });
  }

  clicAccion(evento: any): void {
    if (evento.accion === 'abrir') {
      this.router.navigate(['/reporte/captura', evento.registro.id_plantilla, this.periodo.id]);
    }
  }
}
