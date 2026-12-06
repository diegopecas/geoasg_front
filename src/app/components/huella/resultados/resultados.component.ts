import { AfterViewInit, Component, ElementRef, OnDestroy, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import Chart from 'chart.js/auto';
import { HeaderComponent } from '../../../common/header/header.component';
import { TablasComponent } from '../../../common/tablas/tablas.component';
import { SelectorPeriodoComponent } from '../../../common/selector-periodo/selector-periodo.component';
import { HuellaDatosActividadService } from '../../../services/huella-datos-actividad.service';
import { NumeroCoPipe } from '../../../common/pipes/numero-co.pipe';

/**
 * Resultados de la huella de carbono del periodo (GHG Protocol / ISO 14064-1):
 * alcance 1, alcance 2 por ubicación y por mercado, alcance 3, y su variación
 * frente al año anterior. Gráficas de una sola serie (sin leyenda).
 */
@Component({
  selector: 'app-resultados',
  templateUrl: './resultados.component.html',
  styleUrls: ['../../reporte/reporte-comun.scss', '../huella-graficas.scss'],
  standalone: true,
  imports: [CommonModule, HeaderComponent, TablasComponent, SelectorPeriodoComponent, NumeroCoPipe]
})
export class ResultadosComponent implements AfterViewInit, OnDestroy {

  @ViewChild('graficaCategorias') graficaCategoriasRef!: ElementRef<HTMLCanvasElement>;
  @ViewChild('graficaSedes') graficaSedesRef!: ElementRef<HTMLCanvasElement>;

  titulo = 'Resultados de la huella';
  periodo: any = null;
  actual: any = null;
  anterior: any = null;
  tarjetas: any[] = [];
  categorias: any[] = [];
  titulosCategorias = [
    { clave: 'alcance_texto', alias: 'Alcance', alinear: 'centrado' },
    { clave: 'nombre', alias: 'Categoría', alinear: 'izquierda' },
    { clave: 'toneladas', alias: 't CO2e (ubicación)', alinear: 'derecha', tipo: 'number', formato: { digitInfo: '1-0-2' } },
    { clave: 'toneladas_mercado', alias: 't CO2e (mercado)', alinear: 'derecha', tipo: 'number', formato: { digitInfo: '1-0-2' } },
    { clave: 'participacion', alias: '% del total', alinear: 'derecha', tipo: 'number', formato: { digitInfo: '1-1-1' } }
  ];

  private graficas: Chart[] = [];
  private vistaLista = false;

  constructor(private servicio: HuellaDatosActividadService) { }

  ngAfterViewInit(): void {
    this.vistaLista = true;
    this.pintar();
  }

  ngOnDestroy(): void {
    this.graficas.forEach(g => g.destroy());
  }

  alCambiarPeriodo(periodo: any): void {
    this.periodo = periodo;
    this.servicio.resultados(periodo.id).subscribe((r: any) => {
      this.actual = r.body.actual;
      this.anterior = r.body.anterior;
      const total = this.actual.total_ubicacion || 0;
      this.categorias = this.actual.categorias.map((c: any, i: number) => ({
        ...c, id: i, alcance_texto: 'Alcance ' + c.alcance, participacion: total ? (c.toneladas * 100) / total : 0
      }));
      const fila = (clave: string, nombre: string, nota: string) => ({
        nombre, nota, valor: this.actual[clave], variacion: this.variacion(this.actual[clave], this.anterior?.[clave])
      });
      this.tarjetas = [
        fila('alcance1', 'Alcance 1', 'Combustibles y refrigerantes'),
        fila('alcance2_ubicacion', 'Alcance 2 · ubicación', 'Electricidad con el factor de la red'),
        fila('alcance2_mercado', 'Alcance 2 · mercado', 'Descuenta la energía renovable certificada'),
        fila('alcance3', 'Alcance 3', 'Otras emisiones indirectas'),
        fila('total_ubicacion', 'Total', 'Alcances 1, 2 (ubicación) y 3')
      ];
      this.pintar();
    });
  }

  private variacion(actual: number, anterior: number | undefined): number | null {
    return anterior ? ((actual - anterior) * 100) / anterior : null;
  }

  private pintar(): void {
    if (!this.vistaLista || !this.actual) return;
    setTimeout(() => {
      this.graficas.forEach(g => g.destroy());
      this.graficas = [];
      const verde = '#16a34a';
      this.graficas.push(this.barras(this.graficaCategoriasRef, this.categorias.map(c => c.nombre), this.categorias.map(c => c.toneladas), verde));
      const sedes = (this.actual.sedes as any[]).slice(0, 12);
      this.graficas.push(this.barras(this.graficaSedesRef, sedes.map(s => s.sede), sedes.map(s => s.toneladas), '#764ba2'));
    });
  }

  private barras(ref: ElementRef<HTMLCanvasElement>, etiquetas: string[], valores: number[], color: string): Chart {
    return new Chart(ref.nativeElement, {
      type: 'bar',
      data: { labels: etiquetas, datasets: [{ label: 't CO2e', data: valores, backgroundColor: color, borderRadius: 4, barThickness: 18 }] },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: { callbacks: { label: (c) => ` ${new Intl.NumberFormat('es-CO', { maximumFractionDigits: 2 }).format(Number(c.parsed.x ?? 0))} t CO2e` } }
        },
        scales: {
          x: { grid: { color: '#eef0f4' }, ticks: { color: '#6b7280' } },
          y: { grid: { display: false }, ticks: { color: '#374151' } }
        }
      }
    });
  }
}
