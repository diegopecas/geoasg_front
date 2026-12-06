import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { environment } from '../../environments/environment';

/** Lo que devuelve el buscador del menú: usuarios y tablas del reporte. */
export interface ResultadoBuscador {
  tipo: 'usuario' | 'tabla';
  id_destino: string;
  nombre_completo: string;
  detalle: string;
}

@Injectable({
  providedIn: 'root'
})
export class BuscadorService {

  private servicio = environment.api + 'buscador';

  constructor(private http: HttpClient) {}

  /** No distingue mayúsculas ni tildes: lo resuelve el back. */
  buscar(texto: string): Observable<ResultadoBuscador[]> {
    if (!texto || texto.trim().length < 2) {
      return of([]);
    }
    return this.http.get<ResultadoBuscador[]>(this.servicio, { params: { texto: texto.trim() }, headers: { 'X-Silent': '1' } }).pipe(
      map((r) => r || []),
      catchError(() => of([]))
    );
  }
}
