import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { catchError } from 'rxjs/operators';
import { CrudBaseService } from './crud-base.service';

@Injectable({
  providedIn: 'root'
})
export class NivelesAprobacionService extends CrudBaseService {
  constructor(http: HttpClient) {
    super(http, 'niveles-aprobacion');
  }

  /** Permisos que pueden aprobar un nivel. */
  obtenerPermisos() {
    return this.http.get<any>(`${this.servicio}/permisos`, { observe: 'response' }).pipe(catchError(this.handleError));
  }
}
