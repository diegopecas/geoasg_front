import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { environment } from '../../environments/environment';
import { httpOptions } from './http';

/** Informe con IA por capítulos (borradores, revisión y documento). */
@Injectable({
  providedIn: 'root'
})
export class InformeBorradoresService {

  private servicio = environment.api + 'informe-ia';

  constructor(private http: HttpClient) {}

  obtener(idPeriodo: string) {
    return this.http.get<any>(this.servicio, { params: { id_periodo: idPeriodo }, observe: 'response' }).pipe(catchError(this.handleError));
  }

  /** Genera en una sola llamada los capítulos pedidos, o todos. */
  generar(idPeriodo: string, idsCapitulo: string[] = [], soloPendientes = false) {
    return this.http.post<any>(`${this.servicio}/generar`, { id_periodo: idPeriodo, ids_capitulo: idsCapitulo, solo_pendientes: soloPendientes }, httpOptions)
      .pipe(catchError(this.handleError));
  }

  guardar(idPeriodo: string, idCapitulo: string, textoFinal: string, revisado: boolean) {
    return this.http.put<any>(`${this.servicio}/borrador`, { id_periodo: idPeriodo, id_capitulo: idCapitulo, texto_final: textoFinal, revisado }, httpOptions)
      .pipe(catchError(this.handleError));
  }

  documento(idPeriodo: string, formato: 'docx' | 'pdf') {
    return this.http.post<any>(`${this.servicio}/documento`, { id_periodo: idPeriodo, formato }, httpOptions).pipe(catchError(this.handleError));
  }

  private handleError(error: HttpErrorResponse) {
    return throwError(() => error);
  }
}
