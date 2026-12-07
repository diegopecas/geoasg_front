import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import Swal from 'sweetalert2';
import { HeaderComponent } from '../../../common/header/header.component';
import { ArrastrarScrollDirective } from '../../../common/arrastrar-scroll/arrastrar-scroll.directive';
import { CapturasService } from '../../../services/capturas.service';
import { CapturasAdjuntosService } from '../../../services/capturas-adjuntos.service';
import { IaMejorarTextoService } from '../../../services/ia-mejorar-texto.service';
import { mensajeError } from '../../../services/crud-base.service';

/** Columna o fila de la grilla. anio va cuando el eje es de años; id cuando es un concepto. */
interface Eje {
  clave: string;
  etiqueta: string;
  anio?: number;
  id?: string;
}

/**
 * Captura de una tabla como en Excel. Solo se edita el año del periodo; los
 * años anteriores se ven al lado, bloqueados. Se puede pegar un bloque desde
 * Excel en cualquier celda editable y la plataforma avisa cuando un dato
 * cambia mucho frente al año anterior. Desde aquí también se envía a revisión,
 * se aprueba o devuelve (si le toca al usuario), se ven el historial y los
 * soportes, y se trabaja el texto del informe.
 */
@Component({
  selector: 'app-captura-tabla',
  templateUrl: './captura-tabla.component.html',
  styleUrls: ['../reporte-comun.scss', './captura-tabla.component.scss'],
  standalone: true,
  imports: [CommonModule, FormsModule, HeaderComponent, ArrastrarScrollDirective]
})
export class CapturaTablaComponent implements OnInit {

  titulo = 'Tabla';
  regresar = '/reporte/mis-tablas';
  idPlantilla = '';
  idPeriodo = '';

  datos: any = null;
  filas: Eje[] = [];
  columnas: Eje[] = [];
  anioPeriodo = 0;

  /** Valores por "anio|idFila|idColumna". Los del año del periodo se editan aquí como texto. */
  valores: { [clave: string]: number | null } = {};
  edicion: { [clave: string]: string } = {};
  notaArea = '';
  hayCambios = false;
  // Celdas pegadas desde Excel que todavía no se han guardado
  celdasPegadas = new Set<string>();

