import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { environment } from '../../environments/environment';
import { httpOptions } from './http';

/**
 * Capturas del reporte: grilla, guardar, enviar, bandeja, aprobar y devolver en
 * lote (una sola llamada por lote), historial, avance y narrativa.
 */
@Injectable({
  providedIn: 'root'
})
export class CapturasService {

  private servicio = environment.api + 'capturas';

  constructor(private http: HttpClient) {}

  misTablas(idPeriodo: string) {
    return this.http.get<any>(`${this.servicio}/mis-tablas`, { params: { id_periodo: idPeriodo }, observe: 'response' }).pipe(catchError(this.handleError));
  }

  grilla(idPlantilla: string, idPeriodo: string) {
    return this.http.get<any>(`${this.servicio}/grilla`, { params: { id_plantilla: idPlantilla, id_periodo: idPeriodo }, observe: 'response' }).pipe(catchError(this.handleError));
  }

  guardar(data: { id_plantilla: string; id_periodo: string; nota_area: string | null; valores: any[] }) {
    return this.http.post<any>(`${this.servicio}/guardar`, data, httpOptions).pipe(catchError(this.handleError));
  }

  enviar(idCaptura: string, observacion: string | null = null) {
    return this.http.post<any>(`${this.servicio}/enviar`, { id_captura: idCaptura, observacion }, httpOptions).pipe(catchError(this.handleError));
  }

  bandeja(idPeriodo: string) {
    return this.http.get<any>(`${this.servicio}/bandeja`, { params: { id_periodo: idPeriodo }, observe: 'response' }).pipe(catchError(this.handleError));
  }

  aprobarLote(ids: string[], observacion: string | null) {
    return this.http.post<any>(`${this.servicio}/aprobar-lote`, { ids, observacion }, httpOptions).pipe(catchError(this.handleError));
  }

  devolverLote(ids: string[], observacion: string) {
    return this.http.post<any>(`${this.servicio}/devolver-lote`, { ids, observacion }, httpOptions).pipe(catchError(this.handleError));
  }

  historial(idCaptura: string) {
    return this.http.get<any>(`${this.servicio}/${idCaptura}/historial`, { observe: 'response' }).pipe(catchError(this.handleError));
  }

  avance(idPeriodo: string) {
    return this.http.get<any>(`${this.servicio}/avance`, { params: { id_periodo: idPeriodo }, observe: 'response' }).pipe(catchError(this.handleError));
  }

  narrativaIa(idCaptura: string) {
    return this.http.post<any>(`${this.servicio}/narrativa-ia`, { id_captura: idCaptura }, httpOptions).pipe(catchError(this.handleError));
  }

  guardarNarrativa(idCaptura: string, narrativaFinal: string) {
    return this.http.put<any>(`${this.servicio}/narrativa`, { id_captura: idCaptura, narrativa_final: narrativaFinal }, httpOptions).pipe(catchError(this.handleError));
  }

  private handleError(error: HttpErrorResponse) {
    return throwError(() => error);
  }
}
