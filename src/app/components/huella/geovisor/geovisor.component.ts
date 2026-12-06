import { AfterViewInit, Component, ElementRef, OnDestroy, ViewChild, ViewEncapsulation } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import * as L from 'leaflet';
import { HeaderComponent } from '../../../common/header/header.component';
import { SelectorPeriodoComponent } from '../../../common/selector-periodo/selector-periodo.component';
import { GeovisorCapasService } from '../../../services/geovisor-capas.service';
import { crearMapa, html, marcador, numero } from '../../../common/mapa/mapa.util';
import { normalizarTexto } from '../../../common/pipes/search';
import { NumeroCoPipe } from '../../../common/pipes/numero-co.pipe';

/**
 * Geovisor: sedes del banco con su energía, agua y emisiones del periodo, y las
 * capas cargadas (GeoJSON). El tamaño del punto crece con las emisiones de la sede.
 */
@Component({
  selector: 'app-geovisor',
  templateUrl: './geovisor.component.html',
  styleUrls: ['../../reporte/reporte-comun.scss', '../huella-mapa.scss', './geovisor.component.scss'],
  encapsulation: ViewEncapsulation.None,
  standalone: true,
  imports: [CommonModule, FormsModule, HeaderComponent, SelectorPeriodoComponent, NumeroCoPipe]
})
export class GeovisorComponent implements AfterViewInit, OnDestroy {

  @ViewChild('mapa') mapaRef!: ElementRef<HTMLDivElement>;

  titulo = 'Geovisor';
  periodo: any = null;
  sedes: any[] = [];
  sinUbicacion = 0;
  buscar = '';

  private mapa?: L.Map;
  private grupoSedes = L.featureGroup();
  private control?: L.Control.Layers;
  private capas: L.Layer[] = [];
  private puntos = new Map<string, L.CircleMarker>();

  constructor(private servicio: GeovisorCapasService) { }

  ngAfterViewInit(): void {
    this.mapa = crearMapa(this.mapaRef.nativeElement);
    this.grupoSedes.addTo(this.mapa);
    setTimeout(() => this.mapa?.invalidateSize(), 200);
    if (this.periodo) this.cargar();
  }

  ngOnDestroy(): void {
    this.mapa?.remove();
  }

  get sedesFiltradas(): any[] {
    const palabras = normalizarTexto(this.buscar).split(/\s+/).filter(x => x);
    return this.sedes.filter(s => palabras.every(p => normalizarTexto(`${s.nombre} ${s.ciudad || ''} ${s.codigo}`).includes(p)));
  }

  alCambiarPeriodo(periodo: any): void {
    this.periodo = periodo;
    if (this.mapa) this.cargar();
  }

  irASede(sede: any): void {
    const punto = this.puntos.get(sede.id);
    if (punto && this.mapa) {
      this.mapa.setView(punto.getLatLng(), 14);
      punto.openPopup();
    }
  }

  private cargar(): void {
    this.servicio.datosMapa(this.periodo.id).subscribe((r: any) => {
      this.sedes = r.body.sedes;
      this.sinUbicacion = r.body.sedes_sin_ubicacion;
      this.pintar(r.body.capas);
    });
  }

  private pintar(capas: any[]): void {
    if (!this.mapa) return;
    this.grupoSedes.clearLayers();
    this.puntos.clear();
    this.capas.forEach(c => this.mapa!.removeLayer(c));
    this.capas = [];
    this.control?.remove();

    const maximo = Math.max(1, ...this.sedes.map(s => Number(s.emisiones_t || 0)));
    for (const s of this.sedes) {
      const radio = 7 + Math.sqrt(Number(s.emisiones_t || 0) / maximo) * 15;
      const punto = marcador(Number(s.latitud), Number(s.longitud), '#B8560F', radio).bindPopup(this.popup(s));
      punto.addTo(this.grupoSedes);
      this.puntos.set(s.id, punto);
      if (s.geometria) {
        try {
          L.geoJSON(s.geometria, { style: { color: '#B8560F', weight: 2, fillOpacity: 0.15 } }).addTo(this.grupoSedes);
        } catch { /* geometría inválida: se ignora */ }
      }
    }

    const superpuestas: { [nombre: string]: L.Layer } = { 'Sedes': this.grupoSedes };
    for (const c of capas) {
      const capa = L.geoJSON(c.geojson, {
        style: { color: c.color, weight: 2, fillOpacity: 0.2 },
        pointToLayer: (_f, latlng) => marcador(latlng.lat, latlng.lng, c.color, 6),
        onEachFeature: (f, layer) => {
          const p = f.properties || {};
          const filas = Object.keys(p).filter(k => k !== 'nombre').slice(0, 8).map(k => `<div><strong>${html(k)}:</strong> ${html(p[k])}</div>`).join('');
          layer.bindPopup(`<h6>${html(p['nombre'] || c.nombre)}</h6>${filas}`);
        }
      });
      capa.addTo(this.mapa);
      this.capas.push(capa);
      superpuestas[`<span style="color:${c.color}">■</span> ${html(c.nombre)}`] = capa;
    }
    this.control = L.control.layers(undefined, superpuestas, { collapsed: window.innerWidth < 768 }).addTo(this.mapa);

    if (this.grupoSedes.getLayers().length > 0) {
      this.mapa.fitBounds(this.grupoSedes.getBounds(), { padding: [30, 30], maxZoom: 13 });
    }
  }

  private popup(s: any): string {
    return `<h6>${html(s.nombre)}</h6>
      <div>${html(s.tipo_texto)} · ${html(s.ciudad || '')}</div>
      ${s.direccion ? `<div>${html(s.direccion)}</div>` : ''}
      <hr class="my-1">
      <div>⚡ Energía ${this.periodo?.anio}: <strong>${numero(s.energia_kwh)} kWh</strong></div>
      <div>💧 Agua ${this.periodo?.anio}: <strong>${numero(s.agua_m3)} m³</strong></div>
      <div>👣 Emisiones: <strong>${s.emisiones_t === null ? 'sin datos' : numero(s.emisiones_t, 2) + ' t CO2e'}</strong></div>`;
  }
}
