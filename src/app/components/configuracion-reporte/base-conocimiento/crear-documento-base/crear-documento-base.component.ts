import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import Swal from 'sweetalert2';
import { HeaderComponent } from '../../../../common/header/header.component';
import { InformeBaseDocumentosService } from '../../../../services/informe-base-documentos.service';
import { mensajeError } from '../../../../services/crud-base.service';
import { NumeroCoPipe } from '../../../../common/pipes/numero-co.pipe';

/**
 * Sube un documento a la base de conocimiento. Los PDF se leen aquí con pdf.js
 * (el texto viaja al back); Word y texto los lee el back.
 */
@Component({
  selector: 'app-crear-documento-base',
  templateUrl: './crear-documento-base.component.html',
  styleUrls: ['../../../reporte/reporte-comun.scss'],
  standalone: true,
  imports: [CommonModule, FormsModule, HeaderComponent, NumeroCoPipe]
})
export class CrearDocumentoBaseComponent {

  titulo = 'Agregar documento';
  regresar = '/configuracion-reporte/base-conocimiento';
  tipos = [
    { codigo: 'informe_anterior', nombre: 'Informe anterior' },
    { codigo: 'guia_estilo', nombre: 'Guía de estilo' },
    { codigo: 'glosario', nombre: 'Glosario' },
    { codigo: 'otro', nombre: 'Otro' }
  ];
  model: any = { tipo: 'informe_anterior', titulo: '', anio: '' };
  archivo: File | null = null;
  textoPdf = '';
  leyendo = false;
  progreso = '';
  guardando = false;

  constructor(private servicio: InformeBaseDocumentosService, private router: Router) { }

  async alEscogerArchivo(evento: Event): Promise<void> {
    const input = evento.target as HTMLInputElement;
    const archivo = input.files?.[0] || null;
    this.archivo = archivo;
    this.textoPdf = '';
    if (!archivo) return;
    if (!this.model.titulo) {
      this.model.titulo = archivo.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ');
    }
    if (archivo.name.toLowerCase().endsWith('.pdf')) {
      await this.leerPdf(archivo);
    }
  }

  private async leerPdf(archivo: File): Promise<void> {
    this.leyendo = true;
    try {
      const pdfjs: any = await import('pdfjs-dist');
      // El lector corre en el mismo hilo (sin archivo de worker aparte que configurar en el build)
      (globalThis as any).pdfjsWorker = await import('pdfjs-dist/build/pdf.worker.min.mjs' as any);
      const documento = await pdfjs.getDocument({ data: new Uint8Array(await archivo.arrayBuffer()) }).promise;
      const paginas: string[] = [];
      for (let i = 1; i <= documento.numPages; i++) {
        this.progreso = `Leyendo página ${i} de ${documento.numPages}`;
        const contenido = await (await documento.getPage(i)).getTextContent();
        let texto = '';
        for (const item of contenido.items as any[]) {
          texto += item.str + (item.hasEOL ? '\n' : ' ');
        }
        paginas.push(texto.trim());
      }
      this.textoPdf = paginas.join('\n\n');
      if (this.textoPdf.replace(/\s/g, '').length < 200) {
        Swal.fire('PDF sin texto', 'El PDF parece escaneado (imágenes): no tiene texto para leer.', 'warning');
        this.textoPdf = '';
      }
    } catch {
      Swal.fire('Error', 'No se pudo leer el PDF', 'error');
    } finally {
      this.leyendo = false;
      this.progreso = '';
    }
  }

  guardar(): void {
    if (!this.model.titulo?.trim() || !this.archivo) {
      Swal.fire('Advertencia', 'Escoge el archivo y escribe el título', 'warning');
      return;
    }
    const esPdf = this.archivo.name.toLowerCase().endsWith('.pdf');
    if (esPdf && !this.textoPdf) {
      Swal.fire('Advertencia', 'El PDF no tiene texto para guardar', 'warning');
      return;
    }
    this.guardando = true;
    const peticion = esPdf
      ? this.servicio.crearConTexto({ tipo: this.model.tipo, titulo: this.model.titulo, anio: String(this.model.anio || ''), nombre_archivo: this.archivo.name, texto: this.textoPdf })
      : this.servicio.crearConArchivo(this.archivo, this.model.tipo, this.model.titulo, String(this.model.anio || ''));
    peticion.subscribe({
      next: (r: any) => {
        this.guardando = false;
        Swal.fire('Listo', `El documento quedó en la base de conocimiento en ${r.fragmentos} fragmentos.`, 'success');
        this.volver();
      },
      error: (e: any) => {
        this.guardando = false;
        Swal.fire('Error', mensajeError(e, 'No se pudo guardar el documento'), 'error');
      }
    });
  }

  volver(): void {
    this.router.navigate([this.regresar]);
  }
}
