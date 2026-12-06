import { HttpClient, HttpErrorResponse, HttpResponse } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from '../../environments/environment';
import { BehaviorSubject, firstValueFrom, throwError } from 'rxjs';
import { catchError, tap } from 'rxjs/operators';
import { httpOptions } from './http';

/**
 * Colores del cliente (tabla apariencia) y su aplicación en pantalla, sus
 * logos y la imagen de fondo de hoy (login, menú y encuestas públicas).
 *
 * Las imágenes viven en el back (carpeta apariencia/) y se sirven sin sesión
 * por /apariencia-archivos/. Los logos son los que subió el cliente o, si no,
 * los de Genialisis. El fondo lo escoge el back (/apariencia-publica): la
 * imagen de la temporada de fondo de hoy, la propia del cliente, el fondo
 * general de la temporada o el general de Genialisis.
 *
 * Los estilos usan variables CSS con el dorado de Genialisis como respaldo,
 * por ejemplo `var(--color-principal, #D98A46)`. Mientras el cliente no
 * configure colores las variables no existen y todo se ve con los dorados de
 * siempre; cuando los configura, aplicar() las define en la raíz del
 * documento y toda la aplicación cambia de una vez.
 *
 * Variables:
 * - --color-principal: botones, bordes y realces (los dorados claros).
 * - --color-acento: títulos, íconos y textos destacados (los dorados oscuros).
 * - --color-principal-suave: fondos claros (los amarillos pálidos).
 * - --color-principal-linea: bordes suaves.
 * - --color-principal-fondo: fondos casi blancos de página.
 * - --mo-primary y --mo-link-color: el primario de Bootstrap (prefijo mo-),
 *   que usan sus utilidades (text-primary, bg-primary) y los enlaces.
 */
@Injectable({
  providedIn: 'root',
})
export class AparienciaService {
  private servicio = environment.api + 'apariencia';

  // Variables de Bootstrap (prefijo mo-) que siguen al color de acento.
  private readonly VARIABLES_BOOTSTRAP = ['--mo-primary', '--mo-primary-rgb', '--mo-link-color', '--mo-link-color-rgb'];

  /**
   * URL de la imagen de fondo de hoy del cliente. undefined: todavía no se ha
   * leído; null: no hay ninguna (ni siquiera la general).
   */
  public readonly fondo$ = new BehaviorSubject<string | null | undefined>(undefined);

  constructor(private http: HttpClient) {}

  // Colores para la pantalla de Apariencia (exige permiso).
  obtener() {
    return this.http
      .get<HttpResponse<Object>>(this.servicio, { observe: 'response' })
      .pipe(
        tap((response: HttpResponse<Object>) => {
          let respuesta: any = response.body;
          if (respuesta.error) {
            throw respuesta.error;
          }
          return response;
        }),
        catchError(this.handleError)
      );
  }

  guardar(data: any) {
    return this.http
      .put<HttpResponse<Object>>(this.servicio, data, httpOptions)
      .pipe(
        tap((response: any) => {
          if (response.error) {
            throw response.error;
          }
          return response;
        }),
        catchError(this.handleError)
      );
  }

  // Vuelve a los colores de Genialisis.
  restablecer() {
    return this.http
      .request<HttpResponse<Object>>('delete', this.servicio, httpOptions)
      .pipe(
        tap((response: any) => {
          if (response.error) {
            throw response.error;
          }
          return response;
        }),
        catchError(this.handleError)
      );
  }

  /**
   * Lee los colores del tenant (sin sesión: la usa también la encuesta
   * pública) y los aplica. Si falla, la pantalla queda con los dorados de
   * Genialisis: los colores nunca deben impedir que la aplicación cargue.
   * También deja en fondo$ la imagen de fondo de hoy.
   */
  async cargarYAplicar(): Promise<void> {
    try {
      const headers = httpOptions.headers.set('X-Silent', 'true');
      const respuesta: any = await firstValueFrom(
        this.http.get<any>(`${environment.api}apariencia-publica`, { headers })
      );
      this.aplicar(respuesta?.color_principal || null, respuesta?.color_acento || null);
      this.fondo$.next(respuesta?.fondo?.ruta ? this.urlApi(respuesta.fondo.ruta) : null);
    } catch {
      this.aplicar(null, null);
      this.fondo$.next(this.urlFondoGeneral());
    }
  }

  /**
   * Fondo de hoy de una institución sin sesión (el login, con la última
   * institución que entró en este equipo). Sin código, o si falla, el
   * general de Genialisis.
   */
  async fondoDeInstitucion(codigo: string | null): Promise<string> {
    if (!codigo) {
      return this.urlFondoGeneral();
    }
    try {
      // Sin sesión el interceptor no tiene institución: va en ?tenant= y se salta el encabezado
      const headers = httpOptions.headers.set('X-Silent', 'true').set('X-Skip-Tenant', 'true');
      const respuesta: any = await firstValueFrom(
        this.http.get<any>(`${environment.api}apariencia-publica?tenant=${encodeURIComponent(codigo)}`, { headers })
      );
      return respuesta?.fondo?.ruta ? this.urlApi(respuesta.fondo.ruta) : this.urlFondoGeneral();
    } catch {
      return this.urlFondoGeneral();
    }
  }

