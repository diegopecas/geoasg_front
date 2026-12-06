import * as L from 'leaflet';

/**
 * Utilidades comunes de los mapas (Leaflet). Los marcadores son círculos para
 * no depender de las imágenes de íconos de Leaflet.
 */
export const CENTRO_COLOMBIA: L.LatLngExpression = [4.6, -74.1];

export function crearMapa(elemento: HTMLElement, centro: L.LatLngExpression = CENTRO_COLOMBIA, zoom = 6): L.Map {
  const mapa = L.map(elemento, { zoomControl: true, attributionControl: true }).setView(centro, zoom);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; OpenStreetMap'
  }).addTo(mapa);
  return mapa;
}

export function marcador(lat: number, lng: number, color = '#764ba2', radio = 9): L.CircleMarker {
  return L.circleMarker([lat, lng], { radius: radio, color: '#fff', weight: 2, fillColor: color, fillOpacity: 0.9 });
}

/** Escapa texto para meterlo en el HTML de un popup. */
export function html(texto: any): string {
  return String(texto ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string));
}

/** Número en formato colombiano. */
export function numero(valor: any, decimales = 0): string {
  if (valor === null || valor === undefined || valor === '') return '—';
  return new Intl.NumberFormat('es-CO', { minimumFractionDigits: decimales, maximumFractionDigits: decimales }).format(Number(valor));
}
