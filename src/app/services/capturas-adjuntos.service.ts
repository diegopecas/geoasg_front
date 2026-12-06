import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { environment } from '../../environments/environment';
import { httpOptions } from './http';

@Injectable({
  providedIn: 'root'
})
export class CapturasAdjuntosService {

  private servicio = environment.api + 'capturas-adjuntos';

  constructor(private http: HttpClient) {}

  obtenerPorCaptura(idCaptura: string) {
    return this.http.get<any>(this.servicio, { params: { id_captura: idCaptura }, observe: 'response' }).pipe(catchError(this.handleError));
  }

  subir(idCaptura: string, archivo: File) {
    const form = new FormData();
    form.append('id_captura', idCaptura);
    form.append('archivo', archivo, archivo.name);
    return this.http.post<any>(this.servicio, form).pipe(catchError(this.handleError));
  }

  /** Descarga con el token de sesión (blob). */
  descargar(id: string) {
    return this.http.get(`${this.servicio}/descargar/${id}`, { responseType: 'blob' }).pipe(catchError(this.handleError));
  }

  eliminar(id: string) {
    return this.http.request<any>('delete', this.servicio, { ...httpOptions, body: { id } }).pipe(catchError(this.handleError));
  }

  private handleError(error: HttpErrorResponse) {
    return throwError(() => error);
  }
}
