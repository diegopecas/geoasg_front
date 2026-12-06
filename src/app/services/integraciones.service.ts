import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { environment } from '../../environments/environment';
import { httpOptions } from './http';

/** Configuración de Energy Master y de Microsoft Entra ID. El secreto nunca vuelve del back. */
@Injectable({
  providedIn: 'root'
})
export class IntegracionesService {

  private servicio = environment.api + 'integraciones';

  constructor(private http: HttpClient) {}

  obtener(codigo: 'energy_master' | 'entra_id') {
    return this.http.get<any>(`${this.servicio}/${codigo}`, { observe: 'response' }).pipe(catchError(this.handleError));
  }

  guardar(codigo: 'energy_master' | 'entra_id', data: any) {
    return this.http.put<any>(`${this.servicio}/${codigo}`, data, httpOptions).pipe(catchError(this.handleError));
  }

  private handleError(error: HttpErrorResponse) {
    return throwError(() => error);
  }
}
