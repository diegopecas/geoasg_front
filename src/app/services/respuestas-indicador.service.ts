import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { environment } from '../../environments/environment';
import { httpOptions } from './http';

/** Índice de contenido: una fila por indicador y periodo. */
@Injectable({
  providedIn: 'root'
})
export class RespuestasIndicadorService {

  private servicio = environment.api + 'indice-contenido';

  constructor(private http: HttpClient) {}

  obtenerIndice(idPeriodo: string) {
    return this.http.get<any>(this.servicio, { params: { id_periodo: idPeriodo }, observe: 'response' }).pipe(catchError(this.handleError));
  }

  guardar(data: any) {
    return this.http.put<any>(this.servicio, data, httpOptions).pipe(catchError(this.handleError));
  }

  private handleError(error: HttpErrorResponse) {
    return throwError(() => error);
  }
}