  pestana: 'tabla' | 'narrativa' | 'soportes' | 'historial' = 'tabla';
  historial: any[] = [];
  adjuntos: any[] = [];
  narrativaFinal = '';
  generandoIa = false;
  mejorandoNota = false;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private capturasService: CapturasService,
    private adjuntosService: CapturasAdjuntosService,
    private iaMejorarTextoService: IaMejorarTextoService
  ) {}

  ngOnInit(): void {
    const desde = this.route.snapshot.queryParamMap.get('desde');
    if (desde === 'aprobaciones') {
      this.regresar = '/reporte/aprobaciones';
    } else if (desde === 'informe') {
      this.regresar = '/reporte/informe';
      this.pestana = 'narrativa';
    }
    this.route.params.subscribe(p => {
      this.idPlantilla = p['idPlantilla'];
      this.idPeriodo = p['idPeriodo'];
      this.cargar();
    });
  }

  // ------------------------------------------------------------------
  // Carga y armado de la grilla
  // ------------------------------------------------------------------

  cargar(): void {
    this.capturasService.grilla(this.idPlantilla, this.idPeriodo).subscribe({
      next: (r: any) => {
        this.datos = r.body;
        this.titulo = this.datos.plantilla.titulo;
        this.anioPeriodo = Number(this.datos.periodo.anio);
        this.armarEjes();
        this.valores = {};
        for (const v of this.datos.valores) {
          this.valores[this.clave(v.anio, v.id_fila, v.id_columna)] = v.valor;
        }
        this.edicion = {};
        for (const f of this.filas) {
          for (const c of this.columnas) {
            if (this.esEditable(f, c)) {
              const k = this.claveCelda(f, c);
              const v = this.valores[k];
              this.edicion[k] = v === null || v === undefined ? '' : String(v).replace('.', ',');
            }
          }
        }
        this.notaArea = this.datos.captura?.nota_area || '';
        this.narrativaFinal = this.datos.captura?.narrativa_final || '';
        this.hayCambios = false;
        // En pantallas angostas se deja a la vista el año que se diligencia (el último)
        setTimeout(() => {
          const grilla = document.querySelector('.grilla-contenedor') as HTMLElement | null;
          if (grilla && this.datos.plantilla.eje_anios === 'columnas') {
            grilla.scrollLeft = grilla.scrollWidth;
          }
        });
        if (this.datos.captura) {
          this.cargarHistorial();
          this.cargarAdjuntos();
        } else {
          this.historial = [];
          this.adjuntos = [];
        }
      },
      error: (e: any) => Swal.fire('Error', mensajeError(e, 'No se pudo cargar la tabla'), 'error')
    });
  }

  private armarEjes(): void {
    const p = this.datos.plantilla;
    const anios: number[] = this.datos.anios;
    const conceptosFila = p.filas.map((f: any) => ({ clave: 'f' + f.id, etiqueta: f.etiqueta, id: f.id }));
    const conceptosCol = p.columnas.map((c: any) => ({ clave: 'c' + c.id, etiqueta: c.etiqueta, id: c.id }));
    const ejeAnios = anios.map(a => ({ clave: 'a' + a, etiqueta: String(a), anio: a }));
    if (p.eje_anios === 'columnas') {
      this.filas = conceptosFila;
      this.columnas = ejeAnios;
    } else if (p.eje_anios === 'filas') {
      this.filas = ejeAnios;
      this.columnas = conceptosCol;
    } else {
      this.filas = conceptosFila;
      this.columnas = conceptosCol;
    }
  }

  private clave(anio: number, idFila: string | null, idColumna: string | null): string {
    return `${anio}|${idFila || ''}|${idColumna || ''}`;
  }

  /** Año, fila y columna reales de una celda de la grilla. */
  private partes(f: Eje, c: Eje): { anio: number; idFila: string | null; idColumna: string | null } {
    const eje = this.datos.plantilla.eje_anios;
    if (eje === 'columnas') return { anio: c.anio!, idFila: f.id!, idColumna: null };
    if (eje === 'filas') return { anio: f.anio!, idFila: null, idColumna: c.id! };
    return { anio: this.anioPeriodo, idFila: f.id!, idColumna: c.id! };
  }

  claveCelda(f: Eje, c: Eje): string {
    const p = this.partes(f, c);
    return this.clave(p.anio, p.idFila, p.idColumna);
  }

  esEditable(f: Eje, c: Eje): boolean {
    return this.partes(f, c).anio === this.anioPeriodo;
  }

  get puedeEditar(): boolean {
    return !!this.datos?.puede_editar;
  }

  get decimales(): number {
    return Number(this.datos?.plantilla?.decimales || 0);
  }

  /** Valor numérico de una celda (lo que se está escribiendo, si es editable). */
  valorCelda(f: Eje, c: Eje): number | null {
    const k = this.claveCelda(f, c);
    if (this.esEditable(f, c) && k in this.edicion) {
      return this.aNumero(this.edicion[k]);
    }
    const v = this.valores[k];
    return v === undefined ? null : v;
  }

  private aNumero(texto: string): number | null {
    if (texto === null || texto === undefined) return null;
    let t = String(texto).trim().replace(/\s/g, '');
    if (t === '' || t === '-' || t === '–') return null;
    // Acepta 1.234,56 (Colombia), 1,234.56 (Excel o Google en inglés), 1234.56 y 2.610 / 2,610 como miles
    const tieneComa = t.includes(',');
    const tienePunto = t.includes('.');
    if (tieneComa && tienePunto) {
      // Con los dos separadores, el último es el decimal
      t = t.lastIndexOf(',') > t.lastIndexOf('.') ? t.replace(/\./g, '').replace(',', '.') : t.replace(/,/g, '');
    } else if (tieneComa || tienePunto) {
      const separador = tieneComa ? ',' : '.';
      const partes = t.split(separador);
      // Es separador de miles si se repite o si deja grupos de tres dígitos en una tabla de menos de tres decimales
      const esMiles = partes.length > 2 || (partes[1].length === 3 && this.decimales < 3);
      t = esMiles ? partes.join('') : partes.join('.');
    }
    const n = Number(t);
    return isNaN(n) ? null : n;
  }

  formato(valor: number | null): string {
    if (valor === null || valor === undefined) return '–';
    return valor.toLocaleString('es-CO', { minimumFractionDigits: this.decimales, maximumFractionDigits: this.decimales });
  }

  esInvalida(f: Eje, c: Eje): boolean {
    const t = (this.edicion[this.claveCelda(f, c)] || '').trim();
    return t !== '' && this.aNumero(t) === null;
  }

  // ------------------------------------------------------------------
  // Totales y alertas de variación
  // ------------------------------------------------------------------

  get muestraColumnaTotal(): boolean {
    const p = this.datos?.plantilla;
    return !!p && p.totaliza_filas == 1 && p.eje_anios !== 'filas';
  }

  get muestraFilaTotal(): boolean {
    return this.datos?.plantilla?.totaliza_columnas == 1;
  }

  totalFila(f: Eje): number | null {
    const nums = this.columnas.map(c => this.valorCelda(f, c)).filter(v => v !== null) as number[];
    return nums.length ? nums.reduce((s, v) => s + v, 0) : null;
  }

  totalColumna(c: Eje): number | null {
    const nums = this.filas.map(f => this.valorCelda(f, c)).filter(v => v !== null) as number[];
    return nums.length ? nums.reduce((s, v) => s + v, 0) : null;
  }

  totalGeneral(): number | null {
    const nums = this.filas.map(f => this.totalFila(f)).filter(v => v !== null) as number[];
    return nums.length ? nums.reduce((s, v) => s + v, 0) : null;
  }

  /** Valor del año anterior para la misma celda. */
  private anterior(f: Eje, c: Eje): number | null {
    const p = this.partes(f, c);
    const v = this.valores[this.clave(p.anio - 1, p.idFila, p.idColumna)];
    return v === undefined ? null : v;
  }

  /** Variación en % frente al año anterior, o null si no aplica. */
  variacion(f: Eje, c: Eje): number | null {
    if (!this.esEditable(f, c)) return null;
    const actual = this.valorCelda(f, c);
    const antes = this.anterior(f, c);
    if (actual === null || antes === null || antes === 0) return null;
    return ((actual - antes) / Math.abs(antes)) * 100;
  }

  tieneAlerta(f: Eje, c: Eje): boolean {
    const limite = Number(this.datos?.plantilla?.porcentaje_alerta_variacion || 0);
    const v = this.variacion(f, c);
    return limite > 0 && v !== null && Math.abs(v) > limite;
  }

  textoAlerta(f: Eje, c: Eje): string {
    const v = this.variacion(f, c);
    if (v === null) return '';
    return `Frente al año anterior (${this.formato(this.anterior(f, c))}) cambia ${v > 0 ? '+' : ''}${v.toFixed(1).replace('.', ',')}%`;
  }

  get alertas(): { celda: string; texto: string }[] {
    const salida: { celda: string; texto: string }[] = [];
    for (const f of this.filas) {
      for (const c of this.columnas) {
        if (this.tieneAlerta(f, c)) {
          const etiqueta = this.datos.plantilla.eje_anios === 'ninguno' ? `${f.etiqueta} · ${c.etiqueta}` : (f.anio ? c.etiqueta : f.etiqueta);
          salida.push({ celda: etiqueta, texto: this.textoAlerta(f, c) });
        }
      }
    }
    return salida;
  }

  // ------------------------------------------------------------------
  // Edición tipo Excel: teclado y pegado
  // ------------------------------------------------------------------

  alEscribir(): void {
    this.hayCambios = true;
  }

  idCelda(i: number, j: number): string {
    return `celda-${i}-${j}`;
  }

  /** Enter baja, Tab y flechas se mueven entre celdas editables. */
  alTecla(evento: KeyboardEvent, i: number, j: number): void {
    const mover: { [k: string]: [number, number] } = {
      Enter: [1, 0], ArrowDown: [1, 0], ArrowUp: [-1, 0]
    };
    const input = evento.target as HTMLInputElement;
    if (evento.key === 'ArrowRight' && input.selectionStart === input.value.length) mover['ArrowRight'] = [0, 1];
    if (evento.key === 'ArrowLeft' && input.selectionStart === 0) mover['ArrowLeft'] = [0, -1];
    const delta = mover[evento.key];
    if (!delta) return;
    evento.preventDefault();
    let [ni, nj] = [i + delta[0], j + delta[1]];
    while (ni >= 0 && ni < this.filas.length && nj >= 0 && nj < this.columnas.length) {
      const destino = document.getElementById(this.idCelda(ni, nj)) as HTMLInputElement | null;
      if (destino) {
        destino.focus();
        destino.select();
        return;
      }
      ni += delta[0];
      nj += delta[1];
    }
  }

  /**
   * Pegar un bloque copiado de Excel: llena desde la celda actual hacia la
   * derecha y hacia abajo, saltando las celdas bloqueadas (años anteriores).
   */
  alPegar(evento: ClipboardEvent, i: number, j: number): void {
    const texto = evento.clipboardData?.getData('text/plain') || '';
    if (!texto.includes('\t') && !texto.includes('\n')) {
      return; // un solo valor: lo maneja el campo
    }
    evento.preventDefault();
    const renglones = texto.replace(/\r/g, '').split('\n').filter((r, k, arr) => r !== '' || k < arr.length - 1);
    const colsEditables = this.columnas.map((c, idx) => idx).filter(idx => idx >= j && this.esEditable(this.filas[i], this.columnas[idx]));
    let pegadas = 0;
    renglones.forEach((renglon, di) => {
      const fi = i + di;
      if (fi >= this.filas.length) return;
      const columnasFila = this.columnas.map((c, idx) => idx).filter(idx => idx >= j && this.esEditable(this.filas[fi], this.columnas[idx]));
      renglon.split('\t').forEach((valor, dj) => {
        const cj = (columnasFila.length ? columnasFila : colsEditables)[dj];
        if (cj === undefined) return;
        const f = this.filas[fi];
        const c = this.columnas[cj];
        if (this.esEditable(f, c)) {
          this.edicion[this.claveCelda(f, c)] = valor.trim();
          this.celdasPegadas.add(this.claveCelda(f, c));
          pegadas++;
        }
      });
    });
    if (pegadas > 0) {
      this.hayCambios = true;
      Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: `Se pegaron ${pegadas} valores. Revísalos y guarda.`, timer: 2600, showConfirmButton: false });
    }
  }

  // ------------------------------------------------------------------
  // Guardar, enviar, aprobar, devolver
  // ------------------------------------------------------------------

  guardar(despues?: () => void): void {
    const invalidas = Object.values(this.edicion).filter(t => (t || '').trim() !== '' && this.aNumero(t) === null).length;
    if (invalidas > 0) {
      Swal.fire('Revisa la tabla', `Hay ${invalidas} celda(s) con valores que no son números.`, 'warning');
      return;
    }
    const valores: any[] = [];
    for (const f of this.filas) {
      for (const c of this.columnas) {
        if (this.esEditable(f, c)) {
          const p = this.partes(f, c);
          valores.push({ id_fila: p.idFila, id_columna: p.idColumna, valor: this.aNumero(this.edicion[this.claveCelda(f, c)]) });
        }
      }
    }
    this.capturasService.guardar({ id_plantilla: this.idPlantilla, id_periodo: this.idPeriodo, nota_area: this.notaArea || null, valores }).subscribe({
      next: () => {
        this.hayCambios = false;
        this.celdasPegadas.clear();
        if (despues) {
          despues();
        } else {
          Swal.fire({ title: 'Guardado', icon: 'success', timer: 1400, showConfirmButton: false });
          this.cargar();
        }
      },
      error: (e: any) => Swal.fire('Error', mensajeError(e, 'No se pudo guardar'), 'error')
    });
  }

  async enviar(): Promise<void> {
    const alertas = this.alertas;
    const texto = alertas.length
      ? `Hay ${alertas.length} dato(s) que cambian mucho frente al año anterior. Si es correcto, explícalo en la nota del área antes de enviar.`
      : 'La tabla pasa a revisión y ya no podrás editarla, salvo que te la devuelvan.';
    const { isConfirmed } = await Swal.fire({
      title: 'Enviar a revisión',
      text: texto,
      icon: alertas.length ? 'warning' : 'question',
      showCancelButton: true,
      confirmButtonText: 'Enviar',
      cancelButtonText: 'Seguir editando',
      confirmButtonColor: 'var(--color-principal, #D98A46)'
    });
    if (!isConfirmed) return;
    this.guardar(() => {
      // Tras guardar, la captura ya existe: se consulta su id y se envía
      this.capturasService.grilla(this.idPlantilla, this.idPeriodo).subscribe((r: any) => {
        this.capturasService.enviar(r.body.captura.id).subscribe({
          next: (res: any) => {
            Swal.fire('Enviada', res.nivel ? `Quedó en ${res.nivel}.` : 'Quedó aprobada.', 'success');
            this.cargar();
          },
          error: (e: any) => Swal.fire('Error', mensajeError(e, 'No se pudo enviar'), 'error')
        });
      });
    });
  }

  async aprobar(): Promise<void> {
    const { value, isConfirmed } = await Swal.fire({
      title: 'Aprobar tabla',
      input: 'textarea',
      inputLabel: 'Observación (opcional)',
      showCancelButton: true,
      confirmButtonText: 'Aprobar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: 'var(--color-principal, #D98A46)'
    });
    if (!isConfirmed) return;
    this.capturasService.aprobarLote([this.datos.captura.id], value || null).subscribe({
      next: (r: any) => {
        Swal.fire('Listo', r.aprobadas ? 'La tabla quedó aprobada.' : 'La tabla pasó al siguiente nivel.', 'success');
        this.router.navigate([this.regresar]);
      },
      error: (e: any) => Swal.fire('Error', mensajeError(e, 'No se pudo aprobar'), 'error')
    });
  }

  async devolver(): Promise<void> {
    const { value, isConfirmed } = await Swal.fire({
      title: 'Devolver tabla',
      input: 'textarea',
      inputLabel: 'Qué deben corregir',
      inputValidator: (v) => (!v || !v.trim() ? 'Escribe qué deben corregir' : null),
      showCancelButton: true,
      confirmButtonText: 'Devolver',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#b91c1c'
    });
    if (!isConfirmed) return;
    this.capturasService.devolverLote([this.datos.captura.id], value).subscribe({
      next: () => {
        Swal.fire('Listo', 'La tabla se devolvió al área.', 'success');
        this.router.navigate([this.regresar]);
      },
      error: (e: any) => Swal.fire('Error', mensajeError(e, 'No se pudo devolver'), 'error')
    });
  }

  mejorarNota(): void {
    if (!this.notaArea.trim()) return;
    this.mejorandoNota = true;
    this.iaMejorarTextoService.mejorarTexto({ texto: this.notaArea }).subscribe({
      next: (r: any) => {
        this.mejorandoNota = false;
        if (r?.texto_mejorado) {
          this.notaArea = r.texto_mejorado;
          this.hayCambios = true;
        }
      },
      error: (e: any) => {
        this.mejorandoNota = false;
        Swal.fire('Error', mensajeError(e, 'La IA no respondió'), 'error');
      }
    });
  }

  volver(): void {
    if (!this.hayCambios) {
      this.router.navigate([this.regresar]);
      return;
    }
    Swal.fire({
      title: 'Tienes cambios sin guardar',
      icon: 'warning',
      showCancelButton: true,
      showDenyButton: true,
      confirmButtonText: 'Guardar y salir',
      denyButtonText: 'Salir sin guardar',
      cancelButtonText: 'Seguir aquí',
      confirmButtonColor: 'var(--color-principal, #D98A46)'
    }).then(r => {
      if (r.isConfirmed) this.guardar(() => this.router.navigate([this.regresar]));
      else if (r.isDenied) this.router.navigate([this.regresar]);
    });
  }

  // ------------------------------------------------------------------
  // Pestañas: narrativa, soportes, historial
  // ------------------------------------------------------------------

  cargarHistorial(): void {
    this.capturasService.historial(this.datos.captura.id).subscribe((r: any) => (this.historial = r.body));
  }

  cargarAdjuntos(): void {
    this.adjuntosService.obtenerPorCaptura(this.datos.captura.id).subscribe((r: any) => (this.adjuntos = r.body));
  }

  generarNarrativa(): void {
    if (!this.datos.captura) {
      Swal.fire('Primero guarda la tabla', 'La IA redacta con las cifras guardadas.', 'info');
      return;
    }
    this.generandoIa = true;
    this.capturasService.narrativaIa(this.datos.captura.id).subscribe({
      next: (r: any) => {
        this.generandoIa = false;
        this.datos.captura.narrativa_ia = r.narrativa_ia;
        if (!this.narrativaFinal.trim()) {
          this.narrativaFinal = r.narrativa_ia;
        }
        this.cargarHistorial();
      },
      error: (e: any) => {
        this.generandoIa = false;
        Swal.fire('Error', mensajeError(e, 'La IA no respondió'), 'error');
      }
    });
  }

  usarBorradorIa(): void {
    this.narrativaFinal = this.datos.captura?.narrativa_ia || '';
  }

  guardarNarrativa(): void {
    this.capturasService.guardarNarrativa(this.datos.captura.id, this.narrativaFinal).subscribe({
      next: () => {
        Swal.fire({ title: 'Texto guardado', icon: 'success', timer: 1400, showConfirmButton: false });
        this.datos.captura.narrativa_final = this.narrativaFinal;
        this.cargarHistorial();
      },
      error: (e: any) => Swal.fire('Error', mensajeError(e, 'No se pudo guardar el texto'), 'error')
    });
  }

  subirAdjunto(evento: Event): void {
    const input = evento.target as HTMLInputElement;
    const archivo = input.files?.[0];
    input.value = '';
    if (!archivo) return;
    if (!this.datos.captura) {
      Swal.fire('Primero guarda la tabla', 'Los soportes quedan asociados a la tabla guardada.', 'info');
      return;
    }
    this.adjuntosService.subir(this.datos.captura.id, archivo).subscribe({
      next: () => this.cargarAdjuntos(),
      error: (e: any) => Swal.fire('Error', mensajeError(e, 'No se pudo subir el archivo'), 'error')
    });
  }

  descargarAdjunto(adjunto: any): void {
    this.adjuntosService.descargar(adjunto.id).subscribe({
      next: (blob: Blob) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = adjunto.nombre_archivo;
        a.click();
        URL.revokeObjectURL(url);
      },
      error: () => Swal.fire('Error', 'No se pudo descargar el archivo', 'error')
    });
  }

  quitarAdjunto(adjunto: any): void {
    Swal.fire({
      title: '¿Quitar el soporte?',
      text: adjunto.nombre_archivo,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Quitar',
      cancelButtonText: 'Cancelar'
    }).then(r => {
      if (r.isConfirmed) {
        this.adjuntosService.eliminar(adjunto.id).subscribe({
          next: () => this.cargarAdjuntos(),
          error: (e: any) => Swal.fire('Error', mensajeError(e, 'No se pudo quitar'), 'error')
        });
      }
    });
  }

  detalleTexto(h: any): string {
    if (!h.detalle || !Array.isArray(h.detalle)) return '';
    return h.detalle.slice(0, 6).map((d: any) =>
      `${d.celda}: ${d.antes === null || d.antes === undefined ? '–' : d.antes} → ${d.despues === null || d.despues === undefined ? '–' : d.despues}`
    ).join(' · ') + (h.detalle.length > 6 ? ` · y ${h.detalle.length - 6} más` : '');
  }
}
