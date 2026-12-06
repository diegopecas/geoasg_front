import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import Swal from 'sweetalert2';
import { HeaderComponent } from '../../../common/header/header.component';
import { TablasComponent } from '../../../common/tablas/tablas.component';
import { SelectorPeriodoComponent } from '../../../common/selector-periodo/selector-periodo.component';
import { ImportacionesPlantillasService } from '../../../services/importaciones-plantillas.service';
import { ImportacionesCarguesService } from '../../../services/importaciones-cargues.service';
import { mensajeError } from '../../../services/crud-base.service';

/**
 * Importa un libro de Excel del banco con su plantilla de importación. Primero
 * se ve la vista previa (errores, advertencias y qué tablas se llenan) y luego
 * se confirma; el back aplica todo en una sola llamada.
 */
@Component({
  selector: 'app-importar-excel',
  templateUrl: './importar-excel.component.html',
  styleUrls: ['../reporte-comun.scss'],
  standalone: true,
  imports: [CommonModule, FormsModule, HeaderComponent, TablasComponent, SelectorPeriodoComponent]
})
export class ImportarExcelComponent implements OnInit {

  titulo = 'Importar Excel';
  periodo: any = null;
  plantillas: any[] = [];
  idImportacion = '';
  archivo: File | null = null;
  vista: any = null;
  procesando = false;
  historial: any[] = [];

  titulosResumen = [
    { clave: 'codigo', alias: 'Código', alinear: 'izquierda' },
    { clave: 'titulo', alias: 'Tabla', alinear: 'izquierda' },
    { clave: 'anios_texto', alias: 'Años', alinear: 'izquierda' },
    { clave: 'valores', alias: 'Valores', alinear: 'derecha' },
    { clave: 'modo_texto', alias: 'Queda como', alinear: 'centrado' }
  ];
  titulosHistorial = [
    { clave: 'fecha', alias: 'Fecha', alinear: 'centrado', tipo: 'datetime' },
    { clave: 'nombre_archivo', alias: 'Archivo', alinear: 'izquierda' },
    { clave: 'plantilla', alias: 'Plantilla', alinear: 'izquierda' },
    { clave: 'anio', alias: 'Periodo', alinear: 'centrado' },
    { clave: 'total_valores', alias: 'Valores', alinear: 'centrado' },
    { clave: 'estado_texto', alias: 'Resultado', alinear: 'centrado' },
    { clave: 'usuario', alias: 'Usuario', alinear: 'izquierda' }
  ];

  constructor(
    private plantillasService: ImportacionesPlantillasService,
    private carguesService: ImportacionesCarguesService
  ) { }

  ngOnInit(): void {
    this.plantillasService.obtenerTodos().subscribe((r: any) => {
      this.plantillas = (r.body as any[]).filter(p => p.activo == 1);
      if (this.plantillas.length === 1) this.idImportacion = this.plantillas[0].id;
    });
    this.cargarHistorial();
  }

  cargarHistorial(): void {
    this.carguesService.obtenerTodos().subscribe((r: any) => (this.historial = r.body));
  }

  // Se arma una vez por revisión (un getter recalcularía la tabla en cada ciclo)
  resumen: any[] = [];

  private armarResumen(): void {
    this.resumen = (this.vista?.resumen || []).map((r: any, i: number) => ({
      ...r, id: i, anios_texto: r.anios.join(', '), modo_texto: r.borrador ? 'Borrador del periodo' : 'Histórico aprobado'
    }));
  }

  alCambiarPeriodo(periodo: any): void {
    this.periodo = periodo;
    this.vista = null;
  }

  alEscogerArchivo(evento: Event): void {
    const input = evento.target as HTMLInputElement;
    this.archivo = input.files?.[0] || null;
    this.vista = null;
  }

  revisar(): void {
    if (!this.idImportacion || !this.periodo || !this.archivo) {
      Swal.fire('Advertencia', 'Escoge la plantilla, el periodo y el archivo', 'warning');
      return;
    }
    this.procesando = true;
    this.carguesService.validar(this.archivo, this.idImportacion, this.periodo.id).subscribe({
      next: (r: any) => {
        this.procesando = false;
        this.vista = r;
        this.armarResumen();
      },
      error: (e: any) => {
        this.procesando = false;
        Swal.fire('Error', mensajeError(e, 'No se pudo leer el archivo'), 'error');
      }
    });
  }

  async aplicar(): Promise<void> {
    const { isConfirmed } = await Swal.fire({
      title: '¿Cargar las cifras?',
      text: 'Las tablas del periodo abierto quedan en borrador para que el área las revise y las envíe.',
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Cargar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: 'var(--color-principal, #667eea)'
    });
    if (!isConfirmed) return;
    this.procesando = true;
    this.carguesService.aplicar(this.vista.id_archivo, this.idImportacion, this.periodo.id).subscribe({
      next: (r: any) => {
        this.procesando = false;
        this.vista = null;
        this.archivo = null;
        Swal.fire('Listo', `Se cargaron ${r.total_valores} valores.`, 'success');
        this.cargarHistorial();
      },
      error: (e: any) => {
        this.procesando = false;
        const errores = e?.error?.errores;
        Swal.fire('No se cargó', errores?.length ? errores.join('\n') : mensajeError(e, 'No se pudo cargar'), 'error');
      }
    });
  }
}
