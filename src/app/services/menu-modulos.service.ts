import { Injectable, inject } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { PermisosService } from './permisos.service';
import { CampoBusqueda, palabrasDeBusqueda, palabrasQueAparecen, puntuarBusqueda, resaltarPalabras } from '../common/utils/busqueda-palabras.util';

/**
 * Opción de un submenú de módulo (las tarjetas pequeñas dentro de cada grupo).
 * - `id` es el código que recibe el `seleccionarOpcion` de cada componente.
 * - `ruta` es el destino real; es la que usa el árbol del menú principal.
 * - `imagen` o `icono` (clase de Font Awesome) definen el gráfico de la tarjeta;
 *   `iconoArbol` es el emoji con el que se ve la opción en el árbol.
 * - `permiso` (opcional) gatea la visibilidad; las opciones sin permiso se muestran siempre.
 * - `keywords` (opcional) son términos alternativos para que la búsqueda encuentre la opción
 *   aunque el usuario escriba una palabra distinta al label.
 * - `hijos` son las pantallas que se abren desde esta opción. No se pintan como tarjeta:
 *   existen para que el árbol refleje el siguiente nivel de navegación real.
 * - `labelHtml` lo llena el filtrado con el label y el término resaltado; no se declara a mano.
 */
export interface OpcionMenuModulo {
  id: string;
  label: string;
  alt?: string;
  imagen?: string;
  icono?: string;
  iconoEstilo?: { [propiedad: string]: string };
  iconoArbol?: string;
  ruta?: string;
  permiso?: string;
  columna?: string;
  keywords?: string[];
  hijos?: OpcionMenuModulo[];
  labelHtml?: SafeHtml | string;
  // Solo para las opciones que se pintan como tarjeta simple (pantalla de Administración)
  descripcion?: string;
  claseIcono?: string;
  textoAccion?: string;
}

/**
 * Grupo del menú de un módulo (la tarjeta grande con su submenú).
 * - `permisos` funciona como el `tieneAlguno` de los componentes: basta con tener uno.
 *   Si viene vacío o no viene, el grupo se muestra siempre.
 * - `claseIcono` es la clase de color que ya está en el SCSS de cada módulo
 *   (por ejemplo `actividades`, `inventario`, `apoyo`).
 * - `estilo` son variables CSS puntuales de la tarjeta, como el naranja de Cobros Automáticos.
 */
export interface GrupoMenuModulo {
  id: string;
  titulo: string;
  descripcion: string;
  claseIcono: string;
  alt?: string;
  imagen?: string;
  icono?: string;
  iconoArbol?: string;
  permisos?: string[];
  estilo?: { [propiedad: string]: string };
  keywords?: string[];
  opciones: OpcionMenuModulo[];
  tituloHtml?: SafeHtml | string;
}

/**
 * Módulo del sistema: una pantalla con tarjetas y, cuando aplica, otras pantallas
 * que cuelgan de ella. Es la raíz del árbol del menú principal.
 * - `ruta` es la pantalla del módulo y `rutaLabel` la etiqueta de ese acceso dentro del árbol.
 * - `grupos` son las tarjetas de esa pantalla (lo que consumen los componentes).
 * - `opciones` son pantallas que se alcanzan desde el módulo sin pasar por una tarjeta
 *   con submenú (por ejemplo Migración, que solo se alcanza desde el menú principal).
 * - `submodulos` son ids de otros módulos a los que se llega desde esta pantalla;
 *   el árbol los anida ahí para reflejar la navegación real.
 * - `raiz: false` marca los módulos que no son raíz del árbol porque cuelgan de otro.
 */
export interface ModuloMenu {
  id: string;
  label: string;
  iconoArbol: string;
  imagen?: string;
  // Clase de Font Awesome para la tarjeta raíz del menú cuando no hay imagen
  icono?: string;
  permiso?: string;
  ruta?: string;
  rutaLabel?: string;
  rutaPermiso?: string;
  keywords?: string[];
  raiz?: boolean;
  grupos: GrupoMenuModulo[];
  opciones?: OpcionMenuModulo[];
  submodulos?: string[];
  // Datos con los que el módulo se pinta como tarjeta dentro de la pantalla de su padre
  descripcion?: string;
  claseIcono?: string;
  textoAccion?: string;
  idTarjeta?: string;
}

/**
 * Tarjeta simple de una pantalla que no tiene submenús (hoy, la de Administración).
 * `id` es el código que recibe el `seleccionarOpcion` del componente y `keywords`
 * incluye lo que hay dentro de esa pantalla, para que el buscador la encuentre
 * escribiendo por ejemplo "mora" o "usuarios".
 */
export interface TarjetaModulo {
  id: string;
  titulo: string;
  descripcion: string;
  imagen?: string;
  claseIcono: string;
  textoAccion: string;
  permiso?: string;
  keywords: string[];
  tituloHtml?: SafeHtml | string;
}

