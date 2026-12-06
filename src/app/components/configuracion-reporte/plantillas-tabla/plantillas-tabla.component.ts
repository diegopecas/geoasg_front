import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import Swal from 'sweetalert2';
import { HeaderComponent } from '../../../common/header/header.component';
import { TablasComponent } from '../../../common/tablas/tablas.component';
import { PlantillasTablaService } from '../../../services/plantillas-tabla.service';
import { mensajeError } from '../../../services/crud-base.service';

@Component({
  selector: 'app-plantillas-tabla',
  templateUrl: './plantillas-tabla.component.html',
  standalone: true,
  imports: [CommonModule, HeaderComponent, TablasComponent]
})
export class PlantillasTablaComponent implements OnInit {

  titulo = 'Plantillas de tabla';
  raiz = '/configuracion-reporte/plantillas';
  columnasFiltro = ['Indicador', 'Área', 'Años'];
  titulos = [
      { clave: 'orden', alias: 'Orden', alinear: 'centrado' },
      { clave: 'codigo', alias: 'Código', alinear: 'izquierda' },
      { clave: 'titulo', alias: 'Título', alinear: 'izquierda' },
      { clave: 'indicador', alias: 'Indicador', alinear: 'izquierda' },
      { clave: 'area', alias: 'Área', alinear: 'izquierda' },
      { clave: 'eje_texto', alias: 'Años', alinear: 'izquierda' },
      { clave: 'filas', alias: 'Filas', alinear: 'centrado' },
      { clave: 'columnas', alias: 'Columnas', alinear: 'centrado' }
  ];
  datos: any[] = [];

  constructor(
    private servicio: PlantillasTablaService,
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
      text: '¿Desea eliminar la plantilla?',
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
