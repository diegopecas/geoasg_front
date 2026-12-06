import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { environment } from '../../environments/environment';
import { httpOptions } from './http';

@Injectable({
  providedIn: 'root'
})
export class InformesService {

  private servicio = environment.api + 'informes';

  constructor(private http: HttpClient) {}

  obtenerPorPeriodo(idPeriodo: string) {
    return this.http.get<any>(this.servicio, { params: { id_periodo: idPeriodo }, observe: 'response' }).pipe(catchError(this.handleError));
  }

  generar(idPeriodo: string) {
    return this.http.post<any>(`${this.servicio}/generar`, { id_periodo: idPeriodo }, httpOptions).pipe(catchError(this.handleError));
  }

  /** Descarga el .docx con el token de sesión (blob). */
  descargar(id: string) {
    return this.http.get(`${this.servicio}/descargar/${id}`, { responseType: 'blob' }).pipe(catchError(this.handleError));
  }

  private handleError(error: HttpErrorResponse) {
    return throwError(() => error);
  }
}