@Injectable({
  providedIn: 'root'
})
export class MenuModulosService {

  private permisosService = inject(PermisosService);
  private sanitizer = inject(DomSanitizer);

  // ============================================
  // CATÁLOGO ÚNICO
  // Lo consumen las pantallas de módulo (para las tarjetas) y
  // menu-arbol.service.ts (para armar el árbol del menú principal).
  // ============================================

  getModulos(): ModuloMenu[] {
    return [
      {
        id: 'reporte',
        label: 'Reporte ASG',
        iconoArbol: '🌱',
        imagen: '/assets/images/asg-reporte.png',
        permiso: 'reporte.ver',
        ruta: '/reporte',
        rutaLabel: 'Módulo Reporte ASG',
        rutaPermiso: 'reporte.ver',
        keywords: ['sostenibilidad', 'informe de gestion', 'asg', 'esg', 'gri'],
        grupos: [
          {
            id: 'captura',
            titulo: 'Captura de información',
            descripcion: 'Las tablas que le corresponden a tu área en el periodo abierto',
            claseIcono: 'captura',
            iconoArbol: '✍️',
            alt: 'Captura de información',
            imagen: 'assets/images/asg-captura.png',
            permisos: ['reporte.ver'],
            keywords: ['diligenciar', 'llenar', 'capturar'],
            opciones: [
              { id: 'mis-tablas', label: 'Mis tablas', alt: 'Mis tablas', imagen: 'assets/images/asg-mis-tablas.png', iconoArbol: '📝', ruta: '/reporte/mis-tablas', permiso: 'reporte.ver', keywords: ['diligenciar', 'llenar', 'capturar', 'pegar excel', 'tabla', 'enviar a revision'] },
              { id: 'importar-excel', label: 'Importar Excel', alt: 'Importar Excel', icono: 'fas fa-file-import', iconoArbol: '📥', ruta: '/reporte/importar-excel', permiso: 'reporte.importar', keywords: ['importar', 'excel', 'libro', 'cargar', 'subir', 'plantilla de importacion'] }
            ]
          },
          {
            id: 'revision',
            titulo: 'Revisión y aprobación',
            descripcion: 'Bandeja de aprobación por niveles y avance por área',
            claseIcono: 'revision',
            iconoArbol: '✅',
            alt: 'Revisión y aprobación',
            imagen: 'assets/images/asg-revision.png',
            permisos: ['reporte.aprobaciones', 'reporte.avance', 'reporte.tablero'],
            keywords: ['aprobar', 'revisar', 'devolver'],
            opciones: [
              { id: 'aprobaciones', label: 'Bandeja de aprobación', alt: 'Bandeja de aprobación', imagen: 'assets/images/asg-aprobaciones.png', iconoArbol: '📥', ruta: '/reporte/aprobaciones', permiso: 'reporte.aprobaciones', keywords: ['aprobar', 'devolver', 'revisar', 'lote', 'bandeja'] },
              { id: 'tablero', label: 'Tablero de indicadores clave', alt: 'Tablero de indicadores clave', icono: 'fas fa-chart-line', iconoArbol: '📊', ruta: '/reporte/tablero', permiso: 'reporte.tablero', keywords: ['tablero', 'indicadores clave', 'kpi', 'evolucion', 'historico', 'dashboard', 'metas'] },
              { id: 'avance', label: 'Avance por área', alt: 'Avance por área', imagen: 'assets/images/asg-avance.png', iconoArbol: '📊', ruta: '/reporte/avance', permiso: 'reporte.avance', keywords: ['avance', 'tablero', 'progreso', 'estado', 'pendientes'] }
            ]
          },
          {
            id: 'informe',
            titulo: 'Informe',
            descripcion: 'Informe de gestión con IA y el índice de contenido',
            claseIcono: 'informe',
            iconoArbol: '📘',
            alt: 'Informe',
            imagen: 'assets/images/asg-informe.png',
            permisos: ['reporte.informe', 'reporte.indice', 'reporte.informe_ia', 'reporte.reporte_estandar'],
            keywords: ['informe', 'word', 'ia', 'indice', 'capitulos', 'estandar'],
            opciones: [
              { id: 'informe-gestion', label: 'Informe de gestión', alt: 'Informe de gestión', imagen: 'assets/images/asg-informe-word.png', iconoArbol: '📄', ruta: '/reporte/informe', permiso: 'reporte.informe', keywords: ['informe', 'word', 'ia', 'narrativa', 'redactar', 'docx'] },
              { id: 'indice', label: 'Índice de contenido', alt: 'Índice de contenido', imagen: 'assets/images/asg-indice.png', iconoArbol: '🗂️', ruta: '/reporte/indice', permiso: 'reporte.indice', keywords: ['indice', 'tabla asg', 'gri', 'content index', 'paginas', 'omision', 'verificacion'] },
              { id: 'informe-ia', label: 'Informe con IA por capítulos', alt: 'Informe con IA por capítulos', icono: 'fas fa-robot', iconoArbol: '🤖', ruta: '/reporte/informe-ia', permiso: 'reporte.informe_ia', keywords: ['informe', 'capitulos', 'ia', 'borrador', 'pdf', 'word', 'redactar'] },
              { id: 'reporte-estandar', label: 'Reporte por estándar', alt: 'Reporte por estándar', icono: 'fas fa-tags', iconoArbol: '🏷️', ruta: '/reporte/reporte-estandar', permiso: 'reporte.reporte_estandar', keywords: ['estandar', 'gri', 'sasb', 'csa', 'tcfd', 'cobertura', 'mapeo'] }
            ]
          }
        ]
      },
      {
        id: 'configuracion-reporte',
        label: 'Configuración del reporte',
        iconoArbol: '🧩',
        imagen: '/assets/images/asg-configuracion.png',
        permiso: 'configuracion_reporte.ver',
        ruta: '/configuracion-reporte',
        rutaLabel: 'Configuración del reporte',
        rutaPermiso: 'configuracion_reporte.ver',
        keywords: ['parametros', 'tablas', 'indicadores', 'configurar'],
        grupos: [
          {
            id: 'catalogos',
            titulo: 'Catálogos',
            descripcion: 'Áreas, periodos, estándares y niveles de aprobación',
            claseIcono: 'catalogos',
            iconoArbol: '📚',
            alt: 'Catálogos',
            imagen: 'assets/images/asg-estructura.png',
            permisos: ['configuracion_reporte.areas', 'configuracion_reporte.periodos', 'configuracion_reporte.estandares', 'configuracion_reporte.niveles'],
            keywords: ['catalogos', 'parametros'],
            opciones: [
              { id: 'areas', label: 'Áreas', alt: 'Áreas', imagen: 'assets/images/asg-areas.png', iconoArbol: '🏢', ruta: '/configuracion-reporte/areas', permiso: 'configuracion_reporte.areas', keywords: ['areas', 'dependencias', 'vicepresidencias'] },
              { id: 'periodos', label: 'Periodos', alt: 'Periodos', imagen: 'assets/images/asg-periodos.png', iconoArbol: '📅', ruta: '/configuracion-reporte/periodos', permiso: 'configuracion_reporte.periodos', keywords: ['periodos', 'años', 'anios', 'fecha limite', 'abrir', 'cerrar'] },
              { id: 'estandares', label: 'Estándares', alt: 'Estándares', imagen: 'assets/images/asg-estandares.png', iconoArbol: '🏷️', ruta: '/configuracion-reporte/estandares', permiso: 'configuracion_reporte.estandares', keywords: ['estandares', 'gri', 'sasb', 'csa', 'msci', 'tcfd', 'ods', 'medidores'] },
              { id: 'niveles-aprobacion', label: 'Niveles de aprobación', alt: 'Niveles de aprobación', imagen: 'assets/images/asg-niveles.png', iconoArbol: '🪜', ruta: '/configuracion-reporte/niveles-aprobacion', permiso: 'configuracion_reporte.niveles', keywords: ['niveles', 'aprobacion', 'cadena', 'revision', 'flujo'] }
            ]
          },
          {
            id: 'indicadores-tablas',
            titulo: 'Indicadores y tablas',
            descripcion: 'Indicadores de la Tabla ASG y plantillas de tabla',
            claseIcono: 'contenido',
            iconoArbol: '🧮',
            alt: 'Indicadores y tablas',
            imagen: 'assets/images/asg-contenido.png',
            permisos: ['configuracion_reporte.indicadores', 'configuracion_reporte.plantillas', 'configuracion_reporte.indicadores_clave'],
            keywords: ['indicadores', 'plantillas', 'tablas'],
            opciones: [
              { id: 'indicadores', label: 'Indicadores', alt: 'Indicadores', imagen: 'assets/images/asg-indicadores.png', iconoArbol: '🎯', ruta: '/configuracion-reporte/indicadores', permiso: 'configuracion_reporte.indicadores', keywords: ['indicadores', 'gri', 'literales', 'requisitos', 'tabla asg'] },
              { id: 'plantillas', label: 'Plantillas de tabla', alt: 'Plantillas de tabla', imagen: 'assets/images/asg-plantillas.png', iconoArbol: '🧾', ruta: '/configuracion-reporte/plantillas', permiso: 'configuracion_reporte.plantillas', keywords: ['plantillas', 'tablas', 'filas', 'columnas', 'cuadros', 'totales'] },
              { id: 'indicadores-clave', label: 'Indicadores clave', alt: 'Indicadores clave', icono: 'fas fa-bullseye', iconoArbol: '📌', ruta: '/configuracion-reporte/indicadores-clave', permiso: 'configuracion_reporte.indicadores_clave', keywords: ['indicadores clave', 'kpi', 'tablero', 'metas'] }
            ]
          },
          {
            id: 'cargue',
            titulo: 'Cargue histórico',
            descripcion: 'Cargue de los años anteriores desde Excel',
            claseIcono: 'cargue',
            iconoArbol: '📤',
            alt: 'Cargue histórico',
            imagen: 'assets/images/asg-datos.png',
            permisos: ['configuracion_reporte.cargue_historico'],
            keywords: ['cargue', 'historico', 'excel'],
            opciones: [
              { id: 'cargue-historico', label: 'Cargue histórico', alt: 'Cargue histórico', imagen: 'assets/images/asg-cargue-historico.png', iconoArbol: '📤', ruta: '/configuracion-reporte/cargue-historico', permiso: 'configuracion_reporte.cargue_historico', columna: 'col-12', keywords: ['cargue', 'historico', 'excel', 'importar', 'años anteriores', 'plantilla'] }
            ]
          },
          {
            id: 'importacion-excel',
            titulo: 'Importación de Excel',
            descripcion: 'Dónde está cada tabla dentro de los libros de Excel del banco',
            claseIcono: 'cargue',
            iconoArbol: '📗',
            alt: 'Importación de Excel',
            icono: 'fas fa-file-excel',
            permisos: ['configuracion_reporte.importaciones'],
            keywords: ['importar', 'excel', 'mapeo', 'libro'],
            opciones: [
              { id: 'importaciones', label: 'Plantillas de importación', alt: 'Plantillas de importación', icono: 'fas fa-table-cells', iconoArbol: '🗺️', ruta: '/configuracion-reporte/importaciones', permiso: 'configuracion_reporte.importaciones', columna: 'col-12', keywords: ['importar', 'excel', 'mapeo', 'celda', 'hoja', 'libro', 'plantilla'] }
            ]
          },
          {
            id: 'informe-ia',
            titulo: 'Informe con IA',
            descripcion: 'Capítulos del informe y base de conocimiento para la IA',
            claseIcono: 'informe',
            iconoArbol: '🤖',
            alt: 'Informe con IA',
            icono: 'fas fa-wand-magic-sparkles',
            permisos: ['configuracion_reporte.capitulos', 'configuracion_reporte.base_conocimiento'],
            keywords: ['capitulos', 'base de conocimiento', 'ia', 'informes anteriores', 'guia de estilo'],
            opciones: [
              { id: 'capitulos', label: 'Capítulos del informe', alt: 'Capítulos del informe', icono: 'fas fa-list-ol', iconoArbol: '📑', ruta: '/configuracion-reporte/capitulos', permiso: 'configuracion_reporte.capitulos', keywords: ['capitulos', 'estructura', 'secciones', 'informe'] },
              { id: 'base-conocimiento', label: 'Base de conocimiento', alt: 'Base de conocimiento', icono: 'fas fa-book-open', iconoArbol: '📚', ruta: '/configuracion-reporte/base-conocimiento', permiso: 'configuracion_reporte.base_conocimiento', keywords: ['informes anteriores', 'glosario', 'guia de estilo', 'documentos', 'pdf'] }
            ]
          }
        ]
      },
      {
        id: 'huella',
        label: 'Huella y territorio',
        iconoArbol: '🌍',
        icono: 'fas fa-earth-americas',
        permiso: 'huella.ver',
        ruta: '/huella',
        rutaLabel: 'Módulo Huella y territorio',
        rutaPermiso: 'huella.ver',
        keywords: ['huella de carbono', 'emisiones', 'ghg', 'iso 14064', 'energia', 'agua', 'mapa', 'sedes'],
        grupos: [
          {
            id: 'huella-carbono',
            titulo: 'Huella de carbono',
            descripcion: 'Datos de actividad, resultados por alcance y factores de emisión',
            claseIcono: 'huella',
            iconoArbol: '👣',
            alt: 'Huella de carbono',
            icono: 'fas fa-shoe-prints',
            permisos: ['huella.datos', 'huella.resultados', 'huella.factores'],
            keywords: ['emisiones', 'alcance', 'ghg protocol', 'iso 14064', 'co2'],
            opciones: [
              { id: 'datos-actividad', label: 'Datos de actividad', alt: 'Datos de actividad', icono: 'fas fa-receipt', iconoArbol: '🧾', ruta: '/huella/datos-actividad', permiso: 'huella.datos', keywords: ['consumos', 'combustible', 'diesel', 'refrigerantes', 'viajes', 'soportes'] },
              { id: 'resultados', label: 'Resultados de la huella', alt: 'Resultados de la huella', icono: 'fas fa-chart-column', iconoArbol: '📈', ruta: '/huella/resultados', permiso: 'huella.resultados', keywords: ['emisiones', 'alcance 1', 'alcance 2', 'alcance 3', 'toneladas', 'co2e'] },
              { id: 'factores', label: 'Factores de emisión', alt: 'Factores de emisión', icono: 'fas fa-flask', iconoArbol: '⚗️', ruta: '/huella/factores', permiso: 'huella.factores', columna: 'col-12', keywords: ['factores', 'fecoc', 'upme', 'ipcc', 'gwp'] }
            ]
          },
          {
            id: 'energia-agua',
            titulo: 'Energía y agua',
            descripcion: 'Consumos por sede traídos de Energy Master',
            claseIcono: 'energia',
            iconoArbol: '⚡',
            alt: 'Energía y agua',
            icono: 'fas fa-bolt',
            permisos: ['huella.consumos'],
            keywords: ['energy master', 'kwh', 'agua', 'consumos', 'sincronizar'],
            opciones: [
              { id: 'consumos', label: 'Consumos de energía y agua', alt: 'Consumos de energía y agua', icono: 'fas fa-plug', iconoArbol: '💡', ruta: '/huella/consumos', permiso: 'huella.consumos', columna: 'col-12', keywords: ['energy master', 'kwh', 'agua', 'm3', 'sincronizar', 'sedes'] }
            ]
          },
          {
            id: 'territorio',
            titulo: 'Territorio',
            descripcion: 'Mapa de sedes con sus consumos y emisiones, sedes y capas',
            claseIcono: 'territorio',
            iconoArbol: '🗺️',
            alt: 'Territorio',
            icono: 'fas fa-earth-americas',
            permisos: ['huella.geovisor', 'huella.sedes', 'huella.capas'],
            keywords: ['mapa', 'geovisor', 'sedes', 'capas', 'geojson'],
            opciones: [
              { id: 'geovisor', label: 'Geovisor', alt: 'Geovisor', icono: 'fas fa-map-location-dot', iconoArbol: '🌐', ruta: '/huella/geovisor', permiso: 'huella.geovisor', columna: 'col-12', keywords: ['mapa', 'sedes', 'emisiones', 'consumos', 'capas'] },
              { id: 'sedes', label: 'Sedes', alt: 'Sedes', icono: 'fas fa-building', iconoArbol: '🏢', ruta: '/huella/sedes', permiso: 'huella.sedes', keywords: ['sedes', 'oficinas', 'coordenadas', 'ubicacion'] },
              { id: 'capas', label: 'Capas del mapa', alt: 'Capas del mapa', icono: 'fas fa-layer-group', iconoArbol: '🗂️', ruta: '/huella/capas', permiso: 'huella.capas', keywords: ['capas', 'geojson', 'poligonos', 'areas protegidas'] }
            ]
          }
        ]
      },
      {
        id: 'notificaciones',
        label: 'Notificaciones',
        iconoArbol: '🔔',
        icono: 'fas fa-bell',
        ruta: '/notificaciones',
        keywords: ['avisos', 'alertas', 'campana', 'pendientes'],
        grupos: []
      },
      {
        id: 'administracion',
        label: 'Administración',
        iconoArbol: '🏛️',
        imagen: '/assets/images/administracion.png',
        permiso: 'administracion.ver',
        ruta: '/administracion',
        rutaLabel: 'Módulo administración',
        rutaPermiso: 'administracion.ver',
        keywords: ['admin', 'configuracion', 'ajustes', 'parametros'],
        submodulos: ['datos-maestros'],
        grupos: []
      },
      {
        id: 'datos-maestros',
        label: 'Registro de Datos Maestros',
        iconoArbol: '🗃️',
        imagen: '/assets/images/datos-maestros.png',
        descripcion: 'Seguridad, apariencia y configuración de la IA',
        claseIcono: 'datos-maestros',
        textoAccion: 'Administrar',
        raiz: false,
        permiso: 'administracion.datos_maestros',
        ruta: '/administracion/datos-maestros',
        rutaLabel: 'Registro de Datos Maestros',
        rutaPermiso: 'administracion.datos_maestros',
        keywords: ['catalogos', 'parametros', 'maestros'],
        grupos: [
          {
            id: 'seguridad',
            titulo: 'Seguridad',
            descripcion: 'Gestiona usuarios, roles y permisos',
            claseIcono: 'seguridad',
            iconoArbol: '🔐',
            alt: 'Seguridad',
            imagen: 'assets/images/seguridad.png',
            permisos: ['admin.permisos_rol', 'admin.usuarios', 'admin.roles', 'admin.usuarios_x_rol', 'admin.sso', 'admin.seguridad_acceso'],
            keywords: ['accesos', 'claves', 'perfiles', 'roles'],
            opciones: [
              { id: 'usuarios', label: 'Usuarios', alt: 'Usuarios', imagen: 'assets/images/usuarios.png', iconoArbol: '👤', ruta: '/administracion/datos-maestros/usuarios', permiso: 'admin.usuarios', keywords: ['cuentas', 'accesos', 'login', 'claves', 'areas'] },
              { id: 'roles', label: 'Roles', alt: 'Roles', imagen: 'assets/images/roles.png', iconoArbol: '🎭', ruta: '/administracion/datos-maestros/roles', permiso: 'admin.roles', keywords: ['perfiles'] },
              { id: 'usuarios-x-rol', label: 'Usuarios por Rol', alt: 'Usuarios por Rol', imagen: 'assets/images/roles.png', iconoArbol: '👥', ruta: '/administracion/datos-maestros/usuarios-x-rol', permiso: 'admin.usuarios_x_rol', keywords: ['asignar usuarios', 'asignacion masiva'] },
              { id: 'permisos', label: 'Permisos por Rol', alt: 'Permisos', imagen: 'assets/images/permisos.png', iconoArbol: '🔐', ruta: '/administracion/datos-maestros/permisos', permiso: 'admin.permisos_rol', keywords: ['roles', 'permisos', 'accesos', 'opciones'] },
              { id: 'seguridad-acceso', label: 'Seguridad de acceso', alt: 'Seguridad de acceso', icono: 'fas fa-shield-halved', iconoArbol: '🛡️', ruta: '/administracion/datos-maestros/seguridad-acceso', permiso: 'admin.seguridad_acceso', keywords: ['segundo factor', 'mfa', 'autenticador', 'correo', 'notificaciones', 'avisos'] },
              { id: 'sso', label: 'Inicio con Microsoft', alt: 'Inicio con Microsoft', icono: 'fab fa-microsoft', iconoArbol: '🪟', ruta: '/administracion/datos-maestros/sso', permiso: 'admin.sso', keywords: ['entra id', 'azure', 'microsoft', 'sso', 'office 365'] }
            ]
          },
          {
            id: 'configuracion',
            titulo: 'Configuración',
            descripcion: 'Apariencia, IA y documentación del sistema',
            claseIcono: 'configuracion',
            iconoArbol: '⚙️',
            alt: 'Configuración',
            imagen: 'assets/images/configuracion.png',
            permisos: ['admin.apariencia', 'admin.configuracion_ia', 'admin.documentacion', 'admin.integraciones', 'admin.exportacion'],
            keywords: ['parametros', 'ajustes', 'setup'],
            opciones: [
              { id: 'apariencia', label: 'Apariencia', alt: 'Apariencia', imagen: 'assets/images/apariencia.png', iconoArbol: '🎨', ruta: '/administracion/datos-maestros/apariencia', permiso: 'admin.apariencia', keywords: ['apariencia', 'colores', 'color', 'marca', 'logo', 'fondo'] },
              { id: 'configuracion-ia', label: 'Configuración IA', alt: 'Configuración IA', imagen: 'assets/images/configuracion-ia.png', iconoArbol: '🤖', ruta: '/administracion/datos-maestros/configuracion-ia', permiso: 'admin.configuracion_ia', keywords: ['ia', 'inteligencia artificial', 'gemini', 'llaves'] },
              { id: 'documentacion-sistema', label: 'Documentación', alt: 'Documentación', imagen: 'assets/images/documentacion_configuracion.png', iconoArbol: '📖', ruta: '/administracion/datos-maestros/documentacion-sistema', permiso: 'admin.documentacion', keywords: ['ayuda', 'manual', 'opciones del sistema'] },
              { id: 'energy-master', label: 'Energy Master', alt: 'Energy Master', icono: 'fas fa-plug-circle-bolt', iconoArbol: '🔌', ruta: '/administracion/datos-maestros/energy-master', permiso: 'admin.integraciones', keywords: ['integracion', 'energia', 'agua', 'api', 'token'] },
              { id: 'exportacion', label: 'Exportar información', alt: 'Exportar información', icono: 'fas fa-file-zipper', iconoArbol: '📦', ruta: '/administracion/datos-maestros/exportacion', permiso: 'admin.exportacion', keywords: ['exportar', 'descargar todo', 'zip', 'respaldo', 'portabilidad'] }
            ]
          }
        ]
      }
    ];
  }

