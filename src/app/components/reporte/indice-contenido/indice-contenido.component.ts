import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import Swal from 'sweetalert2';
import { HeaderComponent } from '../../../common/header/header.component';
import { TablasComponent } from '../../../common/tablas/tablas.component';
import { SelectorPeriodoComponent } from '../../../common/selector-periodo/selector-periodo.component';
import { RespuestasIndicadorService } from '../../../services/respuestas-indicador.service';
import { PermisosService } from '../../../services/permisos.service';
import { mensajeError } from '../../../services/crud-base.service';

/**
 * Índice de contenido (Tabla ASG): cada indicador con su ubicación en el
 * informe, la página, los estándares, la omisión y la verificación externa.
 * La fila se edita en un panel debajo de la lista.
 */
@Component({
  selector: 'app-indice-contenido',
  templateUrl: './indice-contenido.component.html',
  styleUrls: ['../reporte-comun.scss'],
  standalone: true,
  imports: [CommonModule, FormsModule, HeaderComponent, TablasComponent, SelectorPeriodoComponent]
})
export class IndiceContenidoComponent {

  titulo = 'Índice de contenido';
  periodo: any = null;
  datos: any[] = [];
  edicion: any = null;
  puedeEditar = false;
  columnasFiltro = ['Asunto', 'Área', 'Verificado', 'Omisión'];
  titulos = [
    { clave: 'asunto', alias: 'Asunto', alinear: 'izquierda' },
    { clave: 'codigo', alias: 'Código', alinear: 'izquierda' },
    { clave: 'nombre', alias: 'Indicador', alinear: 'izquierda' },
    { clave: 'estandares', alias: 'Estándares', alinear: 'izquierda' },
    { clave: 'area', alias: 'Área', alinear: 'izquierda' },
    { clave: 'ubicacion_informe', alias: 'Ubicación en el informe', alinear: 'izquierda' },
    { clave: 'pagina', alias: 'Página', alinear: 'centrado' },
    { clave: 'omision_texto', alias: 'Omisión', alinear: 'centrado' },
    { clave: 'verificado_texto', alias: 'Verificado', alinear: 'centrado' },
    { clave: 'tablas_texto', alias: 'Tablas aprobadas', alinear: 'centrado' },
  ];
  acciones: any[] = [];

  constructor(private servicio: RespuestasIndicadorService, permisos: PermisosService) {
    this.puedeEditar = permisos.tienePermiso('reporte.indice');
    if (this.puedeEditar) {
      this.acciones = [{ id: 'editar-fila', label: 'Editar ubicación y verificación', icono: '/assets/images/asg-indice.png' }];
    }
  }

  alCambiarPeriodo(periodo: any): void {
    this.periodo = periodo;
    this.cargar();
  }

  cargar(): void {
    this.servicio.obtenerIndice(this.periodo.id).subscribe((r: any) => {
      this.datos = (r.body as any[]).map(d => ({ ...d, id: d.id_indicador }));
    });
  }

  clicAccion(evento: any): void {
    if (evento.accion === 'editar-fila') {
      const f = evento.registro;
      this.edicion = {
        codigo: f.codigo, nombre: f.nombre,
        id_indicador: f.id_indicador, id_periodo: this.periodo.id,
        ubicacion_informe: f.ubicacion_informe || '', pagina: f.pagina || '',
        tiene_omision: f.tiene_omision == 1, razon_omision: f.razon_omision || '', explicacion_omision: f.explicacion_omision || '',
        verificado_externamente: f.verificado_externamente == 1
      };
      setTimeout(() => document.getElementById('panel-edicion')?.scrollIntoView({ behavior: 'smooth' }));
    }
  }

  guardar(): void {
    this.servicio.guardar(this.edicion).subscribe({
      next: () => {
        Swal.fire('Listo', 'La fila del índice quedó guardada.', 'success');
        this.edicion = null;
        this.cargar();
      },
      error: (e: any) => Swal.fire('Error', mensajeError(e, 'No se pudo guardar'), 'error')
    });
  }
}
