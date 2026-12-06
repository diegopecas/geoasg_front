import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { catchError } from 'rxjs/operators';
import { CrudBaseService } from './crud-base.service';

@Injectable({
  providedIn: 'root'
})
export class PeriodosReporteService extends CrudBaseService {
  constructor(http: HttpClient) {
    super(http, 'periodos-reporte');
  }

  /** El periodo abierto más reciente (el que se captura por defecto). */
  obtenerActual() {
    return this.http.get<any>(`${this.servicio}/actual`, { observe: 'response' }).pipe(catchError(this.handleError));
  }
}