  /**
   * Devuelve la definición de un módulo por su id.
   */
  getModulo(id: string): ModuloMenu | undefined {
    return this.getModulos().find((modulo) => modulo.id === id);
  }

  /**
   * Devuelve las tarjetas de un módulo. Es lo que consumen las pantallas.
   */
  getGrupos(idModulo: string): GrupoMenuModulo[] {
    return this.getModulo(idModulo)?.grupos ?? [];
  }

  // Accesos por módulo: se conservan para no cambiar la forma en que
  // las pantallas piden sus tarjetas.
  getDatosMaestros(): GrupoMenuModulo[] { return this.getGrupos('datos-maestros'); }

  /**
   * Devuelve las tarjetas simples de una pantalla que no tiene submenús: primero los
   * módulos que cuelgan de ella y después sus opciones sueltas. Las keywords de cada
   * tarjeta incluyen lo que hay dentro de esa pantalla.
   */
  getTarjetas(idModulo: string): TarjetaModulo[] {
    const modulo = this.getModulo(idModulo);
    if (!modulo) {
      return [];
    }

    const tarjetas: TarjetaModulo[] = [];

    for (const idSubmodulo of modulo.submodulos ?? []) {
      const submodulo = this.getModulo(idSubmodulo);
      if (!submodulo) {
        continue;
      }
      tarjetas.push({
        id: submodulo.idTarjeta || submodulo.id,
        titulo: submodulo.rutaLabel || submodulo.label,
        descripcion: submodulo.descripcion ?? '',
        imagen: submodulo.imagen,
        claseIcono: submodulo.claseIcono ?? submodulo.id,
        textoAccion: submodulo.textoAccion ?? 'Administrar',
        permiso: submodulo.permiso,
        keywords: [...(submodulo.keywords ?? []), ...this.terminosInternos(submodulo)]
      });
    }

    for (const opcion of modulo.opciones ?? []) {
      tarjetas.push({
        id: opcion.id,
        titulo: opcion.label,
        descripcion: opcion.descripcion ?? '',
        imagen: opcion.imagen,
        claseIcono: opcion.claseIcono ?? opcion.id,
        textoAccion: opcion.textoAccion ?? 'Administrar',
        permiso: opcion.permiso,
        keywords: [...(opcion.keywords ?? [])]
      });
    }

    return tarjetas;
  }

