import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import Swal from 'sweetalert2';
import * as XLSX from 'xlsx';
import { HeaderComponent } from '../../../common/header/header.component';
import { TablasComponent } from '../../../common/tablas/tablas.component';
import { PlantillasTablaService } from '../../../services/plantillas-tabla.service';
import { CarguesHistoricoService, ValorCargue } from '../../../services/cargues-historico.service';
import { mensajeError } from '../../../services/crud-base.service';

/**
 * Cargue de los años anteriores. Se descarga una plantilla de Excel con una
 * hoja por tabla, se llena con los informes publicados y se sube. El Excel se
 * lee aquí con la librería xlsx; el back valida y aplica todo en una sola llamada.
 *
 * Forma de cada hoja: A1 el código de la tabla, fila 2 los códigos de las
 * columnas (no se cambian), fila 3 los nombres y desde la fila 4 los datos con
 * el código de la fila en la columna A.
 */
@Component({
  selector: 'app-cargue-historico',
  templateUrl: './cargue-historico.component.html',
  styleUrls: ['../../reporte/reporte-comun.scss'],
  standalone: true,
  imports: [CommonModule, FormsModule, HeaderComponent, TablasComponent]
})
export class CargueHistoricoComponent implements OnInit {

  titulo = 'Cargue histórico';
  estructura: any[] = [];
  anioDesde = new Date().getFullYear() - 6;
  anioHasta = new Date().getFullYear() - 2;

  nombreArchivo = '';
  valores: ValorCargue[] = [];
  resultado: { errores: string[]; advertencias: string[]; resumen: any[] } | null = null;

  titulosResumen = [
    { clave: 'titulo', alias: 'Tabla', alinear: 'izquierda' },
    { clave: 'anios_texto', alias: 'Años', alinear: 'izquierda' },
    { clave: 'valores', alias: 'Valores', alinear: 'derecha' },
  ];

  cargues: any[] = [];
  titulosCargues = [
    { clave: 'fecha', alias: 'Fecha', alinear: 'centrado' },
    { clave: 'nombre_archivo', alias: 'Archivo', alinear: 'izquierda' },
    { clave: 'total_valores', alias: 'Valores', alinear: 'centrado' },
    { clave: 'estado_texto', alias: 'Resultado', alinear: 'centrado' },
    { clave: 'usuario', alias: 'Usuario', alinear: 'izquierda' },
  ];

  constructor(
    private plantillasService: PlantillasTablaService,
    private carguesService: CarguesHistoricoService
  ) {}

  ngOnInit(): void {
    this.plantillasService.obtenerEstructura().subscribe((r: any) => (this.estructura = r.body));
    this.cargarHistorial();
  }

  cargarHistorial(): void {
    this.carguesService.obtenerTodos().subscribe((r: any) => (this.cargues = r.body));
  }

  /** Resumen del archivo para la tabla de revisión. */
  get resumenTabla(): any[] {
    return (this.resultado?.resumen || []).map((r: any, i: number) => ({ id: i, titulo: r.titulo, anios_texto: r.anios.join(', '), valores: r.valores }));
  }

  private get anios(): number[] {
    const desde = Number(this.anioDesde);
    const hasta = Number(this.anioHasta);
    if (!desde || !hasta || hasta < desde || hasta - desde > 15) return [];
    return Array.from({ length: hasta - desde + 1 }, (_, i) => desde + i);
  }

  // ------------------------------------------------------------------
  // Plantilla de Excel
  // ------------------------------------------------------------------

  descargarPlantilla(): void {
    const anios = this.anios;
    if (anios.length === 0) {
      Swal.fire('Revisa los años', 'El año inicial debe ser menor o igual al final (máximo 15 años).', 'warning');
      return;
    }
    const libro = XLSX.utils.book_new();
    const instrucciones = [
      ['Cargue histórico GeoASG'],
      [''],
      ['Hay una hoja por cada tabla del informe. Escribe los datos desde la fila 4.'],
      ['No cambies la celda A1 (código de la tabla), la fila 2 (códigos de columnas) ni la columna A (códigos de filas).'],
      ['Puedes escribir los números con coma decimal (1.234,5) o con punto (1234.5). Las celdas vacías no se cargan.'],
      ['Años incluidos: ' + anios[0] + ' a ' + anios[anios.length - 1]],
    ];
    XLSX.utils.book_append_sheet(libro, XLSX.utils.aoa_to_sheet(instrucciones), 'Instrucciones');

    const nombresUsados = new Set<string>();
    for (const p of this.estructura) {
      const filas: any[][] = [];
      filas.push([p.codigo, p.titulo + (p.unidad ? ' (' + p.unidad + ')' : '')]);
      if (p.eje_anios === 'columnas') {
        filas.push(['CODIGO', 'CONCEPTO', ...anios.map(a => String(a))]);
        filas.push(['Código', 'Concepto', ...anios.map(a => String(a))]);
        p.filas.forEach((f: any) => filas.push([f.codigo, f.etiqueta]));
      } else if (p.eje_anios === 'filas') {
        filas.push(['CODIGO', 'CONCEPTO', ...p.columnas.map((c: any) => c.codigo)]);
        filas.push(['Código', 'Año', ...p.columnas.map((c: any) => c.etiqueta)]);
        anios.forEach(a => filas.push([String(a), String(a)]));
      } else {
        filas.push(['CODIGO', 'CONCEPTO', ...p.columnas.map((c: any) => c.codigo)]);
        filas.push(['Código', 'Año y concepto', ...p.columnas.map((c: any) => c.etiqueta)]);
        anios.forEach(a => p.filas.forEach((f: any) => filas.push([`${a}|${f.codigo}`, `${a} · ${f.etiqueta}`])));
      }
      const hoja = XLSX.utils.aoa_to_sheet(filas);
      hoja['!cols'] = [{ wch: 18 }, { wch: 42 }, ...Array(20).fill({ wch: 14 })];
      let nombre = String(p.codigo).substring(0, 31);
      let n = 2;
      while (nombresUsados.has(nombre)) {
        nombre = String(p.codigo).substring(0, 28) + '_' + n++;
      }
      nombresUsados.add(nombre);
      XLSX.utils.book_append_sheet(libro, hoja, nombre);
    }
    XLSX.writeFile(libro, `Plantilla cargue historico ${anios[0]}-${anios[anios.length - 1]}.xlsx`);
  }

