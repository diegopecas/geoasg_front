import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { catchError } from 'rxjs/operators';
import { environment } from '../../environments/environment';
import { CrudBaseService } from './crud-base.service';

@Injectable({
  providedIn: 'root'
})
export class IndicadoresClaveService extends CrudBaseService {
  constructor(http: HttpClient) {
    super(http, 'indicadores-clave');
  }

  /** Indicadores activos con su serie de años (solo tablas aprobadas). */
  tablero() {
    return this.http.get<any>(environment.api + 'tablero', { observe: 'response' }).pipe(catchError(this.handleError));
  }
}