  /**
   * Recorre las tarjetas y opciones de un módulo y devuelve sus textos, para que
   * buscando "mora" o "usuarios" en Administración aparezca el módulo que las contiene.
   */
  private terminosInternos(modulo: ModuloMenu): string[] {
    const terminos: string[] = [];

    const recorrerOpcion = (opcion: OpcionMenuModulo): void => {
      terminos.push(opcion.label);
      terminos.push(...(opcion.keywords ?? []));
      for (const hijo of opcion.hijos ?? []) {
        recorrerOpcion(hijo);
      }
    };

    for (const grupo of modulo.grupos) {
      terminos.push(grupo.titulo);
      terminos.push(...(grupo.keywords ?? []));
      grupo.opciones.forEach(recorrerOpcion);
    }

    (modulo.opciones ?? []).forEach(recorrerOpcion);

    return terminos;
  }

  // ============================================
  // FILTRADO
  // ============================================

  /**
   * Devuelve una copia de los grupos visibles según permisos.
   * Reglas: el grupo se conserva si no declara `permisos` o si el usuario tiene alguno
   * (equivale al `tieneAlguno` que ya usaban los componentes); dentro del grupo se
   * conservan las opciones sin permiso y aquellas cuyo permiso tiene el usuario.
   * Un grupo sin opciones visibles se conserva, igual que hoy, para no cambiar la pantalla.
   */
  filtrarPorPermiso(grupos: GrupoMenuModulo[]): GrupoMenuModulo[] {
    return grupos
      .filter((grupo) => !grupo.permisos || grupo.permisos.length === 0 || grupo.permisos.some((p) => this.permisosService.tienePermiso(p)))
      .map((grupo) => ({
        ...grupo,
        opciones: grupo.opciones.filter((opcion) => !opcion.permiso || this.permisosService.tienePermiso(opcion.permiso))
      }));
  }

