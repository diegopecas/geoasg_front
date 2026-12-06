import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { catchError } from 'rxjs/operators';
import { httpOptions } from './http';
import { CrudBaseService } from './crud-base.service';

@Injectable({
  providedIn: 'root'
})
export class InformeBaseDocumentosService extends CrudBaseService {
  constructor(http: HttpClient) {
    super(http, 'informe-base-documentos');
  }

  /** Word o texto: el back lee el archivo. */
  crearConArchivo(archivo: File, tipo: string, titulo: string, anio: string) {
    const datos = new FormData();
    datos.append('archivo', archivo);
    datos.append('tipo', tipo);
    datos.append('titulo', titulo);
    datos.append('anio', anio || '');
    return this.http.post<any>(this.servicio, datos).pipe(catchError(this.handleError));
  }

  /** PDF: el texto ya viene extraído en el navegador con pdf.js. */
  crearConTexto(data: { tipo: string; titulo: string; anio: string; nombre_archivo: string; texto: string }) {
    return this.http.post<any>(this.servicio, data, httpOptions).pipe(catchError(this.handleError));
  }
}
