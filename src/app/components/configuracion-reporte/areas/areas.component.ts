import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import Swal from 'sweetalert2';
import { HeaderComponent } from '../../../common/header/header.component';
import { TablasComponent } from '../../../common/tablas/tablas.component';
import { AreasService } from '../../../services/areas.service';
import { mensajeError } from '../../../services/crud-base.service';

@Component({
  selector: 'app-areas',
  templateUrl: './areas.component.html',
  standalone: true,
  imports: [CommonModule, HeaderComponent, TablasComponent]
})
export class AreasComponent implements OnInit {

  titulo = 'Áreas';
  raiz = '/configuracion-reporte/areas';
  columnasFiltro = ['Activa'];
  titulos = [
      { clave: 'codigo', alias: 'Código', alinear: 'izquierda' },
      { clave: 'nombre', alias: 'Nombre', alinear: 'izquierda' },
      { clave: 'usuarios', alias: 'Usuarios', alinear: 'centrado' },
      { clave: 'activo_texto', alias: 'Activa', alinear: 'centrado' }
  ];
  datos: any[] = [];

  constructor(
    private servicio: AreasService,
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
      text: '¿Desea eliminar el área?',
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
