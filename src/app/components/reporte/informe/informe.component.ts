import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import Swal from 'sweetalert2';
import { HeaderComponent } from '../../../common/header/header.component';
import { TablasComponent } from '../../../common/tablas/tablas.component';
import { SelectorPeriodoComponent } from '../../../common/selector-periodo/selector-periodo.component';
import { CapturasService } from '../../../services/capturas.service';
import { InformesService } from '../../../services/informes.service';
import { mensajeError } from '../../../services/crud-base.service';

/**
 * Informe de gestión: estado de las tablas y sus textos, generación del Word
 * y descarga de los informes generados. El texto de cada tabla se genera con
 * IA y se ajusta desde la tabla.
 */
@Component({
  selector: 'app-informe',
  templateUrl: './informe.component.html',
  styleUrls: ['../reporte-comun.scss'],
  standalone: true,
  imports: [CommonModule, HeaderComponent, TablasComponent, SelectorPeriodoComponent]
})
export class InformeComponent {

  titulo = 'Informe de gestión';
  periodo: any = null;
  tablas: any[] = [];
  informes: any[] = [];
  aprobadas = 0;
  conTexto = 0;
  generando = false;

  titulosTablas = [
    { clave: 'titulo', alias: 'Tabla', alinear: 'izquierda' },
    { clave: 'area', alias: 'Área', alinear: 'izquierda' },
    { clave: 'estado_texto', alias: 'Estado', alinear: 'centrado' },
    { clave: 'narrativa', alias: 'Texto del informe', alinear: 'centrado' },
  ];
  accionesTablas = [{ id: 'abrir', label: 'Ver tabla y su texto', icono: '/assets/images/asg-informe-word.png' }];
  titulosInformes = [
    { clave: 'titulo', alias: 'Informe', alinear: 'izquierda' },
    { clave: 'estado', alias: 'Estado', alinear: 'centrado' },
    { clave: 'usuario', alias: 'Generado por', alinear: 'izquierda' },
  ];
  accionesInformes = [{ id: 'descargar', label: 'Descargar Word', icono: '/assets/images/asg-informe-word.png' }];

  constructor(
    private capturasService: CapturasService,
    private informesService: InformesService,
    private router: Router
  ) {}

  alCambiarPeriodo(periodo: any): void {
    this.periodo = periodo;
    this.cargar();
  }

  cargar(): void {
    this.capturasService.avance(this.periodo.id).subscribe((r: any) => {
      this.tablas = (r.body.detalle as any[]).map(d => ({ ...d, id: d.id_plantilla }));
      this.aprobadas = this.tablas.filter(t => t.estado === 'aprobada').length;
      this.conTexto = this.tablas.filter(t => t.narrativa !== 'Sin texto').length;
    });
    this.informesService.obtenerPorPeriodo(this.periodo.id).subscribe((r: any) => (this.informes = r.body));
  }

  async generar(): Promise<void> {
    const pendientes = this.tablas.length - this.aprobadas;
    if (pendientes > 0) {
      const { isConfirmed } = await Swal.fire({
        title: 'Hay tablas sin aprobar',
        text: `${pendientes} tabla(s) aún no están aprobadas. El informe se genera igual y las marca como pendientes.`,
        icon: 'question',
        showCancelButton: true,
        confirmButtonText: 'Generar borrador',
        cancelButtonText: 'Cancelar',
        confirmButtonColor: 'var(--color-principal, #D98A46)'
      });
      if (!isConfirmed) {
        return;
      }
    }
    this.generando = true;
    this.informesService.generar(this.periodo.id).subscribe({
      next: (r: any) => {
        this.generando = false;
        this.cargar();
        this.descargar({ id: r.id, titulo: r.titulo });
      },
      error: (e: any) => {
        this.generando = false;
        Swal.fire('Error', mensajeError(e, 'No se pudo generar el informe'), 'error');
      }
    });
  }

  descargar(informe: any): void {
    this.informesService.descargar(informe.id).subscribe({
      next: (blob: Blob) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = (informe.titulo || 'Informe').replace(/[^\p{L}\p{N} _.-]/gu, '') + '.docx';
        a.click();
        URL.revokeObjectURL(url);
      },
      error: () => Swal.fire('Error', 'No se pudo descargar el informe', 'error')
    });
  }

  clicTabla(evento: any): void {
    if (evento.accion === 'abrir') {
      this.router.navigate(['/reporte/captura', evento.registro.id_plantilla, this.periodo.id], { queryParams: { desde: 'informe' } });
    }
  }

  clicInforme(evento: any): void {
    if (evento.accion === 'descargar') {
      this.descargar(evento.registro);
    }
  }
}
