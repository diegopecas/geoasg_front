import { Component, ElementRef, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { Router, RouterModule } from '@angular/router';
import { CommonModule } from '@angular/common';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import Swal from 'sweetalert2';
import { Subject, Subscription } from 'rxjs';
import { debounceTime, distinctUntilChanged, filter, switchMap, take } from 'rxjs/operators';
import { InstitucionConfigService } from '../../services/institucion-config.service';
import { PermisosService } from '../../services/permisos.service';
import { AccesosRapidosService, AccesoRapido } from '../../services/accesos-rapidos.service';
import { MenuArbolService, MenuNodo } from '../../services/menu-arbol.service';
import { AparienciaService } from '../../services/apariencia.service';
import { BuscadorService, ResultadoBuscador } from '../../services/buscador.service';
import { PeriodosReporteService } from '../../services/periodos-reporte.service';
import { NotificacionesService } from '../../services/notificaciones.service';
import { palabrasDeBusqueda, puntuarBusqueda, resaltarPalabras } from '../../common/utils/busqueda-palabras.util';

/**
 * Una opción del menú en la lista plana del buscador: la hoja navegable con
 * el camino de grupos por el que se llega a ella en el árbol.
 */
interface OpcionPlana {
  id: string;
  label: string;
  icono: string;
  imagen?: string;
  ruta: string;
  // Grupos por los que se llega a la opción, para mostrar dónde está
  camino: string[];
  keywords: string[];
}

/** Una opción encontrada, con su prioridad en la lista (mayor puntaje va primero). */
interface OpcionEncontrada extends OpcionPlana {
  rango: number;
}

/**
 * Menú principal de GeoASG: accesos rápidos, buscador (opciones del menú,
 * usuarios y tablas del reporte) y el árbol completo bajo demanda.
 */
@Component({
  selector: 'app-menu',
  templateUrl: './menu.component.html',
  styleUrl: './menu.component.scss',
  standalone: true,
  imports: [CommonModule, RouterModule],
})
export class MenuComponent implements OnInit, OnDestroy {
  public logoBasicoUrl: string = '';
  public nombreInstitucion: string = '';
  public logoGenialisis: string = '/assets/images/isotipo-geoasg.png';
  public fondoUrl: string = '';
  public nombreUsuario: string = '';

  public accesosRapidos: AccesoRapido[] = [];

  // Árbol de menú ya filtrado por permisos (fuente para render y búsqueda)
  public arbolMenu: MenuNodo[] = [];
  public arbolVisible: MenuNodo[] = [];
  public terminoBusqueda: string = '';
  public enBusqueda: boolean = false;

  // ---- Lista plana de opciones del buscador ----
  private indiceOpciones: OpcionPlana[] = [];
  public opcionesEncontradas: OpcionEncontrada[] = [];
  public totalOpcionesEncontradas: number = 0;
  // Renglón resaltado con las flechas del teclado (-1 = ninguno)
  public indiceActivo: number = -1;
  private readonly MAX_OPCIONES_VISIBLES = 30;

  // El árbol completo solo se ve al pedirlo con el botón "Ver todo el menú".
  public mostrarMenuCompleto: boolean = false;
  private readonly CLAVE_MENU_COMPLETO = 'menu_completo_abierto';

  @ViewChild('listaOpciones') listaOpciones?: ElementRef<HTMLElement>;

  // Ids de grupos expandidos manualmente (cuando NO hay búsqueda activa)
  private expandidos: Set<string> = new Set<string>();

  // ---- Usuarios y tablas (los busca el back) ----
  private readonly MIN_CARACTERES_REGISTROS = 2;
  public registrosEncontrados: ResultadoBuscador[] = [];
  private busqueda$ = new Subject<string>();
  private suscripcionBusqueda?: Subscription;
  private idPeriodoActual: string | null = null;

  constructor(
    private router: Router,
    private institucionConfigService: InstitucionConfigService,
    public permisosService: PermisosService,
    private accesosRapidosService: AccesosRapidosService,
    private menuArbolService: MenuArbolService,
    private sanitizer: DomSanitizer,
    private aparienciaService: AparienciaService,
    private buscadorService: BuscadorService,
    private periodosReporteService: PeriodosReporteService,
    private notificacionesService: NotificacionesService,
  ) {}

  // Avisos sin leer de la campana
  public notificacionesSinLeer: number = 0;
  private intervaloNotificaciones?: ReturnType<typeof setInterval>;

  ngOnInit(): void {
    this.consultarNotificaciones();
    // Se refresca cada 2 minutos mientras el menú está abierto
    this.intervaloNotificaciones = setInterval(() => this.consultarNotificaciones(), 120000);
    this.logoBasicoUrl = this.institucionConfigService.getLogoBasicoUrl();
    this.nombreInstitucion = this.institucionConfigService.getNombreInstitucion();
    this.cargarFondoTenant();
    this.cargarNombreUsuario();
    this.cargarAccesosRapidos();
    this.cargarArbolMenu();
    this.cargarEstadoMenuCompleto();

    // La búsqueda de usuarios y tablas va al back con una pausa corta entre teclas
    this.suscripcionBusqueda = this.busqueda$.pipe(
      debounceTime(300),
      distinctUntilChanged(),
      switchMap((texto) => this.buscadorService.buscar(texto))
    ).subscribe({
      next: (resultados) => (this.registrosEncontrados = this.enBusqueda ? resultados : []),
      error: () => (this.registrosEncontrados = [])
    });

    // Periodo abierto: las tablas encontradas se abren en ese año
    if (this.permisosService.tienePermiso('reporte.ver')) {
      // Sin spinner y una sola vez por sesión: volver al menú no debe verse como una carga
      this.periodosReporteService.obtenerIdActualEnSegundoPlano().subscribe((id) => (this.idPeriodoActual = id));
    }
  }

  ngOnDestroy(): void {
    this.suscripcionBusqueda?.unsubscribe();
    if (this.intervaloNotificaciones) clearInterval(this.intervaloNotificaciones);
  }

  private consultarNotificaciones(): void {
    this.notificacionesService.conteo().subscribe({
      next: (r: any) => (this.notificacionesSinLeer = Number(r?.no_leidas || 0)),
      error: () => (this.notificacionesSinLeer = 0)
    });
  }

  irANotificaciones(): void {
    this.router.navigate(['/notificaciones']);
  }

  // Fondo de hoy: lo escoge el back y lo deja AparienciaService al cargar la configuración.
  private cargarFondoTenant(): void {
    this.aparienciaService.fondo$
      .pipe(filter((url) => url !== undefined), take(1))
      .subscribe((url) => (this.fondoUrl = url || ''));
  }

  irAMiPerfil(): void {
    this.router.navigate(['/mi-perfil']);
  }

  cargarAccesosRapidos(): void {
    if (this.accesosRapidosService.isCacheReady()) {
      this.accesosRapidos = this.accesosRapidosService.getAccesosTop(6);
    } else {
      setTimeout(() => this.cargarAccesosRapidos(), 300);
    }
  }

  irAccesoRapido(acceso: AccesoRapido): void {
    this.router.navigate(['/' + acceso.ruta]);
  }

  toggleFijoAcceso(event: Event, acceso: AccesoRapido): void {
    event.stopPropagation();
    const nuevoEstado = acceso.es_fijo === 1 ? 0 : 1;
    this.accesosRapidosService.toggleFijo(acceso.id, nuevoEstado).subscribe({
      next: () => {
        acceso.es_fijo = nuevoEstado;
        this.accesosRapidos = this.accesosRapidosService.getAccesosTop(6);
      }
    });
  }

  // ============================================
  // ÁRBOL DE MENÚ + BÚSQUEDA DE OPCIONES
  // ============================================

  private cargarArbolMenu(): void {
    this.arbolMenu = this.filtrarPorPermiso(this.menuArbolService.getArbol());
    this.arbolVisible = this.arbolMenu;
    this.indiceOpciones = this.aplanar(this.arbolMenu, []);
  }

  /**
   * Deja una lista con cada nodo que tiene ruta y el camino de grupos por el
   * que se llega. Si una misma ruta aparece en dos lugares, queda una sola vez.
   */
  private aplanar(nodos: MenuNodo[], camino: string[], vistas: Set<string> = new Set<string>()): OpcionPlana[] {
    const resultado: OpcionPlana[] = [];
    for (const nodo of nodos) {
      if (nodo.ruta && !vistas.has(nodo.ruta)) {
        vistas.add(nodo.ruta);
        resultado.push({ id: nodo.id, label: nodo.label, icono: nodo.icono, imagen: nodo.imagen, ruta: nodo.ruta, camino, keywords: nodo.keywords || [] });
      }
      if (nodo.hijos && nodo.hijos.length > 0) {
        resultado.push(...this.aplanar(nodo.hijos, [...camino, nodo.label], vistas));
      }
    }
    return resultado;
  }

  /** Busca por palabras en el nombre, las palabras clave y el camino (sin tildes ni plurales). */
  private buscarOpciones(termino: string): void {
    const palabras = palabrasDeBusqueda(termino);
    const encontradas: OpcionEncontrada[] = [];

    for (const opcion of this.indiceOpciones) {
      const rango = puntuarBusqueda(termino, [
        { texto: opcion.label, peso: 10 },
        { texto: opcion.keywords, peso: 4 },
        { texto: opcion.camino, peso: 2 }
      ], palabras);
      if (rango > 0) {
        encontradas.push({ ...opcion, rango });
      }
    }

    encontradas.sort((a, b) => b.rango - a.rango || a.label.localeCompare(b.label, 'es'));
    this.totalOpcionesEncontradas = encontradas.length;
    this.opcionesEncontradas = encontradas.slice(0, this.MAX_OPCIONES_VISIBLES);
    this.indiceActivo = this.opcionesEncontradas.length > 0 ? 0 : -1;
  }

  textoCamino(opcion: OpcionPlana): string {
    return opcion.camino.join(' › ');
  }

  irAOpcionEncontrada(opcion: OpcionPlana): void {
    this.limpiarBusqueda();
    this.selectOption(opcion.ruta);
  }

  /** Flechas para moverse, Enter para entrar y Escape para limpiar. */
  onTeclaBuscador(event: KeyboardEvent): void {
    const total = this.opcionesEncontradas.length;
    switch (event.key) {
      case 'ArrowDown':
        if (total > 0) {
          event.preventDefault();
          this.indiceActivo = (this.indiceActivo + 1) % total;
          this.mostrarActivo();
        }
        break;
      case 'ArrowUp':
        if (total > 0) {
          event.preventDefault();
          this.indiceActivo = this.indiceActivo <= 0 ? total - 1 : this.indiceActivo - 1;
          this.mostrarActivo();
        }
        break;
      case 'Enter':
        if (total > 0) {
          event.preventDefault();
          this.irAOpcionEncontrada(this.opcionesEncontradas[Math.max(this.indiceActivo, 0)]);
        }
        break;
      case 'Escape':
        this.limpiarBusqueda();
        break;
    }
  }

  private mostrarActivo(): void {
    setTimeout(() => {
      const lista = this.listaOpciones?.nativeElement;
      const activo = lista?.querySelector('.opcion-resultado.activo') as HTMLElement | null;
      activo?.scrollIntoView({ block: 'nearest' });
    });
  }

  trackByOpcion(_index: number, opcion: OpcionPlana): string {
    return opcion.id;
  }

  private cargarEstadoMenuCompleto(): void {
    try {
      this.mostrarMenuCompleto = sessionStorage.getItem(this.CLAVE_MENU_COMPLETO) === '1';
    } catch {
      this.mostrarMenuCompleto = false;
    }
  }

  alternarMenuCompleto(): void {
    this.mostrarMenuCompleto = !this.mostrarMenuCompleto;
    try {
      sessionStorage.setItem(this.CLAVE_MENU_COMPLETO, this.mostrarMenuCompleto ? '1' : '0');
    } catch {
      // Sin almacenamiento solo se pierde el recuerdo del estado
    }
  }

  /** Conserva solo los nodos que el usuario puede ver; un grupo sin hijos visibles desaparece. */
  private filtrarPorPermiso(nodos: MenuNodo[]): MenuNodo[] {
    const resultado: MenuNodo[] = [];
    for (const nodo of nodos) {
      if (nodo.permiso && !this.permisosService.tienePermiso(nodo.permiso)) {
        continue;
      }
      if (nodo.hijos && nodo.hijos.length > 0) {
        const hijosVisibles = this.filtrarPorPermiso(nodo.hijos);
        if (hijosVisibles.length === 0) {
          continue;
        }
        resultado.push({ ...nodo, hijos: hijosVisibles });
      } else {
        resultado.push({ ...nodo });
      }
    }
    return resultado;
  }

  onBuscar(event: Event): void {
    const valor = (event.target as HTMLInputElement).value || '';
    this.terminoBusqueda = valor;
    const termino = valor.trim().toLowerCase();

    if (termino.length === 0) {
      this.limpiarBusqueda();
      return;
    }

    this.enBusqueda = true;
    this.buscarOpciones(termino);
    if (termino.length >= this.MIN_CARACTERES_REGISTROS) {
      this.busqueda$.next(termino);
    } else {
      this.registrosEncontrados = [];
    }
  }

  limpiarBusqueda(): void {
    this.terminoBusqueda = '';
    this.enBusqueda = false;
    this.arbolVisible = this.arbolMenu;
    this.opcionesEncontradas = [];
    this.totalOpcionesEncontradas = 0;
    this.indiceActivo = -1;
    this.registrosEncontrados = [];
    this.busqueda$.next('');
  }

  esGrupo(nodo: MenuNodo): boolean {
    return !!(nodo.hijos && nodo.hijos.length > 0);
  }

  estaExpandido(nodo: MenuNodo): boolean {
    return this.enBusqueda || this.expandidos.has(nodo.id);
  }

  toggleNodo(nodo: MenuNodo): void {
    if (this.enBusqueda) {
      return;
    }
    if (this.expandidos.has(nodo.id)) {
      this.expandidos.delete(nodo.id);
    } else {
      this.expandidos.add(nodo.id);
    }
  }

  seleccionarNodo(nodo: MenuNodo): void {
    // Un nodo con ruta navega aunque tenga hijos; el despliegue queda en la flechita.
    if (nodo.ruta) {
      this.selectOption(nodo.ruta);
    } else if (this.esGrupo(nodo)) {
      this.toggleNodo(nodo);
    }
  }

  clicEnChevron(event: Event, nodo: MenuNodo): void {
    event.stopPropagation();
    this.toggleNodo(nodo);
  }

  trackByNodo(_index: number, nodo: MenuNodo): string {
    return nodo.id;
  }

  /** Resalta en el texto las palabras que coinciden con lo buscado. */
  resaltar(label: string): SafeHtml | string {
    const termino = this.terminoBusqueda.trim();
    if (!this.enBusqueda || termino.length === 0 || !label) {
      return label;
    }
    const html = resaltarPalabras(String(label), termino, '<mark class="menu-highlight">');
    return html ? this.sanitizer.bypassSecurityTrustHtml(html) : label;
  }

  // ============================================
  // USUARIOS Y TABLAS ENCONTRADOS
  // ============================================

  etiquetaDeTipo(tipo: string): string {
    return tipo === 'usuario' ? 'Usuario' : 'Tabla del informe';
  }

  irARegistro(registro: ResultadoBuscador): void {
    if (registro.tipo === 'usuario') {
      this.limpiarBusqueda();
      this.router.navigate(['/administracion/datos-maestros/usuarios/editar', registro.id_destino]);
      return;
    }
    if (!this.idPeriodoActual) {
      Swal.fire('Sin periodo', 'No hay un periodo del reporte configurado', 'info');
      return;
    }
    this.limpiarBusqueda();
    this.router.navigate(['/reporte/captura', registro.id_destino, this.idPeriodoActual]);
  }

  trackByRegistro(_index: number, registro: ResultadoBuscador): string {
    return registro.tipo + registro.id_destino;
  }

  private cargarNombreUsuario(): void {
    try {
      const usuario = JSON.parse(sessionStorage.getItem('usuario') || '{}');
      this.nombreUsuario = usuario.primer_nombre || '';
    } catch {
      this.nombreUsuario = '';
    }
  }

  selectOption(path: string): void {
    this.router.navigate([path]);
  }

  salir(): void {
    Swal.fire({
      title: '¿Desea salir del sistema?',
      text: 'Tu sesión será cerrada',
      icon: 'question',
      iconColor: 'var(--color-principal, #D98A46)',
      showCancelButton: true,
      confirmButtonText: 'Salir',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: 'var(--color-principal, #D98A46)',
      cancelButtonColor: '#E0E0E0',
      reverseButtons: true,
    }).then((result) => {
      if (result.isConfirmed) {
        this.accesosRapidosService.sincronizar();
        sessionStorage.removeItem('usuario');
        sessionStorage.removeItem('token');
        sessionStorage.removeItem('institucion_actual');
        this.router.navigate(['/login']);
      }
    });
  }
}
