import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import Swal from 'sweetalert2';
import { HeaderComponent } from '../../../common/header/header.component';
import { TablasComponent } from '../../../common/tablas/tablas.component';
import { HuellaFactoresEmisionService } from '../../../services/huella-factores-emision.service';
import { mensajeError } from '../../../services/crud-base.service';

@Component({
  selector: 'app-factores',
  templateUrl: './factores.component.html',
  styleUrls: ['../../../components/reporte/reporte-comun.scss'],
  standalone: true,
  imports: [CommonModule, HeaderComponent, TablasComponent]
})
export class FactoresComponent implements OnInit {

  titulo = 'Factores de emisión';
  raiz = '/huella/factores';
  columnasFiltro = ['Alcance', 'Categoría', 'Activo'];
  titulos = [
    { clave: 'codigo', alias: 'Código', alinear: 'izquierda' },
    { clave: 'nombre', alias: 'Nombre', alinear: 'izquierda' },
    { clave: 'alcance_texto', alias: 'Alcance', alinear: 'centrado' },
    { clave: 'categoria_texto', alias: 'Categoría', alinear: 'izquierda' },
    { clave: 'unidad_actividad', alias: 'Unidad', alinear: 'centrado' },
    { clave: 'factor', alias: 'kg CO2e por unidad', alinear: 'derecha', tipo: 'number', formato: { digitInfo: '1-0-4' } },
    { clave: 'fuente', alias: 'Fuente', alinear: 'izquierda' },
    { clave: 'anio_vigencia', alias: 'Año', alinear: 'centrado' },
    { clave: 'usos', alias: 'Datos que lo usan', alinear: 'centrado' },
    { clave: 'activo_texto', alias: 'Activo', alinear: 'centrado' }
  ];
  datos: any[] = [];

  constructor(
    private servicio: HuellaFactoresEmisionService,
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
      text: '¿Desea eliminar el factor? Solo se puede si ningún dato lo usa.',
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
