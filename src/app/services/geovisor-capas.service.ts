import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { catchError } from 'rxjs/operators';
import { environment } from '../../environments/environment';
import { CrudBaseService } from './crud-base.service';

@Injectable({
  providedIn: 'root'
})
export class GeovisorCapasService extends CrudBaseService {
  constructor(http: HttpClient) {
    super(http, 'geovisor-capas');
  }

  /** Sedes con consumos y emisiones del periodo, más las capas activas. */
  datosMapa(idPeriodo: string) {
    return this.http.get<any>(environment.api + 'geovisor/datos', { params: { id_periodo: idPeriodo }, observe: 'response' }).pipe(catchError(this.handleError));
  }
}
