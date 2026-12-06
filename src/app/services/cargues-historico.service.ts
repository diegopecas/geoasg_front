import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { environment } from '../../environments/environment';
import { httpOptions } from './http';

/** Valor plano que sale del Excel del cargue histórico. */
export interface ValorCargue {
  codigo_plantilla: string;
  anio: number;
  codigo_fila: string | null;
  codigo_columna: string | null;
  valor: number | string | null;
}

@Injectable({
  providedIn: 'root'
})
export class CarguesHistoricoService {

  private servicio = environment.api + 'cargues-historico';

  constructor(private http: HttpClient) {}

  obtenerTodos() {
    return this.http.get<any>(this.servicio, { observe: 'response' }).pipe(catchError(this.handleError));
  }

  validar(valores: ValorCargue[]) {
    return this.http.post<any>(`${this.servicio}/validar`, { valores }, httpOptions).pipe(catchError(this.handleError));
  }

  aplicar(nombreArchivo: string, valores: ValorCargue[]) {
    return this.http.post<any>(`${this.servicio}/aplicar`, { nombre_archivo: nombreArchivo, valores }, httpOptions).pipe(catchError(this.handleError));
  }

  private handleError(error: HttpErrorResponse) {
    return throwError(() => error);
  }
}
