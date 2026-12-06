import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import Swal from 'sweetalert2';
import { HeaderComponent } from '../../../common/header/header.component';
import { TablasComponent } from '../../../common/tablas/tablas.component';
import { PeriodosReporteService } from '../../../services/periodos-reporte.service';
import { mensajeError } from '../../../services/crud-base.service';

@Component({
  selector: 'app-periodos',
  templateUrl: './periodos.component.html',
  standalone: true,
  imports: [CommonModule, HeaderComponent, TablasComponent]
})
export class PeriodosComponent implements OnInit {

  titulo = 'Periodos del reporte';
  raiz = '/configuracion-reporte/periodos';
  columnasFiltro = ['Estado', 'Histórico'];
  titulos = [
      { clave: 'anio', alias: 'Año', alinear: 'centrado' },
      { clave: 'nombre', alias: 'Nombre', alinear: 'izquierda' },
      { clave: 'fecha_limite_captura', alias: 'Fecha límite', alinear: 'centrado' },
      { clave: 'estado_texto', alias: 'Estado', alinear: 'centrado' },
      { clave: 'historico_texto', alias: 'Histórico', alinear: 'centrado' },
      { clave: 'capturas', alias: 'Tablas', alinear: 'centrado' }
  ];
  datos: any[] = [];

  constructor(
    private servicio: PeriodosReporteService,
    private router: Router,
  ) { }

  ngOnInit(): void {
    this.obtenerDatos();
  }

  obtenerDatos() {
    this.servicio.obtenerTodos().subscribe((response: any) => {
      this.datos = response.body as any[];
    });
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
      text: '¿Desea eliminar el periodo?',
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
