import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { environment } from '../../environments/environment';
import { httpOptions } from './http';

@Injectable({
  providedIn: 'root'
})
export class ExportacionesService {

  private servicio = environment.api + 'exportaciones';

  constructor(private http: HttpClient) {}

  obtenerTodas() {
    return this.http.get<any>(this.servicio, { observe: 'response' }).pipe(catchError(this.handleError));
  }

  generar() {
    return this.http.post<any>(`${this.servicio}/generar`, {}, httpOptions).pipe(catchError(this.handleError));
  }

  descargar(id: string) {
    return this.http.get(`${this.servicio}/descargar/${id}`, { responseType: 'blob' }).pipe(catchError(this.handleError));
  }

  private handleError(error: HttpErrorResponse) {
    return throwError(() => error);
  }
}
