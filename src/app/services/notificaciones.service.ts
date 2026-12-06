import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { environment } from '../../environments/environment';
import { httpOptions } from './http';

/** Avisos de la campana (no confundir con notification.service, que muestra mensajes en pantalla). */
@Injectable({
  providedIn: 'root'
})
export class NotificacionesService {

  private servicio = environment.api + 'notificaciones';

  constructor(private http: HttpClient) {}

  obtenerTodas(soloNoLeidas = false) {
    return this.http.get<any>(this.servicio, { params: soloNoLeidas ? { solo_no_leidas: 1 } : {}, observe: 'response' }).pipe(catchError(this.handleError));
  }

  conteo() {
    return this.http.get<any>(`${this.servicio}/conteo`, { headers: { 'X-Silent': '1' } }).pipe(catchError(this.handleError));
  }

  /** Marca varias en una sola llamada, o todas. */
  marcarLeidas(ids: string[], todas = false) {
    return this.http.put<any>(`${this.servicio}/leer`, todas ? { todas: true } : { ids }, httpOptions).pipe(catchError(this.handleError));
  }

  private handleError(error: HttpErrorResponse) {
    return throwError(() => error);
  }
}
