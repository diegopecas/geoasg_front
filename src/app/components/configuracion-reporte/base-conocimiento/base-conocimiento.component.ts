import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import Swal from 'sweetalert2';
import { HeaderComponent } from '../../../common/header/header.component';
import { TablasComponent } from '../../../common/tablas/tablas.component';
import { InformeBaseDocumentosService } from '../../../services/informe-base-documentos.service';
import { mensajeError } from '../../../services/crud-base.service';

/**
 * Base de conocimiento de la IA: informes anteriores, glosario y guía de estilo.
 * Los documentos no se editan: se suben de nuevo si cambian.
 */
@Component({
  selector: 'app-base-conocimiento',
  templateUrl: './base-conocimiento.component.html',
  styleUrls: ['../../reporte/reporte-comun.scss'],
  standalone: true,
  imports: [CommonModule, HeaderComponent, TablasComponent]
})
export class BaseConocimientoComponent implements OnInit {

  titulo = 'Base de conocimiento';
  raiz = '/configuracion-reporte/base-conocimiento';
  columnasFiltro = ['Tipo', 'Año'];
  titulos = [
    { clave: 'tipo_texto', alias: 'Tipo', alinear: 'izquierda' },
    { clave: 'titulo', alias: 'Título', alinear: 'izquierda' },
    { clave: 'anio', alias: 'Año', alinear: 'centrado' },
    { clave: 'nombre_archivo', alias: 'Archivo', alinear: 'izquierda' },
    { clave: 'total_caracteres', alias: 'Caracteres', alinear: 'derecha', tipo: 'integer' },
    { clave: 'fragmentos', alias: 'Fragmentos', alinear: 'centrado' },
    { clave: 'fecha', alias: 'Fecha', alinear: 'centrado', tipo: 'datetime' }
  ];
  datos: any[] = [];

  constructor(private servicio: InformeBaseDocumentosService, private router: Router) { }

  ngOnInit(): void {
    this.obtenerDatos();
  }

  obtenerDatos() {
    this.servicio.obtenerTodos().subscribe((response: any) => (this.datos = response.body as any[]));
  }

  clicAccion($event: any) {
    if ($event.accion === 'eliminar') {
      this.eliminar($event.registro);
    }
  }

  async eliminar(registro: any) {
    const result = await Swal.fire({
      title: '¿Está seguro?',
      text: '¿Desea quitar el documento de la base de conocimiento?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: 'var(--color-principal, #667eea)',
      confirmButtonText: 'Sí, quitar',
      cancelButtonText: 'Cancelar'
    });
    if (!result.isConfirmed) {
      return;
    }
    this.servicio.eliminar(registro.id).subscribe({
      next: () => {
        Swal.fire('Listo', 'El documento salió de la base de conocimiento.', 'success');
        this.obtenerDatos();
      },
      error: (error: any) => Swal.fire('No se puede eliminar', mensajeError(error, 'No se pudo eliminar.'), 'error')
    });
  }
}
