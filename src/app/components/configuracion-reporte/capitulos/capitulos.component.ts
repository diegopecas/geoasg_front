import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import Swal from 'sweetalert2';
import { HeaderComponent } from '../../../common/header/header.component';
import { TablasComponent } from '../../../common/tablas/tablas.component';
import { InformeCapitulosService } from '../../../services/informe-capitulos.service';
import { mensajeError } from '../../../services/crud-base.service';

@Component({
  selector: 'app-capitulos',
  templateUrl: './capitulos.component.html',
  styleUrls: ['../../../components/reporte/reporte-comun.scss'],
  standalone: true,
  imports: [CommonModule, HeaderComponent, TablasComponent]
})
export class CapitulosComponent implements OnInit {

  titulo = 'Capítulos del informe';
  raiz = '/configuracion-reporte/capitulos';
  columnasFiltro = ['Indicaciones para la IA', 'Activo'];
  titulos = [
    { clave: 'orden', alias: 'Orden', alinear: 'centrado' },
    { clave: 'titulo', alias: 'Capítulo', alinear: 'izquierda' },
    { clave: 'tablas', alias: 'Tablas', alinear: 'centrado' },
    { clave: 'tiene_instrucciones', alias: 'Indicaciones para la IA', alinear: 'centrado' },
    { clave: 'activo_texto', alias: 'Activo', alinear: 'centrado' }
  ];
  datos: any[] = [];

  constructor(
    private servicio: InformeCapitulosService,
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
      text: '¿Desea eliminar el capítulo? Se borran también sus borradores.',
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
