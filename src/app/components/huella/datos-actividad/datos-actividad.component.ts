import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import Swal from 'sweetalert2';
import { HeaderComponent } from '../../../common/header/header.component';
import { TablasComponent } from '../../../common/tablas/tablas.component';
import { SelectorPeriodoComponent } from '../../../common/selector-periodo/selector-periodo.component';
import { HuellaDatosActividadService } from '../../../services/huella-datos-actividad.service';
import { mensajeError } from '../../../services/crud-base.service';
import { NumeroCoPipe } from '../../../common/pipes/numero-co.pipe';

/** Datos de actividad del periodo (consumos con su factor). Solo se editan en periodos abiertos. */
@Component({
  selector: 'app-datos-actividad',
  templateUrl: './datos-actividad.component.html',
  styleUrls: ['../../reporte/reporte-comun.scss'],
  standalone: true,
  imports: [CommonModule, HeaderComponent, TablasComponent, SelectorPeriodoComponent, NumeroCoPipe]
})
export class DatosActividadComponent {

  titulo = 'Datos de actividad';
  raiz = '/huella/datos-actividad';
  periodo: any = null;
  columnasFiltro = ['Alcance', 'Factor', 'Sede', 'Mes', 'Origen'];
  titulos = [
    { clave: 'alcance_texto', alias: 'Alcance', alinear: 'centrado' },
    { clave: 'factor', alias: 'Factor', alinear: 'izquierda' },
    { clave: 'sede', alias: 'Sede', alinear: 'izquierda' },
    { clave: 'mes_texto', alias: 'Mes', alinear: 'centrado' },
    { clave: 'cantidad', alias: 'Cantidad', alinear: 'derecha', tipo: 'number', formato: { digitInfo: '1-0-2' } },
    { clave: 'unidad_actividad', alias: 'Unidad', alinear: 'centrado' },
    { clave: 'emisiones_t', alias: 't CO2e', alinear: 'derecha', tipo: 'number', formato: { digitInfo: '1-0-3' } },
    { clave: 'origen_texto', alias: 'Origen', alinear: 'centrado' },
    { clave: 'referencia', alias: 'Soporte', alinear: 'izquierda' }
  ];
  datos: any[] = [];

  constructor(private servicio: HuellaDatosActividadService, private router: Router) { }

  get total(): number {
    return this.datos.reduce((s, d) => s + Number(d.emisiones_t || 0), 0);
  }

  alCambiarPeriodo(periodo: any): void {
    this.periodo = periodo;
    this.obtenerDatos();
  }

  obtenerDatos() {
    this.servicio.obtenerPorPeriodo(this.periodo.id).subscribe((response: any) => (this.datos = response.body as any[]));
  }

  clicAccion($event: any) {
    switch ($event.accion) {
      case 'editar':
        this.router.navigate([this.raiz + '/editar/' + $event.registro.id]);
        break;
      case 'eliminar':
        this.eliminar($event.registro);
        break;
    }
  }

  async eliminar(registro: any) {
    const result = await Swal.fire({
      title: '¿Está seguro?',
      text: '¿Desea eliminar el dato de actividad?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: 'var(--color-principal, #D98A46)',
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar'
    });
    if (!result.isConfirmed) {
      return;
    }
    this.servicio.eliminar(registro.id).subscribe({
      next: () => {
        Swal.fire('Eliminado', 'El registro fue eliminado.', 'success');
        this.obtenerDatos();
      },
      error: (error: any) => Swal.fire('No se puede eliminar', mensajeError(error, 'No se pudo eliminar.'), 'error')
    });
  }
}