  /**
   * Filtra los grupos por el término escrito, por palabras (ver busqueda-palabras.util).
   * Si el grupo coincide por sí mismo (título, descripción o keywords) se conserva
   * completo; si no, se conserva solo con las opciones que coinciden, contando también
   * el título del grupo. Las palabras que no aparecen en ninguna parte del módulo (por
   * ejemplo "reportes" dentro de Reportes) no se exigen. Se resaltan las palabras
   * encontradas en el título y en los labels.
   */
  filtrarPorTexto(grupos: GrupoMenuModulo[], termino: string): GrupoMenuModulo[] {
    const resultado: GrupoMenuModulo[] = [];
    const palabras = palabrasQueAparecen(palabrasDeBusqueda(termino), grupos.flatMap((grupo) => [
      ...this.camposGrupo(grupo).map((c) => c.texto),
      ...grupo.opciones.flatMap((opcion) => this.camposOpcion(opcion).map((c) => c.texto))
    ]));

    for (const grupo of grupos) {
      const grupoCoincide = puntuarBusqueda(termino, this.camposGrupo(grupo), palabras) > 0;
      const opciones = grupoCoincide
        ? grupo.opciones
        : grupo.opciones.filter((opcion) =>
            puntuarBusqueda(termino, [...this.camposOpcion(opcion), { texto: grupo.titulo, peso: 1 }], palabras) > 0);

      if (!grupoCoincide && opciones.length === 0) {
        continue;
      }

      resultado.push({
        ...grupo,
        tituloHtml: this.resaltar(grupo.titulo, termino),
        opciones: opciones.map((opcion) => ({ ...opcion, labelHtml: this.resaltar(opcion.label, termino) }))
      });
    }

    return resultado;
  }

