import { AfterViewInit, Component, ElementRef, OnDestroy, OnInit, QueryList, ViewChild, ViewChildren } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import Chart from 'chart.js/auto';
import { HeaderComponent } from '../../../common/header/header.component';
import { IndicadoresClaveService } from '../../../services/indicadores-clave.service';
import { NumeroCoPipe } from '../../../common/pipes/numero-co.pipe';
import { normalizarTexto } from '../../../common/pipes/search';

/**
 * Tablero de indicadores clave: valor del último año aprobado, variación frente
 * al año anterior (verde si va en el sentido bueno, rojo si no) y la evolución
 * de todos los años. Cada tarjeta tiene su minigráfica; al escoger una se ve
 * la gráfica completa con la meta si la tiene. Una sola serie por gráfica.
 */
@Component({
  selector: 'app-tablero',
  templateUrl: './tablero.component.html',
  styleUrls: ['../reporte-comun.scss', './tablero.component.scss'],
  standalone: true,
  imports: [CommonModule, FormsModule, HeaderComponent, NumeroCoPipe]
})
export class TableroComponent implements OnInit, AfterViewInit, OnDestroy {

  @ViewChildren('mini') minisRef!: QueryList<ElementRef<HTMLCanvasElement>>;
  @ViewChild('detalle') detalleRef?: ElementRef<HTMLCanvasElement>;

  titulo = 'Tablero de indicadores clave';
  indicadores: any[] = [];
  filtrados: any[] = [];
  anioActual: number | null = null;
  buscar = '';
  seleccionado: any = null;

  private minis: Chart[] = [];
  private grafica?: Chart;

  constructor(private servicio: IndicadoresClaveService) { }

  ngOnInit(): void {
    this.servicio.tablero().subscribe((r: any) => {
      this.anioActual = r.body.anio_actual;
      this.indicadores = r.body.indicadores;
      this.filtrar();
      this.seleccionar(this.filtrados[0] || null);
    });
  }

  ngAfterViewInit(): void {
    this.minisRef.changes.subscribe(() => this.pintarMinis());
  }

  ngOnDestroy(): void {
    this.minis.forEach(g => g.destroy());
    this.grafica?.destroy();
  }

  filtrar(): void {
    const palabras = normalizarTexto(this.buscar).split(/\s+/).filter(x => x);
    this.filtrados = this.indicadores.filter(k => palabras.every(p => normalizarTexto(`${k.nombre} ${k.area || ''} ${k.tabla} ${k.codigo}`).includes(p)));
  }

  seleccionar(k: any): void {
    this.seleccionado = k;
    setTimeout(() => this.pintarDetalle());
  }

  color(k: any): string {
    return k.tendencia === 'buena' ? '#15803d' : k.tendencia === 'mala' ? '#b91c1c' : '#764ba2';
  }

  private pintarMinis(): void {
    this.minis.forEach(g => g.destroy());
    this.minis = this.minisRef.toArray().map((ref, i) => {
      const k = this.filtrados[i];
      return new Chart(ref.nativeElement, {
        type: 'line',
        data: {
          labels: k.serie.map((p: any) => p.anio),
          datasets: [{ data: k.serie.map((p: any) => p.valor), borderColor: this.color(k), borderWidth: 2, pointRadius: 0, tension: 0, fill: false }]
        },
        options: {
          responsive: true, maintainAspectRatio: false, animation: false,
          plugins: { legend: { display: false }, tooltip: { enabled: false } },
          scales: { x: { display: false }, y: { display: false } }
        }
      });
    });
  }

  private pintarDetalle(): void {
    this.grafica?.destroy();
    const k = this.seleccionado;
    if (!k || !this.detalleRef) return;
    const formato = new Intl.NumberFormat('es-CO', { maximumFractionDigits: k.decimales ?? 1 });
    const anios = k.serie.map((p: any) => p.anio);
    const datasets: any[] = [{
      label: k.nombre, data: k.serie.map((p: any) => p.valor), borderColor: '#764ba2', backgroundColor: '#764ba2',
      borderWidth: 2, pointRadius: 5, pointHoverRadius: 7, tension: 0
    }];
    if (k.meta !== null) {
      datasets.push({
        label: 'Meta' + (k.anio_meta ? ' ' + k.anio_meta : ''), data: anios.map(() => k.meta), borderColor: '#d97706',
        borderDash: [6, 4], borderWidth: 2, pointRadius: 0
      });
    }
    this.grafica = new Chart(this.detalleRef.nativeElement, {
      type: 'line',
      data: { labels: anios, datasets },
      options: {
        responsive: true, maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: { display: k.meta !== null },
          tooltip: { callbacks: { label: (c) => ` ${c.dataset.label}: ${formato.format(Number(c.parsed.y ?? 0))} ${k.unidad || ''}` } }
        },
        scales: {
          x: { grid: { display: false }, ticks: { color: '#6b7280' } },
          y: { grid: { color: '#eef0f4' }, ticks: { color: '#6b7280', callback: (v) => formato.format(Number(v)) } }
        }
      }
    });
  }
}
