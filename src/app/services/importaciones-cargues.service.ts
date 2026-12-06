import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { environment } from '../../environments/environment';
import { httpOptions } from './http';

@Injectable({
  providedIn: 'root'
})
export class ImportacionesCarguesService {

  private servicio = environment.api + 'importaciones';

  constructor(private http: HttpClient) {}

  obtenerTodos() {
    return this.http.get<any>(this.servicio, { observe: 'response' }).pipe(catchError(this.handleError));
  }

  /** Sube el libro y devuelve la vista previa (no guarda cifras todavía). */
  validar(archivo: File, idImportacion: string, idPeriodo: string) {
    const datos = new FormData();
    datos.append('archivo', archivo);
    datos.append('id_importacion', idImportacion);
    datos.append('id_periodo', idPeriodo);
    return this.http.post<any>(`${this.servicio}/validar`, datos).pipe(catchError(this.handleError));
  }

  aplicar(idArchivo: string, idImportacion: string, idPeriodo: string) {
    return this.http.post<any>(`${this.servicio}/aplicar`, { id_archivo: idArchivo, id_importacion: idImportacion, id_periodo: idPeriodo }, httpOptions)
      .pipe(catchError(this.handleError));
  }

  private handleError(error: HttpErrorResponse) {
    return throwError(() => error);
  }
}