  /**
   * Deja solo las tarjetas cuyo permiso tiene el usuario. Las que no declaran permiso
   * se muestran siempre.
   */
  filtrarTarjetasPorPermiso(tarjetas: TarjetaModulo[]): TarjetaModulo[] {
    return tarjetas.filter((tarjeta) => !tarjeta.permiso || this.permisosService.tienePermiso(tarjeta.permiso));
  }

  /**
   * Filtra las tarjetas simples por el término escrito, mirando también lo que hay
   * dentro de cada pantalla. Resalta el término en el título.
   */
  filtrarTarjetasPorTexto(tarjetas: TarjetaModulo[], termino: string): TarjetaModulo[] {
    const camposTarjeta = (tarjeta: TarjetaModulo): CampoBusqueda[] => [
      { texto: tarjeta.titulo, peso: 10 },
      { texto: tarjeta.keywords, peso: 4 },
      { texto: tarjeta.descripcion, peso: 2 }
    ];
    const palabras = palabrasQueAparecen(palabrasDeBusqueda(termino),
      tarjetas.flatMap((tarjeta) => camposTarjeta(tarjeta).map((c) => c.texto)));

    return tarjetas
      .filter((tarjeta) => puntuarBusqueda(termino, camposTarjeta(tarjeta), palabras) > 0)
      .map((tarjeta) => ({ ...tarjeta, tituloHtml: this.resaltar(tarjeta.titulo, termino) }));
  }

