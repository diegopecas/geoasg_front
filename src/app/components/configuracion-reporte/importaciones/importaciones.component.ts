import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import Swal from 'sweetalert2';
import { HeaderComponent } from '../../../common/header/header.component';
import { TablasComponent } from '../../../common/tablas/tablas.component';
import { ImportacionesPlantillasService } from '../../../services/importaciones-plantillas.service';
import { mensajeError } from '../../../services/crud-base.service';

@Component({
  selector: 'app-importaciones',
  templateUrl: './importaciones.component.html',
  styleUrls: ['../../../components/reporte/reporte-comun.scss'],
  standalone: true,
  imports: [CommonModule, HeaderComponent, TablasComponent]
})
export class ImportacionesComponent implements OnInit {

  titulo = 'Plantillas de importación';
  raiz = '/configuracion-reporte/importaciones';
  columnasFiltro = ['Activa'];
  titulos = [
    { clave: 'codigo', alias: 'Código', alinear: 'izquierda' },
    { clave: 'nombre', alias: 'Nombre', alinear: 'izquierda' },
    { clave: 'mapeos', alias: 'Tablas y datos ubicados', alinear: 'centrado' },
    { clave: 'ultimo_cargue', alias: 'Último cargue', alinear: 'centrado', tipo: 'datetime' },
    { clave: 'activo_texto', alias: 'Activa', alinear: 'centrado' }
  ];
  datos: any[] = [];

  constructor(
    private servicio: ImportacionesPlantillasService,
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
      text: '¿Desea eliminar la plantilla de importación? El historial de cargues se conserva solo si no tiene cargues.',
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
