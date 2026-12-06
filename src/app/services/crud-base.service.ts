import { HttpClient, HttpErrorResponse, HttpResponse } from '@angular/common/http';
import { throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { environment } from '../../environments/environment';
import { httpOptions } from './http';

/**
 * Base de los servicios CRUD del reporte: mismas rutas que el back
 * (GET lista, GET /:id, POST, PUT, DELETE con { id } en el cuerpo).
 * Las lecturas devuelven HttpResponse (observe: 'response') como el resto del proyecto.
 */
export abstract class CrudBaseService {

  protected servicio: string;

  constructor(protected http: HttpClient, recurso: string) {
    this.servicio = environment.api + recurso;
  }

  obtenerTodos() {
    return this.http.get<any>(this.servicio, { observe: 'response' }).pipe(catchError(this.handleError));
  }

  obtenerPorId(id: string) {
    return this.http.get<any>(`${this.servicio}/${id}`, { observe: 'response' }).pipe(catchError(this.handleError));
  }

  crear(data: any) {
    return this.http.post<any>(this.servicio, data, httpOptions).pipe(catchError(this.handleError));
  }

  actualizar(data: any) {
    return this.http.put<any>(this.servicio, data, httpOptions).pipe(catchError(this.handleError));
  }

  eliminar(id: string) {
    return this.http.request<any>('delete', this.servicio, { ...httpOptions, body: { id } }).pipe(catchError(this.handleError));
  }

  protected handleError(error: HttpErrorResponse) {
    return throwError(() => error);
  }
}

/** Mensaje de error del back ({ error: '...' }) o uno por defecto. */
export function mensajeError(error: any, porDefecto: string): string {
  return error?.error?.error || error?.error?.message || porDefecto;
}
