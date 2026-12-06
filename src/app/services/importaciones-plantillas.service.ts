import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { catchError } from 'rxjs/operators';
import { CrudBaseService } from './crud-base.service';

@Injectable({
  providedIn: 'root'
})
export class ImportacionesPlantillasService extends CrudBaseService {
  constructor(http: HttpClient) {
    super(http, 'importaciones-plantillas');
  }

  /** Libro de Excel de ejemplo con las tablas en las celdas mapeadas. */
  libroEjemplo(id: string) {
    return this.http.get(`${this.servicio}/${id}/libro-ejemplo`, { responseType: 'blob' }).pipe(catchError(this.handleError));
  }
}