  // ------------------------------------------------------------------
  // Lectura del archivo
  // ------------------------------------------------------------------

  alEscogerArchivo(evento: Event): void {
    const input = evento.target as HTMLInputElement;
    const archivo = input.files?.[0];
    input.value = '';
    if (!archivo) return;
    this.nombreArchivo = archivo.name;
    this.resultado = null;
    const lector = new FileReader();
    lector.onload = () => {
      try {
        const libro = XLSX.read(new Uint8Array(lector.result as ArrayBuffer), { type: 'array' });
        this.valores = this.leerLibro(libro);
        if (this.valores.length === 0) {
          Swal.fire('Sin datos', 'El archivo no tiene valores para cargar. Revisa que uses la plantilla descargada.', 'warning');
          return;
        }
        this.validar();
      } catch {
        Swal.fire('Error', 'No se pudo leer el archivo de Excel', 'error');
      }
    };
    lector.readAsArrayBuffer(archivo);
  }

  private leerLibro(libro: XLSX.WorkBook): ValorCargue[] {
    const porCodigo = new Map(this.estructura.map(p => [String(p.codigo).toUpperCase(), p]));
    const salida: ValorCargue[] = [];
    for (const nombre of libro.SheetNames) {
      const filas: any[][] = XLSX.utils.sheet_to_json(libro.Sheets[nombre], { header: 1, raw: true, defval: null });
      const codigo = String(filas[0]?.[0] ?? '').trim().toUpperCase();
      const p = porCodigo.get(codigo);
      if (!p || filas.length < 4) continue;
      const codigosColumna = (filas[1] || []).slice(2).map(c => (c === null ? '' : String(c).trim()));
      for (const fila of filas.slice(3)) {
        const codigoFila = String(fila?.[0] ?? '').trim();
        if (!codigoFila) continue;
        codigosColumna.forEach((codCol, k) => {
          if (!codCol) return;
          const bruto = fila[k + 2];
          if (bruto === null || bruto === undefined || String(bruto).trim() === '') return;
          const valor = this.normalizarNumero(bruto);
          if (p.eje_anios === 'columnas') {
            salida.push({ codigo_plantilla: p.codigo, anio: Number(codCol), codigo_fila: codigoFila, codigo_columna: null, valor });
          } else if (p.eje_anios === 'filas') {
            salida.push({ codigo_plantilla: p.codigo, anio: Number(codigoFila), codigo_fila: null, codigo_columna: codCol, valor });
          } else {
            const [anio, codFila] = codigoFila.split('|');
            salida.push({ codigo_plantilla: p.codigo, anio: Number(anio), codigo_fila: codFila || '', codigo_columna: codCol, valor });
          }
        });
      }
    }
    return salida;
  }

  /** Números de Excel tal cual; textos como 1.234,5 o 1234.5 se convierten; lo demás se manda para que el back lo reporte. */
  private normalizarNumero(bruto: any): number | string {
    if (typeof bruto === 'number') return bruto;
    let t = String(bruto).trim().replace(/\s/g, '');
    if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.');
    const n = Number(t);
    return isNaN(n) ? String(bruto) : n;
  }

  validar(): void {
    this.carguesService.validar(this.valores).subscribe({
      next: (r: any) => (this.resultado = r),
      error: (e: any) => Swal.fire('Error', mensajeError(e, 'No se pudo validar el archivo'), 'error')
    });
  }

  async aplicar(): Promise<void> {
    const total = this.resultado?.resumen.reduce((s, x) => s + x.valores, 0) || 0;
    const { isConfirmed } = await Swal.fire({
      title: 'Aplicar el cargue',
      text: `Se cargan ${total} valores y esas tablas quedan aprobadas en los años del archivo.`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Aplicar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: 'var(--color-principal, #D98A46)'
    });
    if (!isConfirmed) return;
    this.carguesService.aplicar(this.nombreArchivo, this.valores).subscribe({
      next: (r: any) => {
        Swal.fire('Cargue aplicado', `Se cargaron ${r.total_valores} valores.`, 'success');
        this.valores = [];
        this.resultado = null;
        this.nombreArchivo = '';
        this.cargarHistorial();
      },
      error: (e: any) => {
        if (e?.error?.errores) {
          this.resultado = { errores: e.error.errores, advertencias: e.error.advertencias || [], resumen: this.resultado?.resumen || [] };
        }
        Swal.fire('No se aplicó', mensajeError(e, 'El archivo tiene errores'), 'error');
        this.cargarHistorial();
      }
    });
  }
}
