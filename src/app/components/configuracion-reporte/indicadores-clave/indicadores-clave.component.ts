import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import Swal from 'sweetalert2';
import { HeaderComponent } from '../../../common/header/header.component';
import { TablasComponent } from '../../../common/tablas/tablas.component';
import { IndicadoresClaveService } from '../../../services/indicadores-clave.service';
import { mensajeError } from '../../../services/crud-base.service';

@Component({
  selector: 'app-indicadores-clave',
  templateUrl: './indicadores-clave.component.html',
  styleUrls: ['../../../components/reporte/reporte-comun.scss'],
  standalone: true,
  imports: [CommonModule, HeaderComponent, TablasComponent]
})
export class IndicadoresClaveComponent implements OnInit {

  titulo = 'Indicadores clave';
  raiz = '/configuracion-reporte/indicadores-clave';
  columnasFiltro = ['Sentido', 'Activo'];
  titulos = [
    { clave: 'orden', alias: 'Orden', alinear: 'centrado' },
    { clave: 'codigo', alias: 'Código', alinear: 'izquierda' },
    { clave: 'nombre', alias: 'Indicador', alinear: 'izquierda' },
    { clave: 'tabla', alias: 'Tabla', alinear: 'izquierda' },
    { clave: 'fila', alias: 'Fila', alinear: 'izquierda' },
    { clave: 'columna', alias: 'Columna', alinear: 'izquierda' },
    { clave: 'unidad', alias: 'Unidad', alinear: 'centrado' },
    { clave: 'sentido_texto', alias: 'Sentido', alinear: 'centrado' },
    { clave: 'activo_texto', alias: 'Activo', alinear: 'centrado' }
  ];
  datos: any[] = [];

  constructor(
    private servicio: IndicadoresClaveService,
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
      text: '¿Desea eliminar el indicador del tablero?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: 'var(--color-principal, #667eea)',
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
