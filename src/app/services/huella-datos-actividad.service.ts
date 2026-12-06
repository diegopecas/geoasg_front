import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { catchError } from 'rxjs/operators';
import { environment } from '../../environments/environment';
import { CrudBaseService } from './crud-base.service';

@Injectable({
  providedIn: 'root'
})
export class HuellaDatosActividadService extends CrudBaseService {
  constructor(http: HttpClient) {
    super(http, 'huella-datos-actividad');
  }

  obtenerPorPeriodo(idPeriodo: string) {
    return this.http.get<any>(this.servicio, { params: { id_periodo: idPeriodo }, observe: 'response' }).pipe(catchError(this.handleError));
  }

  /** Emisiones del periodo por alcance, categoría y sede, con el año anterior. */
  resultados(idPeriodo: string) {
    return this.http.get<any>(environment.api + 'huella/resultados', { params: { id_periodo: idPeriodo }, observe: 'response' }).pipe(catchError(this.handleError));
  }
}
