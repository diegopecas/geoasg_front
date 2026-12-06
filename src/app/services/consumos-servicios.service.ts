import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { environment } from '../../environments/environment';
import { httpOptions } from './http';

@Injectable({
  providedIn: 'root'
})
export class ConsumosServiciosService {

  private servicio = environment.api + 'consumos';

  constructor(private http: HttpClient) {}

  obtener(anio: number, idSede = '') {
    return this.http.get<any>(this.servicio, { params: { anio, id_sede: idSede }, observe: 'response' }).pipe(catchError(this.handleError));
  }

  /** Trae y guarda el año completo desde Energy Master (una sola llamada). */
  sincronizar(anio: number) {
    return this.http.post<any>(`${this.servicio}/sincronizar`, { anio }, httpOptions).pipe(catchError(this.handleError));
  }

  /** Pasa la energía del año a los datos de actividad de la huella. */
  pasarAHuella(idPeriodo: string, idFactor: string) {
    return this.http.post<any>(`${this.servicio}/pasar-huella`, { id_periodo: idPeriodo, id_factor: idFactor }, httpOptions).pipe(catchError(this.handleError));
  }

  private handleError(error: HttpErrorResponse) {
    return throwError(() => error);
  }
}