  /** Fondo general de Genialisis (apariencia/general/fondo.* del back). */
  urlFondoGeneral(): string {
    return `${environment.api}apariencia-archivos/general?archivo=fondo`;
  }

  /** Logo (comprobantes, PDF, encuestas) o logo básico (login, menú) de una institución; sin el suyo, el de Genialisis. */
  urlLogo(codigo: string, tipo: 'logo' | 'logo_basico'): string {
    return `${environment.api}apariencia-archivos/imagen?tenant=${encodeURIComponent(codigo)}&tipo=${tipo}`;
  }

  /** URL completa de una ruta del API que sirve una imagen (la ruta la da el back). */
  urlApi(ruta: string): string {
    return environment.api + ruta;
  }

  /** Sube el logo, el logo básico o el fondo del cliente (reemplaza el que tenía). Devuelve { tipo, ruta }. */
  subirImagen(tipo: 'logo' | 'logo_basico' | 'fondo', archivo: File) {
    const datos = new FormData();
    datos.append('archivo', archivo, archivo.name);
    return this.http
      .post<any>(`${this.servicio}/imagen/${tipo}`, datos)
      .pipe(tap((respuesta: any) => this.validarRespuesta(respuesta)), catchError(this.handleError));
  }

  /** Quita el logo, el logo básico o el fondo del cliente (vuelve el de Genialisis). */
  quitarImagen(tipo: 'logo' | 'logo_basico' | 'fondo') {
    return this.http
      .request<any>('delete', `${this.servicio}/imagen/${tipo}`, httpOptions)
      .pipe(tap((respuesta: any) => this.validarRespuesta(respuesta)), catchError(this.handleError));
  }

  /**
   * Define (o quita, con null) las variables de color en la raíz del
   * documento. La pantalla de Apariencia la usa también para la vista previa.
   */
  aplicar(principal: string | null, acento: string | null): void {
    const raiz = document.documentElement.style;

    if (!this.esColor(principal) || !this.esColor(acento)) {
      raiz.removeProperty('--color-principal');
      raiz.removeProperty('--color-acento');
      raiz.removeProperty('--color-principal-suave');
      raiz.removeProperty('--color-principal-linea');
      raiz.removeProperty('--color-principal-fondo');
      this.VARIABLES_BOOTSTRAP.forEach((v) => raiz.removeProperty(v));
      return;
    }

    raiz.setProperty('--color-principal', principal as string);
    raiz.setProperty('--color-acento', acento as string);
    raiz.setProperty('--color-principal-suave', this.mezclarConBlanco(principal as string, 0.18));
    raiz.setProperty('--color-principal-linea', this.mezclarConBlanco(principal as string, 0.35));
    raiz.setProperty('--color-principal-fondo', this.mezclarConBlanco(principal as string, 0.06));

    const rgbAcento = this.rgb(acento as string).join(', ');
    raiz.setProperty('--mo-primary', acento as string);
    raiz.setProperty('--mo-primary-rgb', rgbAcento);
    raiz.setProperty('--mo-link-color', acento as string);
    raiz.setProperty('--mo-link-color-rgb', rgbAcento);
  }

  esColor(valor: string | null | undefined): boolean {
    return !!valor && /^#[0-9a-f]{6}$/i.test(valor);
  }

  /**
   * Contraste del color contra el texto oscuro de los botones (1 a 21). Los
   * botones rellenos con el color principal llevan texto oscuro, así que un
   * principal muy oscuro se lee mal.
   */
  contrasteConTextoOscuro(color: string): number {
    const claro = this.luminancia(color);
    const oscuro = this.luminancia('#333333');
    return (Math.max(claro, oscuro) + 0.05) / (Math.min(claro, oscuro) + 0.05);
  }

  // Tinte claro: el color mezclado con blanco en la proporción dada.
  private mezclarConBlanco(hex: string, proporcion: number): string {
    const [r, g, b] = this.rgb(hex);
    const mezcla = (c: number) => Math.round(c * proporcion + 255 * (1 - proporcion));
    return '#' + [mezcla(r), mezcla(g), mezcla(b)].map((c) => c.toString(16).padStart(2, '0')).join('');
  }

  private luminancia(hex: string): number {
    const canal = (c: number) => {
      const v = c / 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    };
    const [r, g, b] = this.rgb(hex);
    return 0.2126 * canal(r) + 0.7152 * canal(g) + 0.0722 * canal(b);
  }

  private rgb(hex: string): [number, number, number] {
    const limpio = hex.replace('#', '');
    return [
      parseInt(limpio.substring(0, 2), 16),
      parseInt(limpio.substring(2, 4), 16),
      parseInt(limpio.substring(4, 6), 16),
    ];
  }

  private validarRespuesta(respuesta: any) {
    if (respuesta && respuesta.error) {
      throw respuesta.error;
    }
  }

  private handleError(error: HttpErrorResponse) {
    return throwError(() => error);
  }
}
