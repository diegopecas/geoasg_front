import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { catchError } from 'rxjs/operators';
import { CrudBaseService } from './crud-base.service';

@Injectable({
  providedIn: 'root'
})
export class HuellaFactoresEmisionService extends CrudBaseService {
  constructor(http: HttpClient) {
    super(http, 'huella-factores-emision');
  }

  /** Categorías del GHG Protocol con su alcance. */
  categorias() {
    return this.http.get<any>(`${this.servicio}/categorias`, { observe: 'response' }).pipe(catchError(this.handleError));
  }
}
