import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';
import { catchError, map, tap } from 'rxjs/operators';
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

  // Id del periodo abierto guardado mientras dura la sesión de la pestaña
  private idActualEnMemoria?: string | null;

  /**
   * Id del periodo abierto para pantallas que solo lo necesitan de referencia
   * (el menú). Se consulta una sola vez, sin spinner, y luego sale de memoria.
   */
  obtenerIdActualEnSegundoPlano(): Observable<string | null> {
    if (this.idActualEnMemoria !== undefined) {
      return of(this.idActualEnMemoria);
    }
    return this.http.get<any>(`${this.servicio}/actual`, { headers: { 'X-Silent': '1' } }).pipe(
      map((periodo: any) => periodo?.id || null),
      tap((id) => (this.idActualEnMemoria = id)),
      catchError(() => of(null))
    );
  }
}