  /**
   * Quita tildes y pasa a minúsculas para comparar de forma insensible a acentos.
   */
  private normalizar(texto: string): string {
    return texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  }

  /**
   * Igual que normalizar, pero carácter por carácter, de modo que la cadena resultante
   * conserva la longitud y las posiciones de la original.
   * Se usa en resaltar() para ubicar la coincidencia sobre el texto aunque tenga tildes.
   */
  private normalizarPosicional(texto: string): string {
    return Array.from(texto)
      .map((c) => c.normalize('NFD').replace(/[\u0300-\u036f]/g, '') || c)
      .join('')
      .toLowerCase();
  }

  /** Dónde se busca un grupo: título, palabras clave y descripción. */
  private camposGrupo(grupo: GrupoMenuModulo): CampoBusqueda[] {
    return [
      { texto: grupo.titulo, peso: 10 },
      { texto: grupo.keywords, peso: 4 },
      { texto: grupo.descripcion, peso: 2 }
    ];
  }

  /** Dónde se busca una opción: label, texto alterno y palabras clave. */
  private camposOpcion(opcion: OpcionMenuModulo): CampoBusqueda[] {
    return [
      { texto: opcion.label, peso: 10 },
      { texto: opcion.alt, peso: 6 },
      { texto: opcion.keywords, peso: 4 }
    ];
  }

