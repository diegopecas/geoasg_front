import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { CrudBaseService } from './crud-base.service';

@Injectable({
  providedIn: 'root'
})
export class InformeCapitulosService extends CrudBaseService {
  constructor(http: HttpClient) {
    super(http, 'informe-capitulos');
  }
}
