import { Component, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import Swal from 'sweetalert2';
import { HeaderComponent } from '../../../common/header/header.component';
import { TablasComponent } from '../../../common/tablas/tablas.component';
import { SelectorPeriodoComponent } from '../../../common/selector-periodo/selector-periodo.component';
import { CapturasService } from '../../../services/capturas.service';
import { mensajeError } from '../../../services/crud-base.service';

/**
 * Bandeja de aprobación: las tablas que esperan la revisión del usuario según
 * su nivel. Se aprueban o devuelven varias a la vez en una sola llamada al back.
 */
@Component({
  selector: 'app-aprobaciones',
  templateUrl: './aprobaciones.component.html',
  styleUrls: ['../reporte-comun.scss'],
  standalone: true,
  imports: [CommonModule, HeaderComponent, TablasComponent, SelectorPeriodoComponent]
})
export class AprobacionesComponent {

  @ViewChild(TablasComponent) tabla?: TablasComponent;

  titulo = 'Bandeja de aprobación';
  periodo: any = null;
  datos: any[] = [];
  seleccionados: any[] = [];
  columnasFiltro = ['Área', 'Nivel', 'Indicador'];
  titulos = [
    { clave: 'titulo', alias: 'Tabla', alinear: 'izquierda' },
    { clave: 'indicador', alias: 'Indicador', alinear: 'izquierda' },
    { clave: 'area', alias: 'Área', alinear: 'izquierda' },
    { clave: 'nivel', alias: 'Nivel', alinear: 'izquierda' },
    { clave: 'enviado_por', alias: 'Enviada por', alinear: 'izquierda' },
    { clave: 'fecha_envio', alias: 'Fecha de envío', alinear: 'centrado' },
    { clave: 'adjuntos', alias: 'Soportes', alinear: 'centrado' },
  ];
  acciones = [{ id: 'revisar', label: 'Revisar tabla', icono: '/assets/images/asg-aprobaciones.png' }];

  constructor(private capturasService: CapturasService, private router: Router) {}

  alCambiarPeriodo(periodo: any): void {
    this.periodo = periodo;
    this.cargar();
  }

  cargar(): void {
    this.seleccionados = [];
    this.tabla?.limpiarSeleccion();
    this.capturasService.bandeja(this.periodo.id).subscribe((r: any) => (this.datos = r.body));
  }

  clicAccion(evento: any): void {
    if (evento.accion === 'revisar') {
      this.router.navigate(['/reporte/captura', evento.registro.id_plantilla, evento.registro.id_periodo], { queryParams: { desde: 'aprobaciones' } });
    }
  }

  async aprobar(): Promise<void> {
    const ids = this.seleccionados.map(s => s.id);
    const { value, isConfirmed } = await Swal.fire({
      title: `Aprobar ${ids.length} tabla(s)`,
      input: 'textarea',
      inputLabel: 'Observación (opcional)',
      showCancelButton: true,
      confirmButtonText: 'Aprobar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: 'var(--color-principal, #D98A46)'
    });
    if (!isConfirmed) {
      return;
    }
    this.capturasService.aprobarLote(ids, value || null).subscribe({
      next: (r: any) => {
        const partes = [];
        if (r.avanzaron) partes.push(`${r.avanzaron} pasaron al siguiente nivel`);
        if (r.aprobadas) partes.push(`${r.aprobadas} quedaron aprobadas`);
        if (r.omitidas?.length) partes.push(`${r.omitidas.length} no se pudieron aprobar`);
        Swal.fire('Listo', partes.join(', ') + '.', 'success');
        this.cargar();
      },
      error: (e: any) => Swal.fire('Error', mensajeError(e, 'No se pudo aprobar'), 'error')
    });
  }

  async devolver(): Promise<void> {
    const ids = this.seleccionados.map(s => s.id);
    const { value, isConfirmed } = await Swal.fire({
      title: `Devolver ${ids.length} tabla(s)`,
      input: 'textarea',
      inputLabel: 'Qué deben corregir',
      inputValidator: (v) => (!v || !v.trim() ? 'Escribe qué deben corregir' : null),
      showCancelButton: true,
      confirmButtonText: 'Devolver',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#b91c1c'
    });
    if (!isConfirmed) {
      return;
    }
    this.capturasService.devolverLote(ids, value).subscribe({
      next: (r: any) => {
        Swal.fire('Listo', `${r.devueltas} tabla(s) devuelta(s) al área.`, 'success');
        this.cargar();
      },
      error: (e: any) => Swal.fire('Error', mensajeError(e, 'No se pudo devolver'), 'error')
    });
  }
}
