import { HttpClient, HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { environment } from '../../environments/environment';
import { httpOptions } from './http';

/**
 * Segundo factor (login y Mi perfil) e inicio con Microsoft Entra ID.
 * Las rutas del login son públicas en el back; van con el tenant escogido.
 */
@Injectable({
  providedIn: 'root'
})
export class AutenticacionService {

  private api = environment.api;

  constructor(private http: HttpClient) {}

  /** Segundo paso del login con el código de la app autenticadora. */
  verificarMfaLogin(mfaToken: string, codigo: string) {
    return this.http.post<any>(`${this.api}usuarios-auth/mfa`, { mfa_token: mfaToken, codigo }, httpOptions).pipe(catchError(this.handleError));
  }

  estadoMfa() {
    return this.http.get<any>(`${this.api}mfa/estado`, { observe: 'response' }).pipe(catchError(this.handleError));
  }

  iniciarMfa() {
    return this.http.post<any>(`${this.api}mfa/iniciar`, {}, httpOptions).pipe(catchError(this.handleError));
  }

  confirmarMfa(mfaToken: string, codigo: string) {
    return this.http.post<any>(`${this.api}mfa/confirmar`, { mfa_token: mfaToken, codigo }, httpOptions).pipe(catchError(this.handleError));
  }

  desactivarMfa(clave: string) {
    return this.http.post<any>(`${this.api}mfa/desactivar`, { clave }, httpOptions).pipe(catchError(this.handleError));
  }

  /** El administrador borra el segundo factor de un usuario (celular perdido). */
  restablecerMfa(idUsuario: string) {
    return this.http.post<any>(`${this.api}usuarios/mfa-restablecer`, { id: idUsuario }, httpOptions).pipe(catchError(this.handleError));
  }

  /** Si la empresa tiene activo el inicio con Microsoft (antes de escoger usuario). */
  estadoSso(tenant: string) {
    const headers = new HttpHeaders({ 'X-Skip-Tenant': '1', 'X-Tenant': tenant, 'X-Silent': '1' });
    return this.http.get<any>(`${this.api}sso/entra/estado`, { headers }).pipe(catchError(this.handleError));
  }

  /** Dirección a la que se salta para entrar con Microsoft. */
  urlInicioSso(tenant: string): string {
    return `${this.api}sso/entra/inicio?tenant=${encodeURIComponent(tenant)}`;
  }

  canjearSso(codigo: string) {
    return this.http.post<any>(`${this.api}sso/entra/canjear`, { codigo }, httpOptions).pipe(catchError(this.handleError));
  }

  private handleError(error: HttpErrorResponse) {
    return throwError(() => error);
  }
}
