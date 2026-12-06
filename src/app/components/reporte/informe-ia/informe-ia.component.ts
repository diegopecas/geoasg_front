import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import Swal from 'sweetalert2';
import { HeaderComponent } from '../../../common/header/header.component';
import { TablasComponent } from '../../../common/tablas/tablas.component';
import { SelectorPeriodoComponent } from '../../../common/selector-periodo/selector-periodo.component';
import { InformeBorradoresService } from '../../../services/informe-borradores.service';
import { InformesService } from '../../../services/informes.service';
import { mensajeError } from '../../../services/crud-base.service';

/**
 * Informe con IA por capítulos: la IA propone el texto de cada capítulo con las
 * tablas aprobadas y la base de conocimiento, una persona lo ajusta y lo marca
 * como revisado, y el informe se descarga en Word o PDF.
 */
@Component({
  selector: 'app-informe-ia',
  templateUrl: './informe-ia.component.html',
  styleUrls: ['../reporte-comun.scss', './informe-ia.component.scss'],
  standalone: true,
  imports: [CommonModule, FormsModule, HeaderComponent, TablasComponent, SelectorPeriodoComponent]
})
export class InformeIaComponent {

  titulo = 'Informe con IA por capítulos';
  periodo: any = null;
  capitulos: any[] = [];
  documentos: any[] = [];
  abierto: string | null = null;
  generando: string | null = null;
  descargando = false;

  titulosDocumentos = [
    { clave: 'titulo', alias: 'Documento', alinear: 'izquierda' },
    { clave: 'formato_texto', alias: 'Formato', alinear: 'centrado' },
    { clave: 'estado', alias: 'Estado', alinear: 'centrado' },
    { clave: 'usuario', alias: 'Generado por', alinear: 'izquierda' }
  ];
  accionesDocumentos = [{ id: 'descargar', label: 'Descargar', iconoClase: 'fas fa-download' }];

  constructor(private servicio: InformeBorradoresService, private informesService: InformesService) { }

  get revisados(): number {
    return this.capitulos.filter(c => c.estado === 'revisado').length;
  }

  get sinGenerar(): number {
    return this.capitulos.filter(c => c.estado === 'sin_generar').length;
  }

  alCambiarPeriodo(periodo: any): void {
    this.periodo = periodo;
    this.cargar();
  }

  cargar(): void {
    this.servicio.obtener(this.periodo.id).subscribe((r: any) => {
      this.capitulos = (r.body.capitulos as any[]).map(c => ({ ...c, texto: c.texto_final || c.texto_ia || '' }));
      this.documentos = (r.body.documentos as any[]).map(d => ({ ...d, formato_texto: d.formato === 'pdf' ? 'PDF' : 'Word' }));
    });
  }

  alternar(c: any): void {
    this.abierto = this.abierto === c.id_capitulo ? null : c.id_capitulo;
  }

  /** Genera un capítulo, o todos los que no tienen borrador (una sola llamada al back). */
  async generar(capitulo?: any): Promise<void> {
    if (capitulo?.estado === 'revisado') {
      const { isConfirmed } = await Swal.fire({
        title: 'El capítulo ya está revisado',
        text: 'La IA propone un texto nuevo; el texto revisado no se pierde hasta que lo cambies y guardes.',
        icon: 'question', showCancelButton: true, confirmButtonText: 'Generar', cancelButtonText: 'Cancelar',
        confirmButtonColor: 'var(--color-principal, #D98A46)'
      });
      if (!isConfirmed) return;
    }
    this.generando = capitulo ? capitulo.id_capitulo : 'todos';
    this.servicio.generar(this.periodo.id, capitulo ? [capitulo.id_capitulo] : [], !capitulo).subscribe({
      next: (r: any) => {
        this.generando = null;
        const fallos = r.fallidos?.length ? ` No se pudieron generar: ${r.fallidos.map((f: any) => f.capitulo).join(', ')}.` : '';
        Swal.fire(r.generados ? 'Listo' : 'Sin cambios', `Capítulos generados: ${r.generados}.${fallos}`, fallos ? 'warning' : 'success');
        this.cargar();
        if (capitulo) this.abierto = capitulo.id_capitulo;
      },
      error: (e: any) => {
        this.generando = null;
        const fallos = e?.error?.fallidos;
        Swal.fire('Error', fallos?.length ? fallos[0].error : mensajeError(e, 'No se pudo generar'), 'error');
      }
    });
  }

  usarTextoIa(c: any): void {
    c.texto = c.texto_ia || '';
  }

  guardar(c: any, revisado: boolean): void {
    this.servicio.guardar(this.periodo.id, c.id_capitulo, c.texto, revisado).subscribe({
      next: () => {
        Swal.fire('Listo', revisado ? 'El capítulo quedó revisado.' : 'El texto quedó guardado.', 'success');
        this.cargar();
      },
      error: (e: any) => Swal.fire('Error', mensajeError(e, 'No se pudo guardar'), 'error')
    });
  }

  async documento(formato: 'docx' | 'pdf'): Promise<void> {
    const pendientes = this.capitulos.length - this.revisados;
    if (pendientes > 0) {
      const { isConfirmed } = await Swal.fire({
        title: 'Hay capítulos sin revisar',
        text: `${pendientes} capítulo(s) aún no están revisados. El documento se genera igual y los marca como pendientes.`,
        icon: 'question', showCancelButton: true, confirmButtonText: 'Generar borrador', cancelButtonText: 'Cancelar',
        confirmButtonColor: 'var(--color-principal, #D98A46)'
      });
      if (!isConfirmed) return;
    }
    this.descargando = true;
    this.servicio.documento(this.periodo.id, formato).subscribe({
      next: (r: any) => {
        this.descargando = false;
        this.cargar();
        this.descargar({ id: r.id, titulo: r.titulo, formato: r.formato });
      },
      error: (e: any) => {
        this.descargando = false;
        Swal.fire('Error', mensajeError(e, 'No se pudo generar el documento'), 'error');
      }
    });
  }

  descargar(doc: any): void {
    this.informesService.descargar(doc.id).subscribe({
      next: (blob: Blob) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = (doc.titulo || 'Informe').replace(/[^\p{L}\p{N} _.-]/gu, '') + (doc.formato === 'pdf' ? '.pdf' : '.docx');
        a.click();
        URL.revokeObjectURL(url);
      },
      error: () => Swal.fire('Error', 'No se pudo descargar el documento', 'error')
    });
  }

  clicDocumento(evento: any): void {
    if (evento.accion === 'descargar') this.descargar(evento.registro);
  }

  palabras(texto: string): number {
    return (texto || '').trim().split(/\s+/).filter(x => x).length;
  }
}
