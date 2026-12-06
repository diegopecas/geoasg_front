import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import Swal from 'sweetalert2';
import { HeaderComponent } from '../../../common/header/header.component';
import { TablasComponent } from '../../../common/tablas/tablas.component';
import { GeovisorCapasService } from '../../../services/geovisor-capas.service';
import { mensajeError } from '../../../services/crud-base.service';

@Component({
  selector: 'app-capas',
  templateUrl: './capas.component.html',
  styleUrls: ['../../../components/reporte/reporte-comun.scss'],
  standalone: true,
  imports: [CommonModule, HeaderComponent, TablasComponent]
})
export class CapasComponent implements OnInit {

  titulo = 'Capas del mapa';
  raiz = '/huella/capas';
  columnasFiltro = ['Visible en el mapa'];
  titulos = [
    { clave: 'nombre', alias: 'Nombre', alinear: 'izquierda' },
    { clave: 'descripcion', alias: 'Descripción', alinear: 'izquierda' },
    { clave: 'elementos', alias: 'Elementos', alinear: 'centrado' },
    { clave: 'orden', alias: 'Orden', alinear: 'centrado' },
    { clave: 'activo_texto', alias: 'Visible en el mapa', alinear: 'centrado' }
  ];
  datos: any[] = [];

  constructor(
    private servicio: GeovisorCapasService,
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
      text: '¿Desea eliminar la capa y sus elementos?',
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
