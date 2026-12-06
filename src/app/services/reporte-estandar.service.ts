import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class ReporteEstandarService {

  private servicio = environment.api + 'reporte-estandar';

  constructor(private http: HttpClient) {}

  obtener(idEstandar: string, idPeriodo: string) {
    return this.http.get<any>(this.servicio, { params: { id_estandar: idEstandar, id_periodo: idPeriodo }, observe: 'response' }).pipe(catchError(this.handleError));
  }

  private handleError(error: HttpErrorResponse) {
    return throwError(() => error);
  }
}
