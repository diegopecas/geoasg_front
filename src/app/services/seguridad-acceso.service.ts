import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { environment } from '../../environments/environment';
import { httpOptions } from './http';

@Injectable({
  providedIn: 'root'
})
export class SeguridadAccesoService {

  private servicio = environment.api + 'seguridad-acceso';

  constructor(private http: HttpClient) {}

  obtener() {
    return this.http.get<any>(this.servicio, { observe: 'response' }).pipe(catchError(this.handleError));
  }

  guardar(data: any) {
    return this.http.put<any>(this.servicio, data, httpOptions).pipe(catchError(this.handleError));
  }

  probarCorreo() {
    return this.http.post<any>(`${this.servicio}/probar-correo`, {}, httpOptions).pipe(catchError(this.handleError));
  }

  private handleError(error: HttpErrorResponse) {
    return throwError(() => error);
  }
}