  private coincideGrupo(grupo: GrupoMenuModulo, termino: string): boolean {
    const t = this.normalizar(termino);
    if (this.normalizar(grupo.titulo).includes(t) || this.normalizar(grupo.descripcion).includes(t)) {
      return true;
    }
    return !!grupo.keywords && grupo.keywords.some((k) => this.normalizar(k).includes(t));
  }

  private coincideOpcion(opcion: OpcionMenuModulo, termino: string): boolean {
    const t = this.normalizar(termino);
    if (this.normalizar(opcion.label).includes(t)) {
      return true;
    }
    if (opcion.alt && this.normalizar(opcion.alt).includes(t)) {
      return true;
    }
    return !!opcion.keywords && opcion.keywords.some((k) => this.normalizar(k).includes(t));
  }

  /**
   * Envuelve la coincidencia en <mark>. Los textos del menú son estáticos,
   * por eso es seguro renderizar el HTML resultante.
   * El estilo va en línea (mismo dorado del menú principal) para no depender
   * del SCSS de ningún componente.
   */
  private resaltar(texto: string, termino: string): SafeHtml | string {
    const buscado = termino.trim();
    if (buscado.length === 0) {
      return texto;
    }

    // Resalta cada palabra encontrada (la búsqueda es por palabras, no por frase)
    const html = resaltarPalabras(texto, buscado,
      '<mark style="background:var(--color-principal, #667eea);color:#1A1A1A;border-radius:3px;padding:0 2px;font-weight:700;">');
    return html ? this.sanitizer.bypassSecurityTrustHtml(html) : texto;
  }
}