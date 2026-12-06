import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { catchError } from 'rxjs/operators';
import { CrudBaseService } from './crud-base.service';

@Injectable({
  providedIn: 'root'
})
export class PlantillasTablaService extends CrudBaseService {
  constructor(http: HttpClient) {
    super(http, 'plantillas-tabla');
  }

  /** Todas las plantillas con filas y columnas (arma la plantilla Excel del cargue histórico). */
  obtenerEstructura() {
    return this.http.get<any>(`${this.servicio}/estructura`, { observe: 'response' }).pipe(catchError(this.handleError));
  }
}
